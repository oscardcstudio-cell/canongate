/* Page d'un document : l'objet d'abord, en grand, puis son cartel (titre, état, personnes, lieux, source).
   Aperçu selon ce qu'on a, dans cet ordre (CONTRAT.md) : le fichier servi par l'app (image, PDF, son),
   l'écu dessiné, la page d'origine en ligne, ou ce qu'on cherche encore. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var MIME = { photo: 'image/', audio: 'audio/' };   /* sans `mime`, le reste d'un fichier est un PDF */

  function trouver(id) {
    return CG.tousDocuments().find(function (d) { return d.id === id; });
  }

  function hote(url) {
    /* noms de sites lisibles ; jamais le mot « archive » à l'écran (règle du projet) */
    var NOMS = { 'archive.org': 'Scan du livre, en ligne', 'fr.wikipedia.org': 'Wikipédia' };
    try { var h = new URL(url).hostname.replace(/^www\./, ''); return NOMS[h] || h; } catch (e) { return 'Source en ligne'; }
  }
  /* une url connue des sources porte son libellé ; sinon, le nom du site */
  function sourceDe(d) {
    if (d.source && CG.source(d.source)) return CG.source(d.source);
    if (d.url) {
      var k = Object.keys(D.sources).find(function (s) { return D.sources[s].url === d.url; });
      if (k) return D.sources[k];
    }
    return null;
  }

  var FLECHE = '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4h9v9M16 4L5 15"/></svg>';

  function apercuFichier(d) {
    var mime = d.mime || (d.type === 'photo' ? 'image/' : d.type === 'audio' ? 'audio/' : 'application/pdf');
    var src = CG.esc(d.fichier);
    if (mime.indexOf(MIME.photo) === 0) {
      return '<div class="cg-docv-image" data-zoom role="button" tabindex="0" aria-pressed="false" aria-label="Agrandir l’image">' +
        '<img src="' + src + '" alt="' + CG.esc(d.titre) + '" draggable="false"></div>';
    }
    if (mime.indexOf(MIME.audio) === 0) {
      return '<div class="cg-docv-son"><span class="cg-doc-ico" aria-hidden="true">' + CG.icoDoc('audio') + '</span>' +
        '<audio controls preload="metadata" src="' + src + '">Votre navigateur ne lit pas ce son. <a href="' + src + '">Télécharger</a></audio></div>';
    }
    /* PDF : intégré au bureau ; au téléphone, un lecteur dans la page est trop petit, on l'ouvre en plein écran */
    return '<iframe class="cg-docv-pdf" src="' + src + '" title="' + CG.esc(d.titre) + '" loading="lazy"></iframe>' +
      '<a class="cg-docv-lien cg-docv-lien--pdf" href="' + src + '" target="_blank" rel="noopener">' +
      '<span class="cg-doc-ico" aria-hidden="true">' + CG.icoDoc(d.type) + '</span>' +
      '<span class="cg-docv-lien-texte"><span class="cg-docv-lien-titre">PDF</span></span>' +
      '<span class="ui-btn">Ouvrir le PDF' + FLECHE + '</span></a>';
  }

  function apercuLien(d) {
    var s = sourceDe(d);
    return '<a class="cg-docv-lien" href="' + CG.esc(d.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="cg-doc-ico" aria-hidden="true">' + CG.icoDoc(d.type) + '</span>' +
      '<span class="cg-docv-lien-texte"><span class="cg-docv-lien-titre">' + CG.esc(s ? s.label : hote(d.url)) + '</span>' +
      (s ? '<span class="cg-docv-hote">' + CG.esc(hote(d.url)) + '</span>' : '') + '</span>' +
      '<span class="ui-btn">Consulter la source' + FLECHE + '<span class="ui-sr"> (nouvel onglet)</span></span></a>';
  }

  function apercuBlason() {
    return '<div class="cg-docv-blason">' + CG.blasonSVG(false) +
      '<p class="cg-docv-legende">' + CG.esc(D.blason.actuel) + '</p></div>';
  }

  function apercuManquant(d) {
    return '<div class="ui-vide cg-docv-manque">' +
      '<span class="cg-doc-ico" aria-hidden="true">' + CG.icoDoc(d.type) + '</span>' +
      '<span class="ui-vide-titre">On le cherche encore</span>' +
      '<p>Personne n’a déposé ce document. Si vous l’avez, une photo prise au téléphone suffit, même de travers.</p>' +
      '<a class="ui-btn" href="' + CG.lienDepotSujet(d.titre) + '">Je l’ai</a></div>';
  }

  /* ce que montre l'aperçu, dans l'ordre du contrat */
  function faceDe(d) {
    return d.fichier ? 'fichier' : d.vignette ? 'image' : d.type === 'blason' ? 'blason' : d.url ? 'lien' : 'manque';
  }

  function apercu(d) {
    if (d.fichier) return apercuFichier(d);
    if (d.vignette) return '<div class="cg-docv-image" data-zoom role="button" tabindex="0" aria-pressed="false" aria-label="Agrandir l’image"><img src="' + CG.esc(d.vignette) + '" alt="' + CG.esc(d.titre) + '" draggable="false"></div>';
    if (d.type === 'blason') return apercuBlason();
    if (d.url) return apercuLien(d);
    if (d.statut === 'manquant') return apercuManquant(d);
    return '<div class="ui-vide cg-docv-manque"><span class="cg-doc-ico" aria-hidden="true">' + CG.icoDoc(d.type) + '</span>' +
      '<span class="ui-vide-titre">Arrivé, pas encore rangé</span><p>Le fichier est bien arrivé. Il s’affichera ici dès qu’il sera rangé.</p></div>';
  }

  function ligne(label, html) {
    return '<li class="ui-ligne"><span class="ui-label cg-docv-cle">' + label + '</span><span class="ui-ligne-titre">' + html + '</span></li>';
  }

  function infos(d) {
    var qui = (d.personnes || []).map(function (id) { return CG.lienPersonne(CG.personne(id)); }).filter(Boolean);
    var ou = (d.lieux || []).map(function (id) { return CG.lienLieu(CG.lieu(id)); }).filter(Boolean);
    var s = sourceDe(d);
    var l = [];
    if (qui.length) l.push(ligne(qui.length > 1 ? 'Personnes' : 'Personne', qui.join(', ')));
    if (ou.length) l.push(ligne(ou.length > 1 ? 'Lieux' : 'Lieu', ou.join(', ')));
    if (d.type === 'blason' && D.blason.primitif) l.push(ligne('Armes d’origine', CG.esc(D.blason.primitif)));
    var photo = CG.estPhoto(d);
    if (photo && d.quand) l.push(ligne('Date', CG.esc(d.quand)));
    (d.objets || []).map(function (id) { return CG.objet(id); }).filter(Boolean).forEach(function (o) {
      l.push(ligne('Objet', '<a href="#/objet/' + encodeURIComponent(o.id) + '">' + CG.esc(o.nom) + '</a>'));
    });
    if (d.statut !== 'manquant' && d.depose_par) l.push(ligne(photo ? 'Ajoutée par' : 'Déposé par', CG.esc(d.depose_par)));
    /* la carte du lien nomme déjà sa source : on ne la redit pas */
    if (s && faceDe(d) !== 'lien') l.push(ligne('Source', s.url ? '<a href="' + CG.esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + CG.esc(s.label) + '</a>' : CG.esc(s.label)));
    return l.length ? '<ul class="ui-liste cg-docv-infos">' + l.join('') + '</ul>' : '';
  }

  /* zoom au toucher : un appui agrandit à l'endroit touché, un second revient ; le pincement natif reste possible */
  function brancherZoom(root) {
    var z = root.querySelector('[data-zoom]');
    if (!z) return;
    var img = z.querySelector('img');
    function basculer(x, y) {
      var r = img.getBoundingClientRect();
      var fx = x == null ? 0.5 : (x - r.left) / r.width, fy = y == null ? 0.5 : (y - r.top) / r.height;
      var zoome = !z.classList.contains('est-zoome');
      z.classList.toggle('est-zoome', zoome);
      z.setAttribute('aria-pressed', String(zoome));
      z.setAttribute('aria-label', zoome ? 'Revenir à l’image entière' : 'Agrandir l’image');
      if (zoome) {
        var zr = z.getBoundingClientRect();
        z.scrollLeft = fx * img.offsetWidth - (x == null ? zr.width / 2 : x - zr.left);
        z.scrollTop = fy * img.offsetHeight - (y == null ? zr.height / 2 : y - zr.top);
      }
    }
    z.addEventListener('click', function (e) { basculer(e.clientX, e.clientY); });
    z.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(null, null); }
      if (e.key === 'Escape' && z.classList.contains('est-zoome')) basculer(null, null);
    });
  }

  CG.views.document = {
    titre: 'Document',
    render: function (root, args) {
      var d = trouver(args[0]);
      if (!d) {
        this.titre = 'Document introuvable';
        root.innerHTML = '<div class="ui-page cg-docv">' +
          '<div class="ui-vide cg-docv-absent"><h1 class="ui-vide-titre">Ce document n’est pas dans la liste</h1>' +
          '<p>Le lien est peut-être ancien, ou le document a été retiré.</p>' +
          '<a class="ui-btn ui-btn--2" href="#/documents">Voir les documents</a></div></div>';
        return;
      }
      var retour = '<nav class="cg-fil" aria-label="Retour"><a href="#/documents/doc/' + encodeURIComponent(d.id) + '">← Retour aux documents</a></nav>';
      this.titre = d.titre;
      var etat = CG.ETAT_DOC[d.statut] || 'ok';
      var nature = (CG.TYPES_DOC[d.type] || 'Document') + (d.annee ? ' · ' + d.annee : '');
      root.innerHTML = '<article class="ui-page cg-docv" data-type="' + CG.esc(d.type) + '" data-etat="' + etat + '">' + retour +
        '<div class="cg-docv-grille">' +
        '<header class="cg-fiche-tete cg-docv-tete">' +
        '<p class="ui-label">' + CG.esc(nature) + '</p>' +
        '<h1 class="cg-docv-titre">' + CG.esc(d.titre) + '</h1>' +
        '<p class="ui-etat" data-etat="' + etat + '"><span class="ui-voyant" aria-hidden="true"></span>' + CG.NOM_ETAT_DOC[d.statut] + '</p>' +
        (CG.estPhoto(d) && d.legende ? '<p class="cg-lecture">' + CG.esc(d.legende) + '</p>' : '') +
        '</header>' +
        '<figure class="cg-docv-objet" data-apercu="' + faceDe(d) + '">' + apercu(d) + '</figure>' +
        '<div class="cg-docv-cartel">' + infos(d) + (CG.estPhoto(d) ? '<div class="cg-retrait"><a class="ui-btn ui-btn--2" href="' + CG.lienDepotSujet('Retirer la photo : ' + d.titre) + '">Demander le retrait</a><p class="cg-petit">Vous êtes sur cette photo, ou un proche y est ? Demandez qu’elle soit retirée.</p></div>' : '') + '</div>' +
        '</div></article>';
      brancherZoom(root);
    }
  };
})();
