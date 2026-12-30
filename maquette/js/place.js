/* Fiche lieu : carte, période, rôle, qui y a vécu et quand, événements, documents, récits. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var carte = null;

  function habitants(l) {
    var rs = D.residences.filter(function (r) { return r.lieu === l.id; }).sort(function (a, b) { return a.de - b.de; });
    if (!rs.length) return '<p class="ui-meta">Personne de la famille n’y est placé.</p>';
    var a = Math.min.apply(null, rs.map(function (r) { return r.de; }));
    var b = Math.max.apply(null, rs.map(function (r) { return r.a; }));
    if (b - a < 20) { a -= 5; b += 5; }
    var x = function (y) { return ((y - a) / (b - a) * 100).toFixed(2) + '%'; };
    return '<ul class="cg-habitants">' + rs.map(function (r) {
      var p = CG.personne(r.personne);
      return '<li><span class="cg-hab-nom"><a href="#/personne/' + p.id + '">' + CG.esc(CG.nomLien(p)) + '</a><small>' + r.de + ' – ' + r.a + '</small></span>' +
        '<span class="cg-hab-piste"><span class="cg-sejour" data-statut="' + (r.statut || 'fait') + '" style="left:min(' + x(r.de) + ', 100% - var(--s4));width:' + ((r.a - r.de) / (b - a) * 100).toFixed(2) + '%"></span></span>' +
        '<span class="cg-hab-statut">' + CG.marque(r.statut || 'fait', p.sources, { seul: true }) + '</span></li>';
    }).join('') + '</ul><div class="cg-hab-axe" aria-hidden="true"><span>' + a + '</span><span>' + b + '</span></div>';
  }

  function evenements(l) {
    var es = CG.evenementsA(l.id);
    if (!es.length) return '<p class="ui-meta">Aucun événement noté ici.</p>';
    return '<ul class="ui-liste cg-chrono">' + es.map(function (e) {
      var qui = e.personnes.map(function (id) { return CG.lienPersonne(CG.personne(id)); }).join(', ');
      return '<li class="ui-ligne"><span class="cg-chrono-an">' + e.annee + '</span><span class="cg-chrono-txt"><b>' + CG.esc(e.titre) + '</b>' + (qui ? ' · ' + qui : '') + '</span>' + ((e.statut || 'fait') !== 'fait' ? CG.marque(e.statut, e.source, { seul: true }) : '') + '</li>';
    }).join('') + '</ul>';
  }

  CG.views.lieu = {
    titre: 'Lieu',
    render: function (root, args) {
      var l = CG.lieu(args[0]);
      if (!l) { root.innerHTML = '<div class="ui-page"><div class="ui-vide"><span class="ui-vide-titre">Lieu introuvable</span><a class="ui-btn ui-btn--2" href="#/carte">Revenir à la carte</a></div></div>'; return; }
      var modif = (CG.modifs || {})[l.id];
      /* un nom historique qui répète le titre ne dit rien de plus */
      var autres = (l.nomsHistoriques || []).filter(function (n) { return n.toLowerCase().indexOf(l.nom.toLowerCase()) !== 0; });
      var premiere = D.residences.filter(function (r) { return r.lieu === l.id; }).map(function (r) { return r.de; }).sort()[0];
      var album = CG.photosLieu(l), docs = CG.documentsA(l.id).filter(function (x) { return !CG.estPhoto(x); });
      root.innerHTML = '<article class="ui-page cg-fiche cg-fiche-lieu">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/carte' + (premiere ? '/' + premiere : '') + '">← Retour à la carte</a></nav>' +
        '<header class="cg-fiche-tete">' +
        '<p class="ui-label">' + CG.esc(l.type) + '</p>' +
        '<h1 class="cg-display cg-display--fiche">' + CG.esc(l.nom) + '</h1>' +
        (autres.length ? '<p class="cg-petit">Aussi : ' + autres.map(CG.esc).join(', ') + '</p>' : '') +
        '<a class="ui-btn ui-btn--2" href="' + CG.lienDepot('places', l.id) + '">Je sais quelque chose</a>' +
        '</header>' + album +
        '<div class="cg-lieu-grille">' +
        '<div class="cg-carte-lieu"></div>' +
        '<div class="cg-lieu-texte">' +
        '<div class="ui-chiffres" style="--cols:1"><div class="ui-chiffre"><span class="ui-label">Période</span><span class="cg-periode">' + CG.val(l.periode, l.statut, l.sources) + '</span>' +
        '<span class="ui-chiffre-periode">' + CG.marque(l.statut, l.sources) + '</span></div></div>' +
        (modif ? '<p class="cg-modif">' + CG.voyant('non_verifie') + '<span>Période modifiée le ' + CG.esc(modif.date) + ', d’après un témoignage. <button type="button" class="cg-lien" data-annuler="' + modif.id + '">Annuler</button></span></p>' : '') +
        '<p class="cg-lecture">' + CG.esc(CG.texteLieu(l)) + '</p>' +
        '</div></div>' +
        /* personne n'y a vécu mais il s'y est passé quelque chose : on ne montre pas un vide */
        (premiere || !CG.evenementsA(l.id).length ? '<section class="ui-section"><div class="ui-section-tete"><h2>Qui y a vécu</h2><span class="ui-meta">Une barre par séjour</span></div>' + habitants(l) + '</section>' : '') +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Ce qui s’y est passé</h2></div>' + evenements(l) + '</section>' +
        CG.objetsLies(CG.objetsA(l.id), 'Objets') +
        '<div class="cg-fiche-grille cg-fiche-grille--egal">' +
        (album ? '' : '<section class="ui-section"><div class="ui-section-tete"><h2>Images d’hier et d’aujourd’hui</h2></div>' +
        '<div class="ui-vide"><span class="ui-vide-titre">Aucune image de ' + CG.esc(l.nom) + '</span><p>Une carte postale, une photo de famille, une vue prise en passant : tout aide à situer le lieu.</p>' +
        '<a class="ui-btn ui-btn--2" href="' + CG.lienPhoto('places', l.id) + '">Déposer une image</a></div></section>') +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Documents</h2></div>' + CG.listeDocs(docs, 'Aucun document rattaché à ce lieu.') + '</section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Récits</h2></div>' + CG.listeRecits(CG.recitsA(l.id)) + '</section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Sources</h2></div>' + CG.listeSources(l.sources || []) + '</section>' +
        '</div></article>';

      var cont = root.querySelector('.cg-carte-lieu');
      if (!CG.situe(l)) { cont.innerHTML = '<p class="ui-meta cg-carte-vide">Pas encore placé sur la carte.</p>'; return; }
      CG.creerCarte(cont, { center: CG.coord(l), zoom: l.type === 'pays' ? 5 : 11, controles: true }).then(function (m) {
        if (!m) return;
        if (!m.getContainer().isConnected) { CG.detruireCarte(m); return; }
        carte = m;
        D.places.filter(CG.situe).forEach(function (o) {
          var el = CG.marqueurLieu(o);
          if (o.id === l.id) el.classList.add('est-choisi', 'est-occupe');
          new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(CG.coord(o)).addTo(m);
        });
      });
    },
    destroy: function () { CG.detruireCarte(carte); carte = null; }
  };
})();
