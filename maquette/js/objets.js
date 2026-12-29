/* Objets de famille : la liste (#/objets) et la fiche (#/objet/<id>). Une fiche = l'objet en grand, son histoire,
   puis son parcours de main en main, trous compris. Données : `objets` de data.js et de la base (CONTRAT.md). */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var ACCUEIL_MAX = 3;

  CG.objets = function () { return D.objets || []; };
  CG.objet = function (id) { return CG.objets().find(function (o) { return o.id === id; }); };
  function a(champ, id) { return function (o) { return (o[champ] || []).indexOf(id) >= 0; }; }
  CG.objetsDe = function (id) {
    return CG.objets().filter(function (o) { return a('personnes', id)(o) || (o.parcours || []).some(function (m) { return m.personne === id; }); });
  };
  CG.objetsA = function (id) {
    return CG.objets().filter(function (o) { return a('lieux', id)(o) || (o.parcours || []).some(function (m) { return m.lieu === id; }); });
  };

  /* ce qu'on montre de l'objet : sa photo, sinon son dessin s'il est décrit, sinon la place qui l'attend */
  function image(o) {
    var ph = CG.photoObjet(o.id)[0];
    if (ph) return { face: 'photo', html: '<img src="' + CG.esc(ph.fichier) + '" alt="' + CG.esc(ph.titre) + '" loading="lazy">', doc: ph };
    if (o.dessin && CG.dessins[o.dessin]) return { face: 'dessin', html: CG.dessins[o.dessin]() };
    return { face: 'vide', html: '' };
  }

  function carte(o) {
    var im = image(o);
    return '<li><a class="cg-objet-carte" href="#/objet/' + encodeURIComponent(o.id) + '">' +
      '<span class="cg-objet-image" data-face="' + im.face + '">' + (im.html || '<span class="cg-objet-attente">Photo à trouver</span>') + '</span>' +
      '<span class="ui-label">' + CG.esc(o.type) + (o.periode ? ' · ' + CG.esc(o.periode) : '') + '</span>' +
      '<span class="cg-objet-nom">' + CG.esc(o.nom) + '</span>' +
      (o.accroche ? '<span class="cg-objet-accroche">' + CG.esc(o.accroche) + '</span>' : '') + '</a></li>';
  }
  function grille(l) { return '<ul class="cg-objets">' + l.map(carte).join('') + '</ul>'; }
  var LIEN_AJOUT = '/deposer?objet=1';

  CG.objetsLies = function (l, titre) {
    if (!l.length) return '';
    return '<section class="ui-section cg-s-objets"><div class="ui-section-tete"><h2>' + titre + '</h2></div>' + grille(l) + '</section>';
  };
  CG.bandeObjets = function () {
    var l = CG.objets();
    if (!l.length) return '';
    return '<section class="ui-section cg-accueil-objets"><div class="ui-section-tete"><h2>Objets de famille</h2><a class="ui-meta" href="#/objets">Tous les objets</a></div>' + grille(l.slice(0, ACCUEIL_MAX)) + '</section>';
  };

  CG.views.objets = {
    titre: 'Objets de famille',
    render: function (root) {
      var l = CG.objets();
      root.innerHTML = '<div class="ui-page cg-objets-page">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/documents">← Retour aux documents</a></nav>' +
        '<header class="cg-fiche-tete"><p class="ui-label">' + l.length + ' objet' + (l.length > 1 ? 's' : '') + '</p>' +
        '<h1 class="cg-display cg-display--fiche">Objets de famille</h1>' +
        '<p class="cg-lecture">Un cachet, une montre, un meuble : pour chacun, ce que c’est, d’où il vient et entre quelles mains il est passé.</p>' +
        '<a class="ui-btn" href="' + LIEN_AJOUT + '">Ajouter un objet</a></header>' + grille(l) + '</div>';
    }
  };

  /* le parcours : une étape par main ou par lieu ; ce qui n'est pas sûr garde son trait, la suite inconnue reste ouverte */
  function parcours(o) {
    var et = o.parcours || [];
    if (!et.length && !o.suite) return '';
    return '<section class="ui-section cg-s-parcours"><div class="ui-section-tete"><h2>De main en main</h2></div><ol class="cg-parcours">' + et.map(function (m) {
      var p = m.personne && CG.personne(m.personne), li = m.lieu && CG.lieu(m.lieu);
      var qui = p ? CG.lienPersonne(p) : m.nom ? CG.esc(m.nom) : CG.lienLieu(li);
      return '<li data-statut="' + CG.statutDe(m.statut) + '"><span class="cg-parcours-an">' + CG.esc(m.quand || 'sans date') + '</span>' +
        '<span class="cg-parcours-corps"><b>' + qui + '</b>' + (li && (p || m.nom) ? '<small>' + CG.lienLieu(li) + '</small>' : '') + '<span>' + CG.esc(m.texte) + '</span></span>' +
        ((m.statut || 'fait') !== 'fait' ? CG.marque(m.statut, m.source, { seul: true }) : '') + '</li>';
    }).join('') +
      (o.suite ? '<li data-statut="ouvert"><span class="cg-parcours-an">Ensuite</span><span class="cg-parcours-corps"><span>' + CG.esc(o.suite) + '</span>' +
        '<a class="ui-btn ui-btn--2" href="' + CG.lienDepotSujet(o.nom + ' : ' + o.suite) + '">Je sais quelque chose</a></span></li>' : '') + '</ol></section>';
  }

  function ligne(cle, html) {
    return html ? '<li class="ui-ligne"><span class="ui-label cg-docv-cle">' + cle + '</span><span class="ui-ligne-titre">' + html + '</span></li>' : '';
  }

  CG.views.objet = {
    titre: 'Objet',
    render: function (root, args) {
      var o = CG.objet(args[0]);
      if (!o) {
        this.titre = 'Objet introuvable';
        root.innerHTML = '<div class="ui-page"><div class="ui-vide"><h1 class="ui-vide-titre">Cet objet n’est pas dans la liste</h1><a class="ui-btn ui-btn--2" href="#/objets">Voir les objets</a></div></div>';
        return;
      }
      this.titre = o.nom;
      var im = image(o), autres = CG.photoObjet(o.id).slice(1);
      var qui = (o.personnes || []).map(function (id) { return CG.lienPersonne(CG.personne(id)); }).filter(Boolean);
      var ou = (o.lieux || []).map(function (id) { return CG.lienLieu(CG.lieu(id)); }).filter(Boolean);
      var ajout = '/deposer?photo=1&sujet=' + encodeURIComponent(o.nom);
      root.innerHTML = '<article class="ui-page cg-docv cg-objetv">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/objets">← Retour aux objets</a></nav>' +
        '<div class="cg-docv-grille">' +
        '<header class="cg-fiche-tete cg-docv-tete"><p class="ui-label">' + CG.esc(o.type) + (o.periode ? ' · ' + CG.esc(o.periode) : '') + '</p>' +
        '<h1 class="cg-docv-titre">' + CG.esc(o.nom) + '</h1>' +
        (o.accroche ? '<p class="cg-lecture">' + CG.esc(o.accroche) + '</p>' : '') +
        '<div>' + CG.marque(o.statut, o.sources) + '</div></header>' +
        '<figure class="cg-docv-objet cg-objetv-image" data-face="' + im.face + '">' +
        (im.face === 'vide'
          ? '<div class="ui-vide cg-docv-manque"><span class="ui-vide-titre">Pas encore de photo</span><p>' + CG.esc(o.photoAppel || 'Si vous avez cet objet, ou si vous passez devant, une photo au téléphone suffit.') + '</p><a class="ui-btn" href="' + ajout + '">Ajouter une photo</a></div>'
          : im.face === 'photo' ? '<a href="#/document/' + encodeURIComponent(im.doc.id) + '">' + im.html + '</a>' : im.html) +
        (im.face === 'dessin' && o.dessinLegende ? '<figcaption class="cg-petit">' + CG.esc(o.dessinLegende) + ' <a href="' + ajout + '">Ajouter une photo</a></figcaption>' : '') + '</figure>' +
        '<ul class="ui-liste cg-docv-infos">' +
        ligne('Ce que c’est', CG.esc(o.description)) + ligne('Matière', CG.esc(o.matiere)) + ligne('Dimensions', CG.esc(o.dimensions)) +
        ligne(qui.length > 1 ? 'Personnes' : 'Personne', qui.join(', ')) + ligne(ou.length > 1 ? 'Lieux' : 'Lieu', ou.join(', ')) +
        ligne('Où il est', CG.esc(o.ouIlEst)) + '</ul></div>' +
        '<div class="cg-fiche-grille"><div class="cg-fiche-principal">' +
        (o.histoire ? '<section class="ui-section"><div class="ui-section-tete"><h2>Son histoire</h2></div><p class="cg-lecture">' + CG.esc(o.histoire) + '</p></section>' : '') +
        parcours(o) +
        (autres.length ? '<section class="ui-section"><div class="ui-section-tete"><h2>En photo</h2></div><div class="cg-album">' + autres.map(function (d) { return CG.tirage(d, { paresse: true }); }).join('') + '</div></section>' : '') +
        '</div><aside class="cg-fiche-cote">' +
        ((o.inconnus || []).length ? '<section class="ui-section cg-trous"><div class="ui-section-tete"><h2>Ce qu’on ne sait pas</h2></div>' + CG.listeInconnus(o.inconnus, o.nom) + '</section>' : '') +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Sources</h2></div>' + CG.listeSources(o.sources || []) + '</section>' +
        '</aside></div></article>';
    }
  };
})();
