/* Récits : la liste, puis la lecture défilante. Chaque paragraphe pilote la carte
   (vol de caméra, année, lieux et personnes concernés). scrollama déclenche les étapes. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var S = null;

  /* Ce qui se passe au même moment, pour situer le moment de la famille (#contexte-historique). */
  function contexte(c) {
    if (!c || !c.texte) return '';
    var lien = /^https:\/\//.test(c.url || '') ? ' <a class="cg-etape-contexte-src" href="' + CG.esc(c.url) + '" target="_blank" rel="noopener">source</a>' : '';
    return '<p class="cg-etape-contexte"><span class="ui-label">Au même moment</span>' + CG.esc(c.texte) + lien + '</p>';
  }

  function num(r, i) { return ('0' + (r.numero || i + 1)).slice(-2); }

  CG.views.recits = {
    titre: 'Récits',
    render: function (root) {
      var rs = CG.recits();
      root.innerHTML = '<div class="ui-page cg-recits">' +
        '<header class="cg-fiche-tete"><p class="ui-label">' + rs.length + ' moments choisis</p>' +
        '<h1 class="cg-display cg-display--fiche">Récits</h1>' +
        '<p class="cg-lecture cg-intro">On ne raconte ici que les moments où quelque chose a basculé : un achat, un départ, une vente. Le reste vit dans les fiches.</p></header>' +
        '<ol class="cg-recits-liste">' + rs.map(function (r, i) {
          return '<li style="--i:' + i + '"><a class="cg-recit-ligne" href="#/recit/' + CG.esc(r.id) + '">' +
            '<span class="cg-recit-num">' + num(r, i) + '</span>' +
            '<span class="cg-recit-corps-l"><span class="ui-label">' + CG.esc(r.periode) + '</span>' +
            '<span class="cg-recit-titre">' + CG.esc(r.titre) + '</span>' +
            '<span class="cg-recit-accroche">' + CG.esc(r.accroche) + '</span>' +
            (r.pourquoi ? '<span class="cg-recit-pourquoi">' + CG.esc(r.pourquoi) + '</span>' : '') + '</span>' +
            '<span class="cg-recit-etapes-n ui-meta">' + r.sections.length + ' étapes</span></a></li>';
        }).join('') + '</ol></div>';
    }
  };

  function compter(el, de, vers) {
    if (CG.reduit() || de == null || de === vers) { el.textContent = vers; return; }
    var t0 = performance.now(), dur = 700;
    cancelAnimationFrame(S && S.compte);
    var pas = function (now) {
      if (!S) return;
      var t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(de + (vers - de) * e);
      if (t < 1) S.compte = requestAnimationFrame(pas);
    };
    S.compte = requestAnimationFrame(pas);
  }

  function activer(i) {
    if (!S || !S.map) return;
    var sec = S.recit.sections[i];
    if (!sec) return;
    CG.$$('.cg-etape', S.racine).forEach(function (el, k) { el.classList.toggle('est-active', k === i); });
    var an = S.racine.querySelector('.cg-recit-annee');
    compter(an, S.annee, sec.annee);
    S.annee = sec.annee;
    var c = sec.camera || {};
    var zoom = (c.zoom || 9) - (CG.mobile() ? 1 : 0);
    var opts = { center: [c.lng, c.lat], zoom: zoom, duration: CG.reduit() ? 0 : 2200, essential: true, curve: 1.3 };
    /* quand le récit change de lieu, la carte montre le trajet : les deux lieux dans le cadre, avec la trace de l'un à l'autre */
    var avant = i > 0 ? CG.lieu(((S.recit.sections[i - 1].lieux || [])[0])) : null;
    var ici = CG.lieu((sec.lieux || [])[0]);
    var trajet = avant && ici && avant.id !== ici.id;
    var src = S.map.getSource('traces');
    if (src) src.setData({ type: 'FeatureCollection', features: trajet ? [{ type: 'Feature', properties: { statut: 'fait', opacite: 1 }, geometry: { type: 'LineString', coordinates: CG.arc(CG.coord(avant), CG.coord(ici)) } }] : [] });
    if (trajet) {
      var cont = S.map.getContainer(), marge = Math.round(Math.min(cont.clientWidth, cont.clientHeight) * 0.22);
      var bornes = new maplibregl.LngLatBounds(CG.coord(avant), CG.coord(avant)).extend(CG.coord(ici));
      var cadre = { padding: marge, maxZoom: zoom, duration: CG.reduit() ? 0 : 2200, essential: true };
      S.map.fitBounds(bornes, cadre);
    } else if (CG.reduit()) S.map.jumpTo(opts); else S.map.flyTo(opts);
    Object.keys(S.lieux).forEach(function (id) {
      S.lieux[id].el.classList.toggle('est-occupe', (sec.lieux || []).indexOf(id) >= 0);
    });
    /* les personnes de l'étape, rangées sous leur lieu */
    S.pers.forEach(function (m) { m.remove(); });
    S.pers = [];
    var pile = {};
    var pas = CG.jetonNum('--cg-pin-pas'), px = CG.jetonNum('--cg-pin-x');
    (sec.personnes || []).forEach(function (pid) {
      var p = CG.personne(pid);
      if (!p) return;
      var r = D.residences.find(function (x) { return x.personne === pid && x.de <= sec.annee && sec.annee <= x.a; });
      var lid = r ? r.lieu : (sec.lieux || [])[0];
      var l = CG.lieu(lid);
      if (!l) return;
      pile[lid] = (pile[lid] || 0) + 1;
      var el = document.createElement('a');
      el.href = '#/personne/' + pid;
      el.className = 'cg-m-pers';
      var st = r ? (r.statut || 'fait') : 'fait';
      el.innerHTML = '<span class="cg-m-pers-in">' + CG.voyant(st) + '<span class="cg-m-pers-nom">' + CG.esc(CG.prenom(p)) + '</span></span>';
      S.pers.push(new maplibregl.Marker({ element: el, anchor: 'top-left', offset: [px, pas * 0.6 + (pile[lid] - 1) * pas] }).setLngLat(CG.coord(l)).addTo(S.map));
    });
  }

  CG.views.recit = {
    titre: 'Récit',
    plein: false,
    render: function (root, args) {
      var rs = CG.recits();
      var idx = rs.findIndex(function (r) { return r.id === args[0]; });
      var r = rs[idx];
      if (!r) { root.innerHTML = '<div class="ui-page"><div class="ui-vide"><span class="ui-vide-titre">Récit introuvable</span><a class="ui-btn ui-btn--2" href="#/recits">Tous les récits</a></div></div>'; return; }
      var suivant = rs[idx + 1];
      root.innerHTML = '<article class="cg-recit"><div class="cg-recit-scene">' +
        '<div class="cg-recit-carte-zone"><div class="cg-recit-carte"></div><output class="cg-recit-annee" aria-live="polite">' + r.sections[0].annee + '</output></div>' +
        '<div class="cg-recit-etapes">' +
        '<header class="cg-recit-tete">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/recits">← Tous les récits</a></nav>' +
        '<p class="ui-label">Récit ' + num(r, idx) + ' · ' + CG.esc(r.periode) + '</p>' +
        '<h1 class="cg-display cg-display--fiche">' + CG.esc(r.titre) + '</h1>' +
        '<p class="cg-lecture cg-intro">' + CG.esc(r.accroche) + '</p>' +
        (r.pourquoi ? '<p class="cg-recit-pourquoi">' + CG.esc(r.pourquoi) + '</p>' : '') +
        '<p class="ui-meta cg-recit-aide">Faites défiler : la carte suit le texte.</p>' +
        '</header>' + r.sections.map(function (s, i) {
          var qui = (s.personnes || []).map(function (id) { return CG.lienPersonne(CG.personne(id)); }).filter(Boolean).join(', ');
          var ou = (s.lieux || []).map(function (id) { return CG.lienLieu(CG.lieu(id)); }).filter(Boolean).join(', ');
          return '<section class="cg-etape" data-i="' + i + '">' +
            '<p class="ui-label">' + s.annee + '</p>' +
            '<p class="cg-lecture">' + CG.esc(s.texte) + '</p>' +
            contexte(s.contexte) +
            '<p class="cg-etape-meta">' + [qui, ou].filter(Boolean).join(' · ') + '</p>' +
            (s.source ? '<p class="cg-etape-source ui-meta">Source : ' + CG.lienSource(s.source) + '</p>' : '') +
            '</section>';
        }).join('') +
        '<footer class="cg-recit-fin">' +
        (suivant ? '<p class="ui-label">Récit suivant</p><a class="cg-recit-suivant" href="#/recit/' + suivant.id + '">' + CG.esc(suivant.titre) + ' →</a>' : '<p class="ui-label">Dernier récit</p>') +
        '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/recits">Tous les récits</a><a class="ui-btn ui-btn--2" href="#/carte/' + r.sections[0].annee + '">Ouvrir la carte en ' + r.sections[0].annee + '</a></div>' +
        '</footer></div></div></article>';

      S = { racine: root, recit: r, lieux: {}, pers: [], annee: null, compte: 0 };
      var etat = S;
      var c0 = r.sections[0].camera || {};
      CG.creerCarte(root.querySelector('.cg-recit-carte'), { center: [c0.lng, c0.lat], zoom: (c0.zoom || 9) - (CG.mobile() ? 1 : 0) }).then(function (map) {
        if (!map) return;
        if (S !== etat || !map.getContainer().isConnected) { CG.detruireCarte(map); return; }
        S.map = map;
        map.scrollZoom.disable();
        var ids = [];
        r.sections.forEach(function (s) { (s.lieux || []).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); });
        ids.forEach(function (id) {
          var l = CG.lieu(id);
          if (!l) return;
          var el = CG.marqueurLieu(l);
          S.lieux[id] = { el: el, m: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(CG.coord(l)).addTo(map) };
        });
        S.scroller = scrollama();
        S.scroller.setup({ step: CG.$$('.cg-etape', root), offset: CG.mobile() ? 0.8 : 0.55 })
          .onStepEnter(function (res) { activer(res.index); });
        activer(0);
      });
    },
    destroy: function () {
      if (!S) return;
      if (S.scroller) S.scroller.destroy();
      cancelAnimationFrame(S.compte);
      CG.detruireCarte(S.map);
      S = null;
    }
  };
})();
