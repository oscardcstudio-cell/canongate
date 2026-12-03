/* Accueil : le nom, les armes, ce jour-là, les entrées, les récits, ce qu'on ne sait pas. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;

  function ceJour() {
    var auj = CG.aujourdhui(), an = auj.getFullYear();
    var mmjj = ('0' + (auj.getMonth() + 1)).slice(-2) + '-' + ('0' + auj.getDate()).slice(-2);
    /* 1. un fait daté de ce jour exact */
    var exact = null;
    D.persons.forEach(function (p) {
      ['naissance', 'deces'].forEach(function (k) {
        var d = p[k];
        if (d && d.date && d.date.slice(5) === mmjj) exact = { p: p, k: k, d: d };
      });
    });
    /* 2. sinon l'anniversaire rond de l'année */
    var rond = null, meilleur = 0;
    D.events.forEach(function (e) {
      var ecart = an - e.annee;
      var poids = ecart % 100 === 0 ? 3 : ecart % 50 === 0 ? 2 : ecart % 25 === 0 ? 1 : 0;
      if (poids > meilleur && e.statut !== 'legende') { meilleur = poids; rond = e; }
    });
    var tete = '<div class="ui-section-tete"><h2>Ce jour-là</h2><span class="ui-meta">' + CG.esc(CG.dateFr(auj)) + '</span></div>';
    if (exact) {
      var ev = exact.k === 'deces' ? 'mort' : 'naissance';
      return tete + '<div class="cg-cejour"><p class="cg-cejour-chiffre"><span>' + (an - exact.d.annee) + '</span><small>ans</small></p>' +
        '<div class="cg-cejour-texte"><p class="cg-lecture">Le ' + CG.esc(CG.dateFr(new Date(exact.d.date))) + ', ' + ev + ' de ' + CG.lienPersonne(exact.p) + '.</p>' +
        CG.marque(exact.d.statut, exact.p.sources) + '</div></div>';
    }
    if (!rond) return tete + '<p class="ui-meta">Aucun fait daté d’aujourd’hui dans l’archive.</p>';
    var l = CG.lieu(rond.lieu);
    var qui = rond.personnes.map(function (id) { return CG.lienPersonne(CG.personne(id)); }).join(', ');
    return tete + '<div class="cg-cejour">' +
      '<p class="cg-cejour-chiffre"><span>' + (an - rond.annee) + '</span><small>ans cette année</small></p>' +
      '<div class="cg-cejour-texte">' +
      '<p class="cg-lecture"><b>' + rond.annee + '.</b> ' + CG.esc(rond.titre) + '.</p>' +
      '<p class="cg-cejour-meta">' + (qui ? qui + ' · ' : '') + CG.lienLieu(l) + ' ' + CG.marque(rond.statut, rond.source) + '</p>' +
      '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/carte/' + rond.annee + '">Voir ' + rond.annee + ' sur la carte</a></div>' +
      '<p class="ui-meta">Aucun fait de l’archive n’est daté d’un ' + auj.getDate() + ' ' + auj.toLocaleDateString('fr-FR', { month: 'long' }) +
      '. <button type="button" class="cg-lien" data-chat-ouvrir data-contexte="Un fait daté d’un ' + auj.getDate() + ' ' + auj.toLocaleDateString('fr-FR', { month: 'long' }) + '">Vous en connaissez un ?</button></p>' +
      '</div></div>';
  }

  function entrees() {
    var ps = D.persons, aRetrouver = ps.filter(function (p) { return p.placeholder; }).length;
    var documentees = ps.filter(function (p) { return !p.placeholder && !p.vivant; }).length;
    var gens = Math.max.apply(null, ps.map(function (p) { return p.generation; }));
    var docs = CG.tousDocuments();
    var manque = docs.filter(function (d) { return d.statut === 'manquant'; }).length;
    var avalider = docs.filter(function (d) { return d.statut === 'a_valider'; }).length;
    var rs = CG.recits();
    function cell(href, label, val, unite, delta, periode) {
      return '<a class="ui-chiffre cg-entree" href="' + href + '"><span class="ui-label">' + label + '</span>' +
        '<span class="ui-chiffre-valeur">' + val + '<small>' + unite + '</small></span>' +
        '<span class="ui-chiffre-delta">' + delta + '</span><span class="ui-chiffre-periode">' + periode + '</span></a>';
    }
    return '<div class="ui-section-tete"><h2>Entrer dans l’archive</h2><span class="ui-meta">Quatre manières de la parcourir</span></div>' +
      '<div class="ui-chiffres cg-entrees" style="--cols:4">' +
      cell('#/arbre', '02 · L’arbre', documentees, 'personnes documentées', gens + ' générations, ' + aRetrouver + ' à retrouver', 'Ouvrir l’arbre') +
      cell('#/carte', '03 · La carte', D.places.length, 'lieux', 'De l’Aude à l’Oise, et une légende d’Écosse', '1580 → aujourd’hui') +
      cell('#/recits', '04 · Récits', rs.length, 'moments', 'Ceux qui ont changé le cours de la famille', 'Lire les récits') +
      cell('#/archives', '05 · Archives', docs.length, 'documents', manque + ' manquent, ' + avalider + ' à valider', 'Voir et déposer') +
      '</div>';
  }

  function vignettes() {
    var rs = CG.recits();
    return '<div class="ui-section-tete"><h2>Récits</h2><a class="ui-meta" href="#/recits">Tous les récits</a></div>' +
      '<ol class="cg-vignettes">' + rs.map(function (r, i) {
        return '<li style="--i:' + i + '"><a class="cg-vignette" href="#/recit/' + r.id + '">' +
          '<span class="cg-vignette-num">' + ('0' + (r.numero || i + 1)).slice(-2) + '</span>' +
          '<span class="ui-label">' + CG.esc(r.periode) + '</span>' +
          '<span class="cg-vignette-titre">' + CG.esc(r.titre) + '</span>' +
          '<span class="cg-vignette-accroche">' + CG.esc(r.accroche) + '</span></a></li>';
      }).join('') + '</ol>';
  }

  function lacunes() {
    var ls = CG.lacunes();
    return '<div class="ui-section-tete"><h2>Ce qu’on ne sait pas encore</h2><span class="ui-meta">Chaque trou est un appel à la famille</span></div>' +
      '<ul class="cg-lacunes">' + ls.map(function (l) {
        return '<li class="ui-vide"><span class="ui-vide-titre">' + CG.esc(l.titre) + '</span>' +
          (l.appel ? '<p>' + CG.esc(l.appel) + '</p>' : '') +
          '<button type="button" class="ui-btn ui-btn--2" data-chat-ouvrir data-contexte="' + CG.esc(l.titre) + '">Je sais quelque chose</button></li>';
      }).join('') + '</ul>';
  }

  function lire() {
    return '<div class="ui-section-tete"><h2>Comment lire l’archive</h2><span class="ui-meta">Partout, la même règle</span></div>' +
      '<div class="cg-lire"><p class="cg-lecture">Chaque fait dit d’où on le tient. Sa forme change selon ce qu’on en sait : un trait plein pour ce qu’une source affirme, des tirets pour une déduction, des pointillés pour ce que personne n’a encore vérifié, un trait creux pour la légende. Touchez une marque pour lire sa source.</p>' +
      CG.legende() + '</div>';
  }

  function sources() {
    return '<div class="ui-section-tete"><h2>Sources de cette maquette</h2></div><ul class="ui-liste cg-sources">' +
      Object.keys(D.sources).map(function (k) {
        return '<li class="ui-ligne"><span class="cg-src-ico" aria-hidden="true">§</span><span class="ui-ligne-titre">' + CG.lienSource(k) + '</span></li>';
      }).join('') + '</ul>';
  }

  CG.views.accueil = {
    titre: 'Accueil',
    render: function (root) {
      var a = CG.accueil();
      var noms = a.titre.split(' de ');
      root.innerHTML = '<div class="ui-page cg-accueil">' +
        '<section class="cg-une">' +
        '<div class="cg-une-texte">' +
        '<p class="ui-label">' + CG.esc(a.sousTitre) + '</p>' +
        '<h1 class="cg-display">' + (noms.length === 2 ? CG.esc(noms[0]) + '<span>de ' + CG.esc(noms[1]) + '</span>' : CG.esc(a.titre)) + '</h1>' +
        '<p class="cg-lecture cg-intro">' + CG.esc(a.intro) + '</p>' +
        '<div class="ui-actions"><a class="ui-btn" href="#/carte">Voir la famille se déplacer</a>' +
        '<a class="ui-btn ui-btn--2" href="#/archives">Déposer un document</a></div>' +
        '</div>' +
        '<figure class="cg-blason" data-blason-zone>' + CG.blasonSVG(false) +
        '<figcaption>' + CG.blasonTexte() +
        '<p class="ui-meta" data-blason-lecture aria-live="polite"></p>' +
        '<p class="cg-blason-source">' + CG.marque('fait', 'chaix') + '<span class="ui-meta">Armes d’origine : ' + CG.esc(D.blason.primitif.charAt(0).toLowerCase() + D.blason.primitif.slice(1)) +
        (D.blason.devise ? ' Devise : ' + CG.esc(D.blason.devise) + '.' : ' Devise inconnue.') + '</span></p>' +
        '</figcaption></figure>' +
        '</section>' +
        '<section class="ui-section cg-apparait">' + ceJour() + '</section>' +
        '<section class="ui-section cg-apparait">' + entrees() + '</section>' +
        '<section class="ui-section cg-apparait">' + vignettes() + '</section>' +
        '<section class="ui-section cg-apparait">' + lacunes() + '</section>' +
        '<section class="ui-section cg-apparait">' + lire() + '</section>' +
        '<section class="ui-section cg-apparait">' + sources() + '</section>' +
        '</div>';
      CG.lierBlason(root.querySelector('[data-blason-zone]'));
    }
  };
})();
