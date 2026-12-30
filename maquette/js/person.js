/* Fiche personne : qui, quand (avec statut), fonction, famille, frise de vie, mini-carte,
   documents, récits, sources, et ce qu'on ne sait pas, chaque trou avec son bouton. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var carte = null;

  var ETAT_DOC = { valide: 'ok', a_valider: 'attente', manquant: 'inactif' };
  var NOM_ETAT_DOC = { valide: 'Validé', a_valider: 'À valider', manquant: 'Manquant' };
  CG.ETAT_DOC = ETAT_DOC; CG.NOM_ETAT_DOC = NOM_ETAT_DOC;

  function chiffre(label, valeur, sous, statut, sources) {
    var v = valeur == null ? '<span class="cg-inconnu-val">—</span>' :
      (statut && statut !== 'fait' ? CG.val(valeur, statut, sources) : CG.esc(valeur));
    return '<div class="ui-chiffre"><span class="ui-label">' + label + '</span>' +
      '<span class="ui-chiffre-valeur">' + v + '</span>' +
      '<span class="ui-chiffre-periode">' + (sous || '') + '</span></div>';
  }

  function chrono(p) {
    var items = [];
    CG.residences(p.id).forEach(function (r) {
      items.push({ y: r.de, html: '<span class="cg-chrono-an">' + (r.a >= CG.aujourdhui().getFullYear() ? 'depuis ' + r.de : r.de === r.a ? r.de : r.de + '–' + r.a) + '</span><span class="cg-chrono-txt">' + (r.de === r.a ? 'À ' : 'Vit à ') + CG.lienLieu(CG.lieu(r.lieu)) + '</span>' + ((r.statut || 'fait') !== 'fait' ? CG.marque(r.statut, p.sources, { seul: true }) : '') });
    });
    CG.evenementsDe(p.id).forEach(function (e) {
      items.push({ y: e.annee + 0.5, id: e.id, html: '<span class="cg-chrono-an">' + e.annee + '</span><span class="cg-chrono-txt"><b>' + CG.esc(e.titre) + '</b> · ' + CG.lienLieu(CG.lieu(e.lieu)) + '</span>' + ((e.statut || 'fait') !== 'fait' ? CG.marque(e.statut, e.source, { seul: true }) : '') });
    });
    items.sort(function (a, b) { return a.y - b.y; });
    return items;
  }

  function frise(p) {
    var rs = CG.residences(p.id), es = CG.evenementsDe(p.id);
    var ys = [];
    rs.forEach(function (r) { ys.push(r.de, r.a); });
    es.forEach(function (e) { ys.push(e.annee); });
    if (p.naissance && p.naissance.annee) ys.push(p.naissance.annee);
    if (p.deces && p.deces.annee) ys.push(p.deces.annee);
    if (!ys.length) return '';
    var a = Math.min.apply(null, ys), b = Math.max.apply(null, ys);
    if (b - a < 10) { a -= 5; b += 5; }
    var x = function (y) { return ((y - a) / (b - a) * 100).toFixed(2) + '%'; };
    var w = function (y1, y2) { return ((y2 - y1) / (b - a) * 100).toFixed(2) + '%'; };
    return '<div class="cg-frise" aria-hidden="true">' +
      '<div class="cg-frise-sejours">' + rs.map(function (r) {
        /* une barre trop courte ne porte pas de libellé : le nom reste dans la liste dessous et en title */
        var large = (r.a - r.de) / (b - a) >= 0.08;
        var nomLieu = CG.esc(CG.lieu(r.lieu).nom);
        return '<span class="cg-sejour" data-statut="' + (r.statut || 'fait') + '" title="' + nomLieu + ', ' + r.de + '–' + r.a + '" style="left:min(' + x(r.de) + ', 100% - var(--s4));width:' + w(r.de, r.a) + '">' + (large ? '<span>' + nomLieu + '</span>' : '') + '</span>';
      }).join('') + '</div>' +
      '<div class="cg-frise-evts">' + es.map(function (e) { return '<span class="cg-frise-evt" data-statut="' + (e.statut || 'fait') + '" style="left:' + x(e.annee) + '"></span>'; }).join('') + '</div>' +
      '<div class="cg-frise-axe"><span>' + a + '</span><span>' + b + '</span></div></div>';
  }

  function famille(p) {
    var lignes = [];
    CG.parents(p).forEach(function (o) { lignes.push(['Parent', o, p.parentStatut]); });
    CG.conjoints(p).forEach(function (o) { lignes.push(['Conjoint' + (o.sexe === 'F' ? 'e' : ''), o]); });
    CG.fratrie(p).forEach(function (o) { lignes.push([o.sexe === 'F' ? 'Sœur' : 'Frère', o]); });
    CG.enfants(p.id).forEach(function (o) { lignes.push(['Enfant', o, o.parentStatut]); });
    if (!lignes.length) return '<p class="ui-meta">Aucun lien connu.</p>';
    return '<ul class="ui-liste">' + lignes.map(function (l) {
      var o = l[1];
      return '<li class="ui-ligne"><span class="ui-label cg-lien-type">' + l[0] + '</span>' +
        '<span class="ui-ligne-titre"><a href="#/personne/' + o.id + '">' + CG.esc(CG.deLaFamille(o) ? o.prenom : CG.nom(o)) + '</a><small>' + CG.vieTexte(o) + '</small></span>' +
        '<span class="ui-ligne-valeur">' + (l[2] && l[2] !== 'fait' ? CG.marque(l[2], o.sources, { seul: true }) : '') + '</span></li>';
    }).join('') + '</ul>';
  }

  function docs(liste, vide) {
    if (!liste.length) return '<p class="ui-meta">' + vide + '</p>';
    return '<ul class="ui-liste">' + liste.map(function (d) {
      return '<li class="ui-ligne" data-etat="' + ETAT_DOC[d.statut] + '"><span class="ui-voyant" aria-hidden="true"></span>' +
        '<span class="ui-ligne-titre"><a href="#/document/' + encodeURIComponent(d.id) + '">' + CG.esc(d.titre) + '</a><small>' + CG.esc(NOM_ETAT_DOC[d.statut]) + (d.annee ? ' · ' + d.annee : '') + '</small></span><span></span></li>';
    }).join('') + '</ul>';
  }
  CG.listeDocs = docs;

  function sources(ids) {
    ids = ids.filter(function (s) { return CG.source(s); });
    if (!ids.length) return '<p class="ui-meta">Aucune source pour l’instant.</p>';
    return '<ul class="ui-liste">' + ids.map(function (s) {
      return '<li class="ui-ligne"><span class="cg-src-ico" aria-hidden="true">§</span><span class="ui-ligne-titre">' + CG.lienSource(s) + '</span><span></span></li>';
    }).join('') + '</ul>';
  }
  CG.listeSources = sources;

  function recitsLies(rs) {
    if (!rs.length) return '<p class="ui-meta">Aucun récit ne parle encore d’elle ou de lui.</p>';
    return '<ul class="ui-liste">' + rs.map(function (r) {
      return '<li class="ui-ligne"><span class="cg-num">' + ('0' + r.numero).slice(-2) + '</span><span class="ui-ligne-titre"><a href="#/recit/' + r.id + '">' + CG.esc(r.titre) + '</a><small>' + CG.esc(r.periode) + '</small></span><span></span></li>';
    }).join('') + '</ul>';
  }
  CG.listeRecits = recitsLies;

  function inconnus(liste, sujet, id) {
    if (!liste.length) return '';
    return '<ul class="cg-inconnus">' + liste.map(function (i) {
      return '<li><span class="cg-voyant" data-statut="non_verifie" aria-hidden="true"></span><span class="cg-inconnu-txt">' + CG.esc(i) + '</span>' +
        '<a class="ui-btn ui-btn--2" href="' + (id ? CG.lienDepot('persons', id, sujet + ' : ' + i) : CG.lienDepotSujet(sujet + ' : ' + i)) + '">Je sais quelque chose</a></li>';
    }).join('') + '</ul>';
  }
  CG.listeInconnus = inconnus;

  function temoignages(id) {
    var ts = CG.temoignages.filter(function (t) { return t.sujet === id; });
    if (!ts.length) return '';
    return '<section class="ui-section"><div class="ui-section-tete"><h2>Témoignages à valider</h2><span class="ui-meta">Laissés par la famille</span></div><ul class="ui-liste">' +
      ts.map(function (t) {
        return '<li class="ui-ligne" data-etat="attente"><span class="ui-voyant" aria-hidden="true"></span><span class="ui-ligne-titre">« ' + CG.esc(t.texte) + ' »<small>' + CG.esc(t.qui) + ', ' + CG.esc(t.date) + '</small></span><span class="ui-etat" data-etat="attente">À valider</span></li>';
      }).join('') + '</ul></section>';
  }
  CG.blocTemoignages = temoignages;

  CG.miniCarte = function (conteneur, lieuxIds, traits) {
    var ls = lieuxIds.map(CG.lieu).filter(CG.situe);
    if (!ls.length) { conteneur.innerHTML = '<p class="ui-meta cg-carte-vide">' + (lieuxIds.length ? 'Pas encore placé sur la carte.' : 'Aucun lieu connu.') + '</p>'; return Promise.resolve(null); }
    return CG.creerCarte(conteneur, { interactive: false, center: CG.coord(ls[0]), zoom: 8 }).then(function (map) {
      if (!map) return null;
      ls.forEach(function (l) { new maplibregl.Marker({ element: CG.marqueurLieu(l), anchor: 'center' }).setLngLat(CG.coord(l)).addTo(map); });
      if (traits && traits.length) map.getSource('traces').setData({ type: 'FeatureCollection', features: traits });
      if (ls.length > 1) {
        var b = new maplibregl.LngLatBounds(CG.coord(ls[0]), CG.coord(ls[0]));
        ls.forEach(function (l) { b.extend(CG.coord(l)); });
        map.fitBounds(b, { padding: { top: 40, bottom: 40, left: 40, right: 140 }, maxZoom: 10, duration: 0 });
      } else map.jumpTo({ center: CG.coord(ls[0]), zoom: 10 });
      return map;
    });
  };

  CG.views.personne = {
    titre: 'Fiche',
    render: function (root, args) {
      var p = CG.personne(args[0]);
      if (!p) { root.innerHTML = '<div class="ui-page"><div class="ui-vide"><span class="ui-vide-titre">Personne introuvable</span><a class="ui-btn ui-btn--2" href="#/arbre">Revenir à l’arbre</a></div></div>'; return; }
      var rs = CG.residences(p.id);
      var lieuxIds = [];
      rs.forEach(function (r) { if (lieuxIds.indexOf(r.lieu) < 0) lieuxIds.push(r.lieu); });
      [p.naissance, p.deces].forEach(function (d) { if (d && d.lieu && lieuxIds.indexOf(d.lieu) < 0) lieuxIds.push(d.lieu); });
      var docsP = CG.documentsDe(p.id).filter(function (x) { return !CG.estPhoto(x); });
      var items = chrono(p);
      var n = p.naissance || {}, d = p.deces || {};
      var sujet = CG.nom(p);

      root.innerHTML = '<article class="ui-page cg-fiche">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/arbre/' + CG.esc(p.id) + '">← Retour à l’arbre</a></nav>' +
        '<header class="cg-fiche-tete cg-tete-personne">' +
        '<div class="cg-tete-texte"><p class="ui-label">Génération ' + CG.romain(p.generation) + (p.placeholder ? ' · à retrouver' : '') + '</p>' +
        '<h1 class="cg-display cg-display--fiche">' + CG.esc(p.prenom) + (p.nom && !p.placeholder ? '<span>' + CG.esc(p.nom) + '</span>' : '') + '</h1>' +
        (p.fonction ? '<p class="cg-fiche-fonction cg-lecture">' + CG.esc(p.fonction) + ' ' + CG.marque(p.statut, p.sources) + '</p>' : '') +
        '</div>' + CG.photoTete(p) +
        '<div class="ui-actions cg-tete-gestes"><a class="ui-btn ui-btn--2" href="' + CG.lienDepot('persons', p.id) + '">Je sais quelque chose</a>' + CG.boutonPhoto('persons', p.id) + '</div>' +
        '</header>' +
        (p.placeholder ? '' : '<div class="ui-chiffres cg-fiche-chiffres" style="--cols:2">' +
          chiffre('Naissance', n.annee, n.lieu ? CG.lienLieu(CG.lieu(n.lieu)) : 'lieu inconnu', n.statut, p.sources) +
          (p.vivant ? chiffre('Aujourd’hui', CG.acc(p, 'vivant'), '') : chiffre('Mort', d.annee, d.lieu ? CG.lienLieu(CG.lieu(d.lieu)) : (d.annee ? 'lieu inconnu' : 'date inconnue'), d.statut, p.sources)) +
          '</div>') +
        '<div class="cg-fiche-grille">' +
        '<div class="cg-fiche-principal">' +
        (CG.bio(p) && CG.bio(p) !== p.fonction ? '<section class="ui-section cg-s-sait"><div class="ui-section-tete"><h2>Ce qu’on sait</h2></div><p class="cg-lecture">' + CG.esc(CG.bio(p)) + '</p>' + (p.note ? '<p class="cg-note">' + CG.voyant('deduction') + CG.esc(p.note) + '</p>' : '') + '</section>' : (p.note ? '<section class="ui-section"><p class="cg-note">' + CG.voyant('deduction') + CG.esc(p.note) + '</p></section>' : '')) +
        (items.length ? '<section class="ui-section cg-s-vie"><div class="ui-section-tete"><h2>Sa vie</h2>' + (rs.length ? '<a class="ui-meta" href="#/carte/' + rs[0].de + '">La suivre sur la carte</a>' : '') + '</div>' +
          frise(p) + '<ul class="ui-liste cg-chrono">' + items.map(function (it) { return '<li class="ui-ligne"' + (it.id && it.id === args[1] ? ' data-vise' : '') + '>' + it.html + '</li>'; }).join('') + '</ul></section>' : '') +
        CG.blocPreuve(p) + CG.photosPersonne(p) + CG.objetsLies(CG.objetsDe(p.id), 'Ses objets') +
        ((p.inconnus || []).length ? '<section class="ui-section cg-trous"><div class="ui-section-tete"><h2>Ce qu’on ne sait pas</h2><span class="ui-meta">' + p.inconnus.length + ' trou' + (p.inconnus.length > 1 ? 's' : '') + '</span></div>' + inconnus(p.inconnus, sujet, p.id) + '</section>' : '') +
        temoignages(p.id) +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Récits</h2></div>' + recitsLies(CG.recitsDe(p.id)) + '</section>' +
        '</div>' +
        '<aside class="cg-fiche-cote">' +
        '<section class="ui-section cg-s-famille"><div class="ui-section-tete"><h2>Famille</h2></div>' + famille(p) + '</section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Ses lieux</h2></div><div class="cg-carte-mini"></div>' +
        (lieuxIds.length ? '<p class="cg-petit cg-lieux-liens">' + lieuxIds.map(function (id) { return CG.lienLieu(CG.lieu(id)); }).join(' · ') + '</p>' : '') + '</section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Documents</h2><a class="ui-meta" href="' + CG.lienDepot('persons', p.id) + '">Déposer</a></div>' + docs(docsP, 'Aucun document pour l’instant.') + '</section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Sources</h2></div>' + sources(p.sources || []) + '</section>' +
        '</aside></div></article>';

      var traits = [];
      for (var i = 1; i < rs.length; i++) {
        if (rs[i].lieu === rs[i - 1].lieu || !CG.situe(CG.lieu(rs[i].lieu)) || !CG.situe(CG.lieu(rs[i - 1].lieu))) continue;
        var st = [rs[i].statut, rs[i - 1].statut].indexOf('legende') >= 0 ? 'legende' : (rs[i].statut || rs[i - 1].statut || 'fait');
        traits.push({ type: 'Feature', properties: { statut: st, opacite: 1 }, geometry: { type: 'LineString', coordinates: CG.arc(CG.coord(CG.lieu(rs[i - 1].lieu)), CG.coord(CG.lieu(rs[i].lieu))) } });
      }
      CG.miniCarte(root.querySelector('.cg-carte-mini'), lieuxIds, traits).then(function (m) {
        if (!m) return;
        if (!m.getContainer().isConnected) { CG.detruireCarte(m); return; }
        carte = m;
      });
    },
    destroy: function () { CG.detruireCarte(carte); carte = null; }
  };
})();
