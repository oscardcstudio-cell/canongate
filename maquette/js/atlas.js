/* Carte + temps. Le curseur d'années place chaque personne d'après data.residences ;
   quand quelqu'un change de lieu, il glisse le long d'un arc et laisse une traînée.
   La forme (plein, tirets, pointillés, creux) dit si le séjour est un fait, une déduction,
   une source non vérifiée ou une légende. La caméra suit la famille tant qu'on ne la déplace pas. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var MIN = 1580, MAX = 2026;
  var S = null;   /* état de la vue, remis à zéro à chaque ouverture */

  function pire(a, b) {
    var ordre = ['fait', 'non_verifie', 'deduction', 'legende'];
    return ordre[Math.max(ordre.indexOf(a || 'fait'), ordre.indexOf(b || 'fait'))];
  }
  function sejour(pid, y) {
    var rs = CG.residences(pid);
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], dernier = i === rs.length - 1;
      if (r.de <= y && (y < r.a || (dernier && y <= r.a))) return r;
    }
    return null;
  }
  function anneesEvenements() {
    var ys = [];
    D.events.forEach(function (e) { if (e.annee >= MIN && e.annee <= MAX && ys.indexOf(e.annee) < 0) ys.push(e.annee); });
    return ys.sort(function (a, b) { return a - b; });
  }
  function pct(y) { return ((y - MIN) / (MAX - MIN) * 100).toFixed(3) + '%'; }
  function finArchive() { return Math.max.apply(null, D.residences.map(function (r) { return r.a; })); }

  function gabarit(y) {
    var siecles = [1600, 1700, 1800, 1900, 2000];
    return '<div class="cg-plein cg-atlas"><h1 class="ui-sr">La carte : où vivait la famille, année par année</h1>' +
      '<div class="cg-atlas-zone">' +
      '<div class="cg-atlas-carte" aria-label="Carte des lieux de la famille"></div>' +
      '<section class="cg-atlas-faits" aria-live="polite" aria-label="Faits de l’année"></section>' +
      '<div class="cg-atlas-outils">' +
      '<button type="button" class="ui-btn ui-btn--2 cg-papier-btn" data-suivre aria-pressed="true"><span class="cg-long">Suivre la famille</span><span class="cg-court">Suivre</span></button>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-papier-btn" data-legende aria-expanded="false" aria-controls="atlas-legende"><span class="cg-long">Lire la carte</span><span class="cg-court">Légende</span></button>' +
      '<div class="cg-atlas-legende" id="atlas-legende" hidden>' +
      '<p class="cg-petit">Un point, un lieu. Sous chaque lieu, les personnes qui y vivent l’année choisie. Les traits relient les lieux successifs d’une même personne.</p>' +
      CG.legende() + '</div>' +
      '</div>' +
      '<div class="cg-atlas-silence ui-vide" hidden></div>' +
      '</div>' +
      '<div class="cg-temps">' +
      '<div class="cg-temps-ligne">' +
      '<button type="button" class="ui-btn cg-jouer" aria-label="Lancer le temps" data-jouer>' +
      '<svg class="cg-ico cg-ico-plein" viewBox="0 0 20 20" aria-hidden="true"><path class="cg-i-play" d="M6 4l10 6-10 6z"/><path class="cg-i-pause" d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/></svg>' +
      '<span class="cg-jouer-txt">Lecture</span></button>' +
      '<output class="cg-annee" aria-live="off">' + y + '</output>' +
      '<div class="cg-sauts">' +
      '<button type="button" class="ui-btn ui-btn--2" data-saut="-1" aria-label="Fait précédent"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg><span class="cg-saut-txt">Fait précédent</span></button>' +
      '<button type="button" class="ui-btn ui-btn--2" data-saut="1" aria-label="Fait suivant"><span class="cg-saut-txt">Fait suivant</span><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></button>' +
      '</div></div>' +
      '<div class="cg-piste">' +
      '<div class="cg-piste-faits" aria-hidden="true"></div>' +
      '<div class="cg-piste-silence" aria-hidden="true" style="left:' + pct(finArchive()) + '"></div>' +
      '<label class="ui-sr" for="cg-curseur">Année</label>' +
      '<input id="cg-curseur" class="ui-range cg-curseur" type="range" min="' + MIN + '" max="' + MAX + '" step="1" value="' + y + '">' +
      '<div class="cg-piste-monde" aria-hidden="true"></div>' +
      '<div class="cg-piste-echelle" aria-hidden="true">' + siecles.map(function (s) { return '<span style="left:' + pct(s) + '">' + s + '</span>'; }).join('') + '</div>' +
      '</div>' +
      '<p class="cg-monde"></p>' + CG.credits() +
      '</div></div>';
  }

  function dessinerReperes(root) {
    root.querySelector('.cg-piste-faits').innerHTML = D.events.filter(function (e) { return e.annee >= MIN; }).map(function (e) {
      return '<span class="cg-repere" data-statut="' + (e.statut || 'fait') + '" style="left:' + pct(e.annee) + '"></span>';
    }).join('');
    root.querySelector('.cg-piste-monde').innerHTML = D.monde.map(function (m) {
      return '<span class="cg-repere-monde" style="left:' + pct(m.annee) + '"></span>';
    }).join('');
  }

  function faitsHTML(y) {
    var passes = CG.evenements(function (e) { return e.annee <= y && e.annee >= MIN; });
    var derniers = passes.slice(-2).reverse();
    if (!derniers.length) {
      var l0 = CG.lieu('ecosse');
      return '<p class="ui-label">En ' + y + '</p><p class="cg-petit">Aucun fait daté avant 1618. Seule la légende parle de l’' + CG.lienLieu(l0) + '.</p>';
    }
    return '<p class="ui-label">Derniers faits connus</p><ol class="cg-faits">' + derniers.map(function (e) {
      var recent = y - e.annee <= 3;
      var qui = e.personnes.map(function (id) { var p = CG.personne(id); return '<a href="#/personne/' + id + '">' + CG.esc(p.prenom) + '</a>'; }).join(', ');
      return '<li class="cg-fait' + (recent ? ' est-recent' : '') + '"><span class="cg-fait-annee">' + e.annee + '</span>' +
        '<span class="cg-fait-corps"><span class="cg-fait-titre">' + CG.esc(e.titre) + '</span>' +
        '<span class="cg-fait-meta">' + (qui ? qui + ' · ' : '') + CG.lienLieu(CG.lieu(e.lieu)) + ' ' + CG.marque(e.statut, e.source) + '</span></span></li>';
    }).join('') + '</ol>';
  }

  function mondeTexte(y) {
    var m = D.monde.filter(function (x) { return x.annee <= y; }).pop();
    if (!m || y - m.annee > 40) return '<span class="ui-label">Dans le monde</span> <span class="cg-monde-vide">rien de noté</span>';
    return '<span class="ui-label">Dans le monde</span> <span>' + m.annee + ', ' + CG.esc(m.titre) + '</span>';
  }

  /* ---------- carte ---------- */
  function preparerLieux() {
    D.places.forEach(function (l) {
      var el = CG.marqueurLieu(l);
      var m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(CG.coord(l)).addTo(S.map);
      S.lieux[l.id] = { m: m, el: el, l: l };
    });
  }

  function grappes(occupes) {
    var seuil = CG.jetonNum('--cg-grappe');
    var gs = [];
    D.places.forEach(function (l) {
      if (!occupes[l.id]) return;
      var p = S.map.project(CG.coord(l));
      var g = gs.find(function (x) { return Math.hypot(x.p.x - p.x, x.p.y - p.y) < seuil; });
      if (g) g.lieux.push(l.id); else gs.push({ p: p, ancre: l.id, lieux: [l.id] });
    });
    return gs;
  }

  function maj(y, opts) {
    opts = opts || {};
    if (!S) return;
    var precedent = S.annee;
    S.annee = y;
    S.racine.querySelector('.cg-annee').textContent = y;
    var cur = S.racine.querySelector('.cg-curseur');
    if (+cur.value !== y) cur.value = y;
    cur.style.setProperty('--p', pct(y));
    S.racine.querySelector('.cg-monde').innerHTML = mondeTexte(y);
    var faits = S.racine.querySelector('.cg-atlas-faits');
    var cle = CG.evenements(function (e) { return e.annee <= y && e.annee >= MIN; }).slice(-2).map(function (e) { return e.id; }).join() + (y - (CG.evenements(function (e) { return e.annee <= y; }).slice(-1)[0] || { annee: 0 }).annee <= 3);
    if (cle !== S.cleFaits || opts.force) { faits.innerHTML = faitsHTML(y); S.cleFaits = cle; }

    /* un événement franchi fait vibrer son lieu */
    if (precedent != null && !opts.silence) {
      D.events.forEach(function (e) {
        var franchi = precedent < y ? (e.annee > precedent && e.annee <= y) : (e.annee === y && precedent !== y);
        if (franchi && S.lieux[e.lieu]) {
          var el = S.lieux[e.lieu].el;
          el.classList.remove('est-evenement'); void el.offsetWidth; el.classList.add('est-evenement');
        }
      });
    }

    /* qui est où */
    var occupes = {}, presents = [];
    D.persons.forEach(function (p) {
      var r = sejour(p.id, y);
      if (r) { presents.push({ p: p, r: r }); (occupes[r.lieu] = occupes[r.lieu] || []).push({ p: p, r: r }); }
    });
    S.presents = presents;
    placer(occupes);
    traces(y, presents);

    /* silence de l'archive */
    var silence = S.racine.querySelector('.cg-atlas-silence');
    var fin = finArchive();
    if (!presents.length && y > fin) {
      silence.innerHTML = '<span class="ui-vide-titre">Après ' + fin + ', les sources se taisent</span>' +
        '<p>Personne n’est encore placé entre ' + fin + ' et aujourd’hui. C’est le plus grand trou de l’histoire.</p>' +
        '<a class="ui-btn" href="' + CG.lienDepotSujet('Les générations après ' + fin) + '">Je sais quelque chose</a>';
      silence.hidden = false;
    } else silence.hidden = true;

    if (S.suivre) cadrer(Object.keys(occupes));
  }

  function placer(occupes) {
    var gs = grappes(occupes);
    var pas = CG.jetonNum('--cg-pin-pas'), px = CG.jetonNum('--cg-pin-x');
    var vus = {};
    Object.keys(S.lieux).forEach(function (id) {
      var o = S.lieux[id];
      var g = gs.find(function (x) { return x.lieux.indexOf(id) >= 0; });
      o.el.classList.toggle('est-occupe', !!g);
      o.el.classList.toggle('est-replie', !!g && g.ancre !== id);
      o.el.querySelector('.cg-m-lieu-nom').textContent = g && g.ancre === id ? g.lieux.map(function (x) { return CG.nomCourt(CG.lieu(x)); }).join(' · ') : CG.nomCourt(o.l);
    });
    gs.forEach(function (g) {
      var ancre = CG.coord(CG.lieu(g.ancre));
      var i = 0;
      g.lieux.forEach(function (lid) {
        occupes[lid].forEach(function (o) {
          vus[o.p.id] = 1;
          var off = [px, pas * 0.6 + i * pas];
          viser(o.p, o.r, ancre, off, g.lieux.length > 1 ? CG.nomCourt(CG.lieu(lid)) : '');
          i++;
        });
      });
    });
    Object.keys(S.pers).forEach(function (pid) {
      if (vus[pid]) return;
      var o = S.pers[pid];
      delete S.pers[pid];
      delete S.anims[pid];
      o.el.classList.add('est-sortant');
      setTimeout(function () { o.m.remove(); }, CG.reduit() ? 0 : CG.jetonMs('--d-fade'));
    });
  }

  function viser(p, r, lngLat, off, sousLieu) {
    var o = S.pers[p.id];
    var statut = r.statut || 'fait';
    if (!o) {
      var el = document.createElement('a');
      el.href = '#/personne/' + p.id;
      el.className = 'cg-m-pers';
      el.innerHTML = '<span class="cg-m-pers-in">' + CG.voyant(statut) + '<span class="cg-m-pers-nom">' + CG.esc(p.prenom) + '</span><span class="cg-m-pers-lieu"></span></span>';
      var m = new maplibregl.Marker({ element: el, anchor: 'top-left', offset: off }).setLngLat(lngLat).addTo(S.map);
      o = S.pers[p.id] = { m: m, el: el, pos: lngLat.slice(), off: off.slice(), lieu: r.lieu };
    } else if (o.lieu !== r.lieu || o.off[1] !== off[1] || o.pos[0] !== lngLat[0] || o.pos[1] !== lngLat[1]) {
      var arc = o.lieu !== r.lieu;
      var dur = CG.reduit() ? 0 : (arc ? CG.jetonMs('--cg-d-glisse') : CG.jetonMs('--d-flip'));
      S.anims[p.id] = { de: o.pos.slice(), vers: lngLat.slice(), offDe: o.off.slice(), offVers: off.slice(), t0: performance.now(), dur: dur, arc: arc };
      o.lieu = r.lieu;
      boucle();
    }
    o.el.querySelector('.cg-voyant').setAttribute('data-statut', statut);
    o.el.setAttribute('data-statut', statut);
    o.el.querySelector('.cg-m-pers-lieu').textContent = sousLieu ? sousLieu : '';
    o.el.setAttribute('aria-label', CG.nom(p) + (statut !== 'fait' ? ', ' + CG.STATUTS[statut].nom.toLowerCase() : '') + ', ' + CG.lieu(r.lieu).nom);
  }

  function doux(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function boucle() {
    if (S.raf) return;
    var pas = function (now) {
      if (!S) return;
      var reste = false;
      Object.keys(S.anims).forEach(function (pid) {
        var a = S.anims[pid], o = S.pers[pid];
        if (!o) { delete S.anims[pid]; return; }
        var t = a.dur ? Math.min(1, (now - a.t0) / a.dur) : 1, e = doux(t);
        var pos = a.arc ? CG.pointArc(a.de, a.vers, e) : [a.de[0] + (a.vers[0] - a.de[0]) * e, a.de[1] + (a.vers[1] - a.de[1]) * e];
        var off = [a.offDe[0] + (a.offVers[0] - a.offDe[0]) * e, a.offDe[1] + (a.offVers[1] - a.offDe[1]) * e];
        o.m.setLngLat(pos); o.m.setOffset(off);
        o.pos = pos; o.off = off;
        if (t < 1) reste = true; else { o.pos = a.vers.slice(); o.off = a.offVers.slice(); delete S.anims[pid]; }
      });
      S.raf = reste ? requestAnimationFrame(pas) : 0;
    };
    S.raf = requestAnimationFrame(pas);
  }

  function traces(y, presents) {
    var ici = {};
    presents.forEach(function (o) { ici[o.p.id] = 1; });
    var feats = [];
    D.persons.forEach(function (p) {
      var rs = CG.residences(p.id);
      for (var i = 1; i < rs.length; i++) {
        if (rs[i].lieu === rs[i - 1].lieu || y < rs[i].de) continue;
        var a = CG.lieu(rs[i - 1].lieu), b = CG.lieu(rs[i].lieu);
        feats.push({ type: 'Feature', properties: { statut: pire(rs[i].statut, rs[i - 1].statut), opacite: ici[p.id] ? 0.9 : 0.35 },
          geometry: { type: 'LineString', coordinates: CG.arc(CG.coord(a), CG.coord(b)) } });
      }
    });
    var cle = JSON.stringify(feats.map(function (f) { return f.properties; }));
    if (cle === S.cleTraces) return;
    S.cleTraces = cle;
    var src = S.map.getSource('traces');
    if (src) src.setData({ type: 'FeatureCollection', features: feats });
  }

  function marges() {
    var mob = CG.mobile();
    var faits = S.racine.querySelector('.cg-atlas-faits');
    var h = faits ? faits.offsetHeight : 0;
    return mob ? { top: h + 30, bottom: 150, left: 30, right: 170 } : { top: 80, bottom: 220, left: (faits ? faits.offsetWidth : 0) + 60, right: 240 };
  }
  function cadrer(lieux, force) {
    var cle = lieux.slice().sort().join();
    if (cle === S.cleCadre && !force) return;
    S.cleCadre = cle;
    var pts = (lieux.length ? lieux : D.places.map(function (l) { return l.id; })).map(function (id) { return CG.coord(CG.lieu(id)); });
    var b = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach(function (p) { b.extend(p); });
    S.cameraAuto = true;
    var pays = lieux.some(function (id) { return CG.lieu(id).type === 'pays'; });
    S.map.fitBounds(b, { padding: marges(), maxZoom: pays ? 5 : 9, duration: CG.reduit() ? 0 : 1400, essential: true });
  }

  /* ---------- lecture ---------- */
  function jouer(on) {
    S.joue = on;
    var b = S.racine.querySelector('[data-jouer]');
    b.classList.toggle('est-en-lecture', on);
    b.setAttribute('aria-label', on ? 'Arrêter le temps' : 'Lancer le temps');
    b.querySelector('.cg-jouer-txt').textContent = on ? 'Pause' : 'Lecture';
    if (!on) { cancelAnimationFrame(S.tick); history.replaceState(null, '', '#/carte/' + S.annee); return; }
    if (S.annee >= MAX) maj(MIN, { silence: true });
    var dernier = performance.now(), attente = 0;
    var evts = anneesEvenements();
    var tic = function (now) {
      if (!S || !S.joue) return;
      var dt = now - dernier; dernier = now;
      if (attente > 0) { attente -= dt; S.tick = requestAnimationFrame(tic); return; }
      S.cumul = (S.cumul || 0) + dt;
      var vitesse = S.annee > finArchive() ? 40 : 9;   /* années par seconde ; le silence passe vite */
      if (CG.reduit()) vitesse = vitesse * 2;
      var pasMs = 1000 / vitesse;
      if (S.cumul >= pasMs) {
        S.cumul = 0;
        var y = S.annee + 1;
        if (y > MAX) { jouer(false); return; }
        maj(y);
        if (evts.indexOf(y) >= 0) attente = 1500;
      }
      S.tick = requestAnimationFrame(tic);
    };
    S.tick = requestAnimationFrame(tic);
  }

  CG.views.carte = {
    titre: 'La carte',
    plein: true,
    render: function (root, args) {
      var y0 = parseInt(args[0], 10);
      if (!(y0 >= MIN && y0 <= MAX)) y0 = 1772;   /* ouverture sur le départ vers le nord, pas sur une carte vide */
      root.innerHTML = gabarit(y0);
      S = { racine: root, lieux: {}, pers: {}, anims: {}, annee: null, suivre: true, joue: false, raf: 0, tick: 0 };
      var etat = S;
      dessinerReperes(root);
      root.querySelector('.cg-curseur').style.setProperty('--p', pct(y0));
      root.querySelector('.cg-monde').innerHTML = mondeTexte(y0);
      root.querySelector('.cg-atlas-faits').innerHTML = faitsHTML(y0);

      var cur = root.querySelector('.cg-curseur');
      cur.addEventListener('input', function () { if (S.joue) jouer(false); maj(+cur.value); });
      cur.addEventListener('change', function () { history.replaceState(null, '', '#/carte/' + cur.value); });
      root.querySelector('[data-jouer]').addEventListener('click', function () { jouer(!S.joue); });
      CG.$$('[data-saut]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          if (S.joue) jouer(false);
          var sens = +b.getAttribute('data-saut'), ys = anneesEvenements(), y = S.annee;
          var cible = sens > 0 ? ys.find(function (v) { return v > y; }) : ys.slice().reverse().find(function (v) { return v < y; });
          if (cible == null) cible = sens > 0 ? MAX : MIN;
          maj(cible);
          history.replaceState(null, '', '#/carte/' + cible);
        });
      });
      var bS = root.querySelector('[data-suivre]');
      bS.addEventListener('click', function () {
        S.suivre = !S.suivre;
        bS.setAttribute('aria-pressed', String(S.suivre));
        if (S.suivre) cadrer(S.presents.map(function (o) { return o.r.lieu; }), true);
      });
      var bL = root.querySelector('[data-legende]'), pL = root.querySelector('#atlas-legende');
      bL.addEventListener('click', function () { pL.hidden = !pL.hidden; bL.setAttribute('aria-expanded', String(!pL.hidden)); });

      S.offDonnees = CG.on('donnees', function () { if (S && S.map) { dessinerReperes(root); S.cleTraces = null; maj(S.annee, { force: true, silence: true }); } });

      CG.creerCarte(root.querySelector('.cg-atlas-carte'), { center: [1.2, 48], zoom: 4.4, navPos: 'bottom-right', attribution: false }).then(function (map) {
        if (!map) return;
        if (S !== etat || !map.getContainer().isConnected) { CG.detruireCarte(map); return; }
        S.map = map;
        preparerLieux();
        maj(y0, { silence: true });
        map.on('movestart', function (e) {
          if (e.originalEvent && S.suivre) { S.suivre = false; bS.setAttribute('aria-pressed', 'false'); }
        });
        map.on('moveend', function () { if (S && S.presents) { var o = {}; S.presents.forEach(function (x) { (o[x.r.lieu] = o[x.r.lieu] || []).push(x); }); placer(o); } });
      }).catch(function () {
        root.querySelector('.cg-atlas-carte').innerHTML = '<div class="ui-vide cg-carte-panne"><span class="ui-vide-titre">La carte ne charge pas</span><p>Le fond de carte vient d’internet. Vérifiez la connexion, puis rechargez la page.</p></div>';
      });
    },
    destroy: function () {
      if (!S) return;
      cancelAnimationFrame(S.tick); cancelAnimationFrame(S.raf);
      if (S.offDonnees) S.offDonnees();
      CG.detruireCarte(S.map);
      S = null;
    }
  };
})();
