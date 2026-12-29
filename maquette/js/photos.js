/* Photos de famille : un tirage (marge de papier, image entière, légende dessous) sur la fiche, le lieu,
   l'accueil et la page du document. Une photo = un document `type: "photo"` avec un `fichier`.
   En ajouter une passe par le dépôt : elle n'apparaît ici qu'une fois rangée (CONTRAT.md). */
(function () {
  'use strict';
  var CG = window.CG;
  var AVANT_LA_PHOTO = 1845;   /* qui est mort avant n'a pas pu être photographié : on ne lui réclame rien */
  var BANDE_MAX = 12;

  CG.estPhoto = function (d) { return !!d && d.type === 'photo' && !!d.fichier; };
  function photos(liste) { return liste.filter(CG.estPhoto); }
  function parAnnee(a, b) { return (a.annee || 9999) - (b.annee || 9999); }
  /* où elle va : `principale` (identifiant de la personne ou de l'objet) l'emporte, sinon celle où l'on voit le moins de monde */
  function parTete(id) {
    return function (a, b) {
      return (b.principale === id) - (a.principale === id) ||
        (a.personnes || []).length - (b.personnes || []).length || parAnnee(a, b);
    };
  }

  CG.tirage = function (d, o) {
    o = o || {};
    var r = d.l && d.h ? (d.l / d.h).toFixed(3) : '';
    var sous = o.sous == null ? d.titre + (d.annee ? ', ' + d.annee : '') : o.sous;
    return '<figure class="cg-tirage' + (o.classe ? ' ' + o.classe : '') + '" data-photo="' + CG.esc(d.id) + '"' + (r ? ' style="--r:' + r + '"' : ' data-sans-taille') + '>' +
      '<a href="#/document/' + encodeURIComponent(d.id) + '"><span class="cg-tirage-image"><img src="' + CG.esc(d.fichier) + '" alt="' + CG.esc(d.titre) + '"' + (o.paresse ? ' loading="lazy"' : '') + '></span>' +
      '<figcaption>' + (o.legende && d.legende ? '<span class="cg-tirage-mot">' + CG.esc(d.legende) + '</span>' : '') +
      (sous ? '<span class="cg-tirage-sous">' + CG.esc(sous) + '</span>' : '') + '</figcaption></a></figure>';
  };
  /* taille inconnue à l'avance : le tirage prend les proportions de l'image dès qu'elle arrive ; une image qui n'arrive pas le dit */
  document.addEventListener('load', function (e) {
    var f = e.target.tagName === 'IMG' && e.target.closest('.cg-tirage[data-sans-taille]');
    if (f && e.target.naturalHeight) f.style.setProperty('--r', (e.target.naturalWidth / e.target.naturalHeight).toFixed(3));
  }, true);
  document.addEventListener('error', function (e) {
    if (e.target.tagName !== 'IMG' || !e.target.closest('.cg-tirage, .cg-objet-image, .cg-docv-objet')) return;
    var s = document.createElement('span');
    s.className = 'cg-photo-absente';
    s.textContent = 'Photo indisponible pour le moment';
    e.target.replaceWith(s);
  }, true);

  CG.lienPhoto = function (table, id, sujet) { return CG.lienDepot(table, id, sujet) + '&photo=1'; };
  CG.boutonPhoto = function (table, id) {
    var p = table === 'persons' && CG.personne(id);
    if (p && !tempsPhoto(p)) return '';
    return '<a class="ui-btn ui-btn--2" href="' + CG.lienPhoto(table, id) + '">Ajouter une photo</a>';
  };
  function tempsPhoto(p) {
    if (p.vivant) return true;
    if (p.deces && p.deces.annee) return p.deces.annee >= AVANT_LA_PHOTO;
    var y = CG.anneeRepere(p);
    return !!y && y >= AVANT_LA_PHOTO - 45;
  }

  function dePersonne(id) { return photos(CG.documentsDe(id)).sort(parTete(id)); }
  CG.photoTete = function (p) {
    var l = dePersonne(p.id);
    if (l.length) return '<div class="cg-tete-photo">' + CG.tirage(l[0], { classe: 'cg-tirage--tete' }) + '</div>';
    if (p.placeholder || !tempsPhoto(p)) return '';
    return '<div class="cg-tete-photo"><a class="cg-vide-photo" href="' + CG.lienPhoto('persons', p.id) + '">' +
      '<span>Pas encore de photo ici. Il y en a peut-être une dans un tiroir.</span><b>Ajouter une photo</b></a></div>';
  };
  CG.photosPersonne = function (p) {
    var l = dePersonne(p.id).slice(1).sort(parAnnee);
    if (!l.length) return '';
    return '<section class="ui-section cg-s-photos"><div class="ui-section-tete"><h2>En photo</h2></div>' + album(l) + '</section>';
  };
  function album(l, o) {
    return '<div class="cg-album">' + l.map(function (d) { return CG.tirage(d, Object.assign({ paresse: true }, o)); }).join('') + '</div>';
  }
  /* un lieu photographié s'ouvre sur ses photos : la première en grand */
  CG.photosLieu = function (l) {
    var ps = photos(CG.documentsA(l.id)).sort(parTete(l.id));
    if (!ps.length) return '';
    return '<section class="cg-lieu-photos" aria-label="Ce lieu en photo">' + CG.tirage(ps[0], { classe: 'cg-tirage--grand', legende: true }) +
      (ps.length > 1 ? album(ps.slice(1), { legende: true }) : '') +
      '<div class="ui-actions">' + CG.boutonPhoto('places', l.id) + '</div></section>';
  };
  CG.photoObjet = function (id) {
    return photos(CG.tousDocuments()).filter(function (d) { return (d.objets || []).indexOf(id) >= 0; }).sort(parTete(id));
  };
  /* accueil : rien tant qu'aucune photo n'est rangée */
  CG.bandePhotos = function () {
    var ps = photos(CG.tousDocuments()).sort(parAnnee);
    if (!ps.length) return '';
    return '<section class="ui-section cg-accueil-photos"><div class="ui-section-tete"><h2>En photo</h2><a class="ui-meta" href="/deposer?photo=1">Ajouter une photo</a></div>' +
      '<div class="cg-bande" tabindex="0" role="group" aria-label="Photos de la famille">' + ps.slice(0, BANDE_MAX).map(function (d) { return CG.tirage(d, { paresse: true }); }).join('') + '</div></section>';
  };
})();
