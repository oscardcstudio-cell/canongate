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

  /* Une étape qui ne change rien à la carte : mêmes lieux, mêmes personnes, aucun repère,
     et la caméra reste au même endroit (moins de --cg-recit-pas-px de déplacement, moins de 3 crans de zoom). */
  function pixels(c, z) {
    var s = 256 * Math.pow(2, z), r = c.lat * Math.PI / 180;
    return [(c.lng + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s];
  }
  function memeListe(a, b) { return (a || []).slice().sort().join('|') === (b || []).slice().sort().join('|'); }
  function sansApport(r, i) {
    var s = r.sections[i], p = r.sections[i - 1];
    if (!p || (s.reperes || []).length || (s.trajet || []).length || !memeListe(s.lieux, p.lieux) || !memeListe(s.personnes, p.personnes)) return false;
    var a = p.camera, b = s.camera;
    if (!a || !b || !isFinite(a.lat) || !isFinite(b.lat)) return true;
    var A = pixels(a, (b.zoom || 9) - 1), B = pixels(b, (b.zoom || 9) - 1);
    return Math.hypot(A[0] - B[0], A[1] - B[1]) < CG.jetonNum('--cg-recit-pas-px') && Math.abs((a.zoom || 9) - (b.zoom || 9)) < 3;
  }

  /* Au téléphone, la carte qui n'apporte rien laisse sa place au texte : elle se replie en bandeau (l'année, un bouton
     pour la rouvrir). Le texte ne saute pas : on garde l'étape à l'endroit où on la lisait. */
  function replier(i) {
    var zone = S.racine.querySelector('.cg-recit-carte-zone');
    var veut = sansApport(S.recit, i) && S.ouverte !== i;
    if (zone.classList.contains('est-replie') === veut) return;
    var etape = S.racine.querySelector('.cg-etape[data-i="' + i + '"]');
    var y0 = etape.getBoundingClientRect().top;
    zone.classList.toggle('est-replie', veut);
    var d = etape.getBoundingClientRect().top - y0;
    if (d) window.scrollBy(0, d);
  }

  function activer(i) {
    if (!S || !S.map) return;
    var sec = S.recit.sections[i];
    if (!sec) return;
    S.i = i;
    replier(i);
    CG.$$('.cg-etape', S.racine).forEach(function (el, k) { el.classList.toggle('est-active', k === i); });
    var an = S.racine.querySelector('.cg-recit-annee');
    compter(an, S.annee, sec.annee);
    S.annee = sec.annee;
    var c = sec.camera || {};
    var zoom = (c.zoom || 9) - (CG.mobile() ? 1 : 0);
    var opts = { center: [c.lng, c.lat], zoom: zoom, duration: CG.reduit() ? 0 : 2200, essential: true, curve: 1.3 };
    /* quand le récit change de lieu, la carte montre le trajet : les deux lieux dans le cadre, avec la trace de l'un à l'autre.
       L'étape peut nommer son trajet (de l'Écosse à Carcassonne) ; sinon il part du premier lieu de l'étape d'avant. */
    var t = sec.trajet && sec.trajet.length === 2 ? sec.trajet : null;
    var avant = t ? CG.lieu(t[0]) : i > 0 ? CG.lieu(((S.recit.sections[i - 1].lieux || [])[0])) : null;
    var ici = CG.lieu(t ? t[1] : (sec.lieux || [])[0]);
    var trajet = avant && ici && avant.id !== ici.id;
    var src = S.map.getSource('traces');
    if (src) src.setData({ type: 'FeatureCollection', features: trajet ? [{ type: 'Feature', properties: { statut: 'fait', opacite: 1 }, geometry: { type: 'LineString', coordinates: CG.arc(CG.coord(avant), CG.coord(ici)) } }] : [] });
    /* les repères : ce que le texte nomme hors des lieux de la famille (la Norvège en 1300), cadrés avec eux */
    var reperes = (sec.reperes || []).filter(function (p) { return p && isFinite(p.lat) && isFinite(p.lng); });
    S.reperes.forEach(function (m) { m.remove(); });
    S.reperes = reperes.map(function (p) {
      var el = document.createElement('span');
      el.className = 'cg-m-repere';
      el.textContent = p.nom;
      return new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(S.map);
    });
    /* tous les lieux que l'étape nomme restent dans le cadre */
    var siens = (sec.lieux || []).map(CG.lieu).filter(Boolean).map(CG.coord);
    if (trajet || reperes.length || siens.length > 1) {
      var pts = (trajet ? [CG.coord(avant), CG.coord(ici)] : []).concat(siens);
      if (!pts.length) pts.push([c.lng, c.lat]);
      reperes.forEach(function (p) { pts.push([p.lng, p.lat]); });
      var cont = S.map.getContainer(), marge = Math.round(Math.min(cont.clientWidth, cont.clientHeight) * 0.22);
      var bornes = new maplibregl.LngLatBounds(pts[0], pts[0]);
      pts.forEach(function (p) { bornes.extend(p); });
      /* les noms des lieux s'écrivent à droite de leur point : la marge de droite leur fait place */
      var etiquette = Math.min(CG.jetonNum('--cg-cadre-etiquette'), cont.clientWidth * 0.2);
      var cadre = { padding: { top: marge, bottom: marge, left: marge, right: marge + etiquette }, maxZoom: zoom, duration: CG.reduit() ? 0 : 2200, essential: true };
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

  /* ---------- « Modifier » : un bouton qui flotte pendant le défilement ----------
     Il vise le paragraphe qui passe au milieu de ce qu'on lit (sous la carte au téléphone), se range à sa hauteur,
     et s'efface quand on cesse de défiler. Un appui ouvre « Demander » avec le paragraphe cité : on écrit la correction. */
  var ICO_MODIFIER = '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5l3 3-8 8H4.5v-3z"/></svg>';
  function extrait(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '').replace(/[\s.,;:]+$/, '') + '…' : t; }
  function modifier(r, i) {
    var s = r.sections[i];
    if (!s || !CG.chat || !CG.chat.preparer) return;
    CG.chat.preparer('Récit « ' + r.titre + ' », paragraphe de ' + s.annee + ' (« ' + extrait(s.texte, 90) + ' ») : ');
  }
  function brancherModifier(root, r) {
    var btn = root.querySelector('[data-modifier]');
    var anneeEl = btn.querySelector('.cg-modifier-annee');
    var etapes = CG.$$('.cg-etape', root), colonne = root.querySelector('.cg-recit-etapes'), zone = root.querySelector('.cg-recit-carte-zone');
    var vise = null, minuteur = 0;
    function ligne() {
      /* au téléphone la carte couvre le haut : le milieu de ce qu'on lit est entre la carte et le bas de l'écran */
      var haut = CG.mobile() ? Math.max(0, zone.getBoundingClientRect().bottom) : 0;
      return haut + (window.innerHeight - haut) / 2;
    }
    function viser() {
      var y = ligne(), choisi = null;
      etapes.forEach(function (el) { var b = el.getBoundingClientRect(); if (b.top <= y && b.bottom >= y) choisi = el; });
      if (vise && vise !== choisi) vise.classList.remove('est-visee');
      vise = choisi;
      if (!vise) { btn.hidden = true; return; }
      vise.classList.add('est-visee');
      anneeEl.textContent = r.sections[+vise.getAttribute('data-i')].annee;
      btn.hidden = false;
      /* au bureau, il se pose sur le bord de la carte, à côté du texte et non dessus ; au téléphone, à droite du texte */
      var c = colonne.getBoundingClientRect();
      btn.style.left = Math.round(CG.mobile() ? c.right - btn.offsetWidth - CG.jetonNum('--s4') : c.right - CG.jetonNum('--s5')) + 'px';
      btn.style.top = Math.round(y - btn.offsetHeight / 2) + 'px';
    }
    function cacher() {
      /* on ne retire pas le bouton sous le doigt ou le pointeur, ni au clavier */
      if (btn.matches(':hover, :focus-visible')) { minuteur = setTimeout(cacher, CG.jetonMs('--cg-d-modifier')); return; }
      btn.hidden = true;
      if (vise) vise.classList.remove('est-visee');
    }
    function surDefilement() {
      viser();
      clearTimeout(minuteur);
      minuteur = setTimeout(cacher, CG.jetonMs('--cg-d-modifier'));
    }
    window.addEventListener('scroll', surDefilement, { passive: true });
    btn.addEventListener('click', function () { if (vise) modifier(r, +vise.getAttribute('data-i')); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-modifier-i]');
      if (b) modifier(r, +b.getAttribute('data-modifier-i'));
    });
    S.nettoyerModifier = function () { window.removeEventListener('scroll', surDefilement); clearTimeout(minuteur); };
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
        '<div class="cg-recit-carte-zone"><div class="cg-recit-carte"></div><output class="cg-recit-annee" aria-live="polite">' + r.sections[0].annee + '</output>' +
        '<button type="button" class="ui-btn ui-btn--2 cg-recit-carte-btn" data-carte-ouvrir>Voir la carte</button></div>' +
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
            /* au clavier, chaque paragraphe a son bouton (il n'apparaît qu'au focus) ; au défilement, c'est le bouton flottant */
            '<button type="button" class="ui-btn ui-btn--2 cg-etape-modifier" data-modifier-i="' + i + '">' + ICO_MODIFIER + '<span>Modifier ce paragraphe</span></button>' +
            '</section>';
        }).join('') +
        '<footer class="cg-recit-fin">' +
        (suivant ? '<p class="ui-label">Récit suivant</p><a class="cg-recit-suivant" href="#/recit/' + suivant.id + '">' + CG.esc(suivant.titre) + ' →</a>' : '<p class="ui-label">Dernier récit</p>') +
        '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/recits">Tous les récits</a><a class="ui-btn ui-btn--2" href="#/carte/' + r.sections[0].annee + '">Ouvrir la carte en ' + r.sections[0].annee + '</a></div>' +
        '</footer></div></div>' +
        '<button type="button" class="ui-btn cg-modifier-flottant" data-modifier hidden>' + ICO_MODIFIER + '<span>Modifier</span><span class="cg-modifier-annee"></span></button>' +
        '</article>';

      S = { racine: root, recit: r, lieux: {}, pers: [], reperes: [], annee: null, compte: 0, i: 0, ouverte: null };
      var etat = S;
      brancherModifier(root, r);
      /* repliée, la carte se rouvre d'un appui pour l'étape en cours ; l'étape suivante décide de nouveau */
      root.querySelector('[data-carte-ouvrir]').addEventListener('click', function () {
        if (S !== etat) return;
        S.ouverte = S.i;
        replier(S.i);
      });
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
      if (S.nettoyerModifier) S.nettoyerModifier();
      cancelAnimationFrame(S.compte);
      CG.detruireCarte(S.map);
      S = null;
    }
  };
})();
