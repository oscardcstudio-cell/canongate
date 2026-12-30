/* Accueil : une page de titre (les armes, le nom, une phrase, un appel), puis un parcours court :
   les récits en défilé, ce jour-là, trois choses qu'on ne sait pas encore, et comment lire. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var LACUNES_VUES = 3;   /* les autres attendent « Voir les … autres » */

  function ceJour() {
    var auj = CG.aujourdhui(), an = auj.getFullYear();
    var jour = auj.getDate() + (auj.getDate() === 1 ? 'er' : '') + ' ' + auj.toLocaleDateString('fr-FR', { month: 'long' });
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
    var appel = '<p class="ui-meta cg-cejour-appel">Un fait daté d’un ' + CG.esc(jour) + ' ? <a href="' + CG.lienDepotSujet('Un fait daté d’un ' + jour) + '">Racontez-le</a></p>';
    if (exact) {
      var ev = exact.k === 'deces' ? 'mort' : 'naissance';
      return tete + '<div class="cg-cejour"><p class="cg-cejour-chiffre"><span>' + (an - exact.d.annee) + '</span><small>ans</small></p>' +
        '<div class="cg-cejour-texte"><p class="cg-lecture">Le ' + CG.esc(CG.dateFr(new Date(exact.d.date))) + ', ' + ev + ' de ' + CG.lienPersonne(exact.p) + '.</p>' +
        '<p class="cg-cejour-meta">' + CG.marque(exact.d.statut, exact.p.sources) + ' <a class="cg-lien" href="#comment-lire" data-lire>Comment lire ces marques</a>' + '</p></div></div>';
    }
    if (!rond) return tete + '<p class="cg-lecture">Rien de connu n’est daté d’aujourd’hui.</p>' + appel;
    var l = CG.lieu(rond.lieu);
    var qui = rond.personnes.map(function (id) { return CG.lienPersonne(CG.personne(id)); }).join(', ');
    return tete + '<div class="cg-cejour">' +
      '<p class="cg-cejour-chiffre"><span>' + (an - rond.annee) + '</span><small>ans cette année</small></p>' +
      '<div class="cg-cejour-texte">' +
      '<p class="cg-lecture"><b>' + rond.annee + '.</b> ' + CG.esc(rond.titre) + '.</p>' +
      '<p class="cg-cejour-meta">' + (qui ? qui + ' · ' : '') + CG.lienLieu(l) + ' ' + CG.marque(rond.statut, rond.source) + ' <a class="cg-lien" href="#comment-lire" data-lire>Comment lire ces marques</a>' + '</p>' +
      '<a class="cg-suite" href="#/carte/' + rond.annee + '">Voir ' + rond.annee + ' sur la carte</a>' +
      '</div></div>' + appel;
  }

  /* les récits : un défilé de cartes au téléphone, une grille au bureau */
  function recits() {
    var rs = CG.recits();
    return '<div class="ui-section-tete"><h2>Récits</h2><a class="ui-meta" href="#/recits">Tous les récits</a></div>' +
      '<ol class="cg-vignettes" aria-label="Récits">' + rs.map(function (r, i) {
        return '<li style="--i:' + i + '"><a class="cg-vignette" href="#/recit/' + CG.esc(r.id) + '">' +
          '<span class="cg-vignette-num">' + ('0' + (r.numero || i + 1)).slice(-2) + '</span>' +
          '<span class="ui-label">' + CG.esc(r.periode) + '</span>' +
          '<span class="cg-vignette-titre">' + CG.esc(r.titre) + '</span>' +
          '<span class="cg-vignette-accroche">' + CG.esc(r.accroche) + '</span></a></li>';
      }).join('') + '</ol>';
  }

  function lacunes() {
    var ls = CG.lacunes(), reste = ls.length - LACUNES_VUES;
    return '<div class="ui-section-tete"><h2>Ce qu’on ne sait pas encore</h2><span class="ui-meta">' + ls.length + ' questions ouvertes</span></div>' +
      '<ul class="cg-lacunes">' + ls.map(function (l, i) {
        return '<li class="ui-vide"' + (i >= LACUNES_VUES ? ' data-lacune-cachee hidden' : '') + '><span class="ui-vide-titre">' + CG.esc(l.titre) + '</span>' +
          (l.appel ? '<p>' + CG.esc(l.appel) + '</p>' : '') +
          '<a class="cg-suite" href="' + CG.lienDepotSujet(l.titre) + '">Je sais quelque chose</a></li>';
      }).join('') + '</ul>' +
      (reste > 0 ? '<button type="button" class="ui-btn ui-btn--2 cg-voir-tout" data-voir-lacunes>' + (reste > 1 ? 'Voir les ' + reste + ' autres' : 'Voir la dernière') + '</button>' : '');
  }

  function pied() {
    return '<div class="cg-pied-lire">' +
      '<div class="ui-section-tete"><h2>Comment lire</h2></div>' +
      '<p class="cg-lecture">Chaque fait dit d’où on le tient. Un trait plein pour ce qu’une source affirme, des tirets pour une déduction, des pointillés pour ce que personne n’a encore vérifié, un trait creux pour la légende. Touchez une marque pour lire sa source.</p>' +
      CG.legende() + '<p class="cg-petit"><a href="#/documents/sources">Toutes les sources</a>, dans Documents.</p></div>';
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
        '<div class="ui-actions cg-une-actions"><a class="ui-btn" href="#/recherche" role="button" data-recherche>Chercher toute la famille</a>' +
        '<a class="ui-btn ui-btn--2" href="#/carte">Voir la famille se déplacer</a></div>' +
        '</div>' +
        '<figure class="cg-blason">' + CG.blasonSVG(false) +
        '<figcaption class="cg-blason-legende">' + (D.blason.devise ? '<span class="cg-blason-devise">« ' + CG.esc(D.blason.devise) + ' »</span>' : '') + CG.esc(D.blason.actuel.replace(/ ; /, ', ').replace(/\.$/, '')) + '</figcaption></figure>' +
        '</section>' +
        '<section class="ui-section cg-accueil-recits">' + recits() + '</section>' +
        CG.bandeObjets() + CG.bandePhotos() +
        '<section class="ui-section">' + ceJour() + '</section>' +
        '<section class="ui-section">' + lacunes() + '</section>' +
        '<footer class="ui-section cg-pied" id="comment-lire" tabindex="-1">' + pied() + '</footer>' +
        '</div>';
      CG.signalerRecherche(root);
      /* la clé de lecture est en bas de page : le lien y mène sans quitter l'accueil */
      CG.$$('[data-lire]', root).forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          var pied = root.querySelector('#comment-lire');
          if (!pied) return;
          pied.scrollIntoView({ block: 'start', behavior: CG.reduit() ? 'auto' : 'smooth' });
          pied.focus({ preventScroll: true });
        });
      });
      var voir = root.querySelector('[data-voir-lacunes]');
      if (voir) voir.addEventListener('click', function () {
        var cachees = CG.$$('[data-lacune-cachee]', root);
        cachees.forEach(function (li) { li.hidden = false; });
        voir.remove();
        /* au téléphone, les nouvelles cartes arrivent à droite du défilé : on y amène l'œil */
        if (cachees[0]) {
          cachees[0].scrollIntoView({ block: 'nearest', inline: 'start', behavior: CG.reduit() ? 'auto' : 'smooth' });
          cachees[0].querySelector('a').focus({ preventScroll: true });
        }
      });
    }
  };
})();
