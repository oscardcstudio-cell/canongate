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
      '<div class="cg-atlas-outils"><div class="cg-atlas-btns">' +
      '<button type="button" class="ui-btn ui-btn--2 cg-papier-btn" data-suivre aria-pressed="true"><span class="cg-long">Suivre la famille</span><span class="cg-court">Suivre</span></button>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-papier-btn" data-legende aria-expanded="false" aria-controls="atlas-legende"><span class="cg-long">Lire la carte</span><span class="cg-court">Légende</span></button></div>' +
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

  /* Les faits de l'année : au bureau un panneau, au téléphone une ligne qu'on touche pour déplier. */
  var CHEVRON = '<svg class="cg-ico cg-faits-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';
  function faitsHTML(y) {
    var passes = CG.evenements(function (e) { return e.annee <= y && e.annee >= MIN; });
    var derniers = passes.slice(-2).reverse();
    function resume(annee, titre, titreOuvert) {   /* replié : le dernier fait ; déplié : l'en-tête de la liste */
      return '<button type="button" class="cg-faits-resume" aria-expanded="false" aria-controls="atlas-faits-detail">' +
        '<span class="cg-fait-annee">' + annee + '</span><span class="cg-faits-titre">' + CG.esc(titre) + '</span><span class="ui-label cg-faits-entete">' + (titreOuvert || 'Derniers faits connus') + '</span>' + CHEVRON + '</button>';
    }
    if (!derniers.length) {
      var l0 = CG.lieu('ecosse');
      return resume(y, 'Aucun fait daté avant 1618', 'En ' + y) +
        '<div class="cg-faits-detail" id="atlas-faits-detail"><p class="ui-label cg-faits-detail-tete">En ' + y + '</p><p class="cg-petit">Avant 1618, la famille s’appelle Canongate et vit à ' + CG.lienLieu(l0) + '.</p></div>';
    }
    return resume(derniers[0].annee, derniers[0].titre) +
      '<div class="cg-faits-detail" id="atlas-faits-detail"><p class="ui-label cg-faits-detail-tete">Derniers faits connus</p><ol class="cg-faits">' + derniers.map(function (e) {
        var recent = y - e.annee <= 3;
        var qui = e.personnes.map(function (id) { var p = CG.personne(id); return '<a href="#/personne/' + id + '">' + CG.esc(CG.prenom(p)) + '</a>'; }).join(', ');
        return '<li class="cg-fait' + (recent ? ' est-recent' : '') + '"><span class="cg-fait-annee">' + e.annee + '</span>' +
          '<span class="cg-fait-corps"><span class="cg-fait-titre">' + CG.esc(e.titre) + '</span>' +
          '<span class="cg-fait-meta">' + (qui ? qui + ' · ' : '') + CG.lienLieu(CG.lieu(e.lieu)) + ' ' + CG.marque(e.statut, e.source) + '</span></span></li>';
      }).join('') + '</ol></div>';
  }
  function majFaits(y) {
    var faits = S.racine.querySelector('.cg-atlas-faits');
    faits.innerHTML = faitsHTML(y);
    /* au téléphone, « Dans le monde » se lit dans le bandeau déplié, pas sous la frise (style.css) */
    faits.querySelector('.cg-faits-detail').insertAdjacentHTML('beforeend', '<p class="cg-monde cg-monde--faits"></p>');
    faits.classList.toggle('est-ouvert', !!S.faitsOuvert);
    faits.querySelector('.cg-faits-resume').setAttribute('aria-expanded', String(!!S.faitsOuvert));
  }

  function mondeTexte(y) {
    var m = D.monde.filter(function (x) { return x.annee <= y; }).pop();
    if (!m || y - m.annee > 40) return '<span class="ui-label">Dans le monde</span> <span class="cg-monde-vide">rien de noté</span>';
    return '<span class="ui-label">Dans le monde</span> <span>' + m.annee + ', ' + CG.esc(m.titre) + '</span>';
  }
  function majMonde(y) {
    CG.$$('.cg-monde', S.racine).forEach(function (p) { p.innerHTML = mondeTexte(y); });
  }

  /* ---------- carte ----------
     Un lieu habité porte une seule étiquette : son nom, puis les personnes qui y vivent l'année
     choisie (« André, Reine »). Jamais deux lieux fondus en une étiquette. Chaque étiquette cherche
     sa place (à droite du point, à gauche, dessous, dessus) sans couvrir une autre étiquette, un
     point, le bandeau des faits ni les boutons ; faute de place elle se réduit à une pastille
     (le nombre de personnes), puis se tait. Le point du lieu, lui, reste toujours visible. */
  function preparerLieux() {
    D.places.filter(CG.situe).forEach(function (l) {
      var el = CG.marqueurLieu(l);
      var m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(CG.coord(l)).addTo(S.map);
      S.lieux[l.id] = { m: m, el: el, l: l };
    });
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
    var cle = CG.evenements(function (e) { return e.annee <= y && e.annee >= MIN; }).slice(-2).map(function (e) { return e.id; }).join() + (y - (CG.evenements(function (e) { return e.annee <= y; }).slice(-1)[0] || { annee: 0 }).annee <= 3);
    if (cle !== S.cleFaits || opts.force) { majFaits(y); S.cleFaits = cle; }
    majMonde(y);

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
      if (r) { presents.push({ p: p, r: r }); if (CG.situe(CG.lieu(r.lieu))) (occupes[r.lieu] = occupes[r.lieu] || []).push({ p: p, r: r }); }
    });
    S.presents = presents;
    placer(occupes, opts);
    traces(y, presents);

    /* silence des sources */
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

  function groupeHTML(lid, gens) {
    var l = CG.lieu(lid);
    var montres = gens.length > 3 ? gens.slice(0, 2) : gens;   /* au-delà de trois, deux prénoms et « +n » */
    var pers = montres.map(function (o) {
      var st = o.r.statut || 'fait';
      return '<a class="cg-m-g-pers" href="#/personne/' + CG.esc(o.p.id) + '" data-statut="' + st + '" aria-label="' +
        CG.esc(CG.nom(o.p) + (st !== 'fait' ? ', ' + CG.STATUTS[st].nom.toLowerCase() : '') + ', ' + l.nom) + '">' +
        CG.voyant(st) + '<span>' + CG.esc(CG.prenom(o.p)) + '</span></a>';
    }).join('<span class="cg-m-g-sep" aria-hidden="true">,</span>');
    if (gens.length > montres.length) pers += '<a class="cg-m-g-plus" href="#/lieu/' + CG.esc(lid) + '">+' + (gens.length - montres.length) + '</a>';
    var tous = gens.map(function (o) { return CG.prenom(o.p); }).join(', ');
    return '<a class="cg-m-g-lieu" href="#/lieu/' + CG.esc(lid) + '">' + CG.esc(CG.nomCourt(l)) + '</a>' +
      '<span class="cg-m-g-gens">' + pers + '</span>' +
      '<a class="cg-m-g-compte" href="#/lieu/' + CG.esc(lid) + '" title="' + CG.esc(CG.nomCourt(l) + ' : ' + tous) + '" aria-label="' + CG.esc(CG.nomCourt(l) + ' : ' + gens.length + (gens.length > 1 ? ' personnes' : ' personne') + ', ' + tous) + '">' +
      '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3"/><path d="M4 17c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5"/></svg>' + gens.length + '</a>';
  }

  function placer(occupes, opts) {
    opts = opts || {};
    /* les lieux : plein s'il est habité ; son nom passe dans l'étiquette du groupe */
    Object.keys(S.lieux).forEach(function (id) {
      var o = S.lieux[id];
      o.el.classList.toggle('est-occupe', !!occupes[id]);
      o.el.classList.toggle('est-replie', !!occupes[id]);
    });
    /* une étiquette par lieu habité */
    Object.keys(S.groupes).forEach(function (id) {
      if (occupes[id]) return;
      S.groupes[id].m.remove();
      delete S.groupes[id];
    });
    Object.keys(occupes).forEach(function (id) {
      var gens = occupes[id];
      var cle = gens.map(function (o) { return o.p.id + ':' + (o.r.statut || 'fait'); }).join();
      var g = S.groupes[id];
      if (!g) {
        var el = document.createElement('div');
        el.className = 'cg-m-groupe';
        var m = new maplibregl.Marker({ element: el, anchor: 'top-left' }).setLngLat(CG.coord(CG.lieu(id))).addTo(S.map);
        g = S.groupes[id] = { m: m, el: el, cle: null, n: 0 };
      }
      if (g.cle !== cle) { g.el.innerHTML = groupeHTML(id, gens); g.cle = cle; g.n = gens.length; }
    });
    /* qui change de lieu fait le trajet : un prénom glisse le long de l'arc */
    var ou = {};
    Object.keys(occupes).forEach(function (id) { occupes[id].forEach(function (o) { ou[o.p.id] = { lieu: id, statut: o.r.statut || 'fait' }; }); });
    if (S.ou && !opts.silence && !CG.reduit()) {
      Object.keys(ou).forEach(function (pid) {
        var avant = S.ou[pid];
        if (avant && avant.lieu !== ou[pid].lieu) voyager(CG.personne(pid), avant.lieu, ou[pid].lieu, ou[pid].statut);
      });
    }
    S.ou = ou;
    disposer();
  }

  function voyager(p, de, vers, statut) {
    var el = document.createElement('span');
    el.className = 'cg-m-voyageur';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = CG.voyant(statut) + '<span>' + CG.esc(CG.prenom(p)) + '</span>';
    var a = CG.coord(CG.lieu(de)), b = CG.coord(CG.lieu(vers));
    var m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(a).addTo(S.map);
    var dur = CG.jetonMs('--cg-d-glisse'), t0 = performance.now(), etat = S;
    S.voyageurs.push(m);
    var pas = function (now) {
      if (S !== etat) return;
      var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      m.setLngLat(CG.pointArc(a, b, e));
      if (t < 1) requestAnimationFrame(pas);
      else { m.remove(); S.voyageurs = S.voyageurs.filter(function (x) { return x !== m; }); }
    };
    requestAnimationFrame(pas);
  }

  /* rectangle d'un élément, dans le repère de la carte */
  function rect(el, base) {
    if (!el || el.hidden || !el.getClientRects().length) return null;
    var r = el.getBoundingClientRect();
    return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
  }
  function chevauche(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function genes() {
    var cont = S.map.getContainer(), base = cont.getBoundingClientRect();
    return [
      rect(S.racine.querySelector('.cg-atlas-faits'), base),
      rect(S.racine.querySelector('.cg-atlas-outils'), base),
      rect(S.racine.querySelector('.cg-atlas-silence'), base),
      rect(cont.querySelector('.maplibregl-ctrl-bottom-right .maplibregl-ctrl'), base)
    ].filter(Boolean);
  }

  function disposer() {
    if (!S || !S.map) return;
    var cont = S.map.getContainer(), W = cont.clientWidth, H = cont.clientHeight;
    var marge = CG.jetonNum('--cg-m-marge'), ecart = CG.jetonNum('--cg-m-ecart'), demi = CG.jetonNum('--cg-pin') / 2;
    var pris = genes();
    var ids = Object.keys(S.groupes).sort(function (a, b) { return S.groupes[b].n - S.groupes[a].n; });
    var pts = {};
    ids.forEach(function (id) {
      var p = S.map.project(CG.coord(CG.lieu(id)));
      pts[id] = p;
      pris.push({ x: p.x - demi, y: p.y - demi, w: demi * 2, h: demi * 2 });
    });
    function essayer(p, w, h) {
      var cotes = [[ecart, -h / 2], [-ecart - w, -h / 2], [-w / 2, ecart], [-w / 2, -ecart - h]];
      for (var i = 0; i < cotes.length; i++) {
        var r = { x: p.x + cotes[i][0], y: p.y + cotes[i][1], w: w, h: h };
        if (r.x < marge || r.y < marge || r.x + w > W - marge || r.y + h > H - marge) continue;
        if (pris.some(function (o) { return chevauche(r, o); })) continue;
        return { off: cotes[i], r: r };
      }
      return null;
    }
    ids.forEach(function (id) {
      var g = S.groupes[id], p = pts[id];
      g.el.classList.remove('est-compact', 'est-cache');
      var choix = essayer(p, g.el.offsetWidth, g.el.offsetHeight);
      if (!choix) {
        g.el.classList.add('est-compact');
        choix = essayer(p, g.el.offsetWidth, g.el.offsetHeight);
      }
      if (!choix) { g.el.classList.add('est-cache'); return; }
      g.m.setOffset(choix.off);
      pris.push(choix.r);
    });
  }
  function disposerBientot() {
    if (!S || S.rafDisposer) return;
    S.rafDisposer = requestAnimationFrame(function () { if (S) { S.rafDisposer = 0; disposer(); } });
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
        if (!CG.situe(a) || !CG.situe(b)) continue;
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

  /* jusqu'à la tablette debout, la carte prend la mise en page du téléphone (même seuil que style.css) */
  function compact() { return window.matchMedia('(max-width: 900px)').matches; }

  /* Marges du cadrage, mesurées sur ce qui couvre vraiment la carte : le bandeau des faits en haut,
     les boutons, et la place d'une étiquette de chaque côté. Jamais plus de 70 % de la carte. */
  function marges() {
    var cont = S.map.getContainer(), W = cont.clientWidth, H = cont.clientHeight;
    var base = cont.getBoundingClientRect(), m = CG.jetonNum('--cg-m-marge') * 2;
    var faits = rect(S.racine.querySelector('.cg-atlas-faits'), base);
    var outils = rect(S.racine.querySelector('.cg-atlas-outils'), base);
    /* une étiquette se pose à côté de son point, centrée en hauteur : il faut sa demi-hauteur au-dessus et au-dessous */
    var lab = 0, demiH = 0;
    Object.keys(S.groupes).forEach(function (id) {
      var el = S.groupes[id].el, compact = el.classList.contains('est-compact');
      el.classList.remove('est-compact');
      lab = Math.max(lab, el.offsetWidth); demiH = Math.max(demiH, el.offsetHeight / 2);
      el.classList.toggle('est-compact', compact);
    });
    lab = lab ? lab + CG.jetonNum('--cg-m-ecart') : CG.jetonNum('--cg-m-etiquette');
    var p;
    if (compact()) {
      p = { top: (faits ? faits.y + faits.h : 0) + m + demiH, bottom: (outils ? H - outils.y : 0) + m + demiH, left: lab, right: lab };
    } else {
      /* au bureau, le panneau des faits tient la gauche et les boutons la droite : on les évite de côté */
      p = { top: m + demiH, bottom: m + demiH, left: Math.max(lab, faits ? faits.x + faits.w + m : 0), right: Math.max(lab, outils ? W - outils.x + m : 0) };
    }
    /* la carte garde au moins 30 % de sa largeur et de sa hauteur pour les lieux */
    var kx = Math.min(1, (W * 0.7) / (p.left + p.right)), ky = Math.min(1, (H * 0.7) / (p.top + p.bottom));
    return { top: p.top * ky, bottom: p.bottom * ky, left: p.left * kx, right: p.right * kx };
  }
  function cadrer(lieux, force) {
    var cle = lieux.slice().sort().join();
    if (cle === S.cleCadre && !force) return;
    S.cleCadre = cle;
    var pts = (lieux.length ? lieux : D.places.filter(CG.situe).map(function (l) { return l.id; })).map(function (id) { return CG.coord(CG.lieu(id)); });
    if (!pts.length) return;
    var b = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach(function (p) { b.extend(p); });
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
      S = { racine: root, lieux: {}, groupes: {}, voyageurs: [], ou: null, annee: null, suivre: true, joue: false, tick: 0, rafDisposer: 0, faitsOuvert: false };
      var etat = S;
      dessinerReperes(root);
      root.querySelector('.cg-curseur').style.setProperty('--p', pct(y0));
      majFaits(y0);
      majMonde(y0);

      /* téléphone : le bandeau des faits se déplie au toucher, les étiquettes se replacent */
      root.querySelector('.cg-atlas-faits').addEventListener('click', function (e) {
        if (!e.target.closest('.cg-faits-resume')) return;
        S.faitsOuvert = !S.faitsOuvert;
        this.classList.toggle('est-ouvert', S.faitsOuvert);
        e.target.closest('.cg-faits-resume').setAttribute('aria-expanded', String(S.faitsOuvert));
        disposer();
      });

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
      bL.addEventListener('click', function () { pL.hidden = !pL.hidden; bL.setAttribute('aria-expanded', String(!pL.hidden)); disposer(); });

      S.offDonnees = CG.on('donnees', function () { if (S && S.map) { dessinerReperes(root); S.cleTraces = null; maj(S.annee, { force: true, silence: true }); } });

      CG.creerCarte(root.querySelector('.cg-atlas-carte'), { center: [1.2, 46.5], zoom: 4.4, navPos: 'bottom-right', attribution: { compact: true } }).then(function (map) {
        if (!map) return;
        if (S !== etat || !map.getContainer().isConnected) { CG.detruireCarte(map); return; }
        /* crédits du fond : un « i » replié dans le coin de la carte au téléphone (en clair sous la frise au bureau) */
        var attrib = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
        if (attrib) attrib.classList.toggle('maplibregl-compact-show', false);
        S.map = map;
        preparerLieux();
        maj(y0, { silence: true });
        map.on('movestart', function (e) {
          if (e.originalEvent && S.suivre) { S.suivre = false; bS.setAttribute('aria-pressed', 'false'); }
        });
        map.on('move', disposerBientot);
        map.on('resize', function () { if (S && S.suivre) cadrer(Object.keys(S.groupes), true); });
      }).catch(function () {
        root.querySelector('.cg-atlas-carte').innerHTML = '<div class="ui-vide cg-carte-panne"><span class="ui-vide-titre">La carte ne charge pas</span><p>Le fond de carte vient d’internet. Vérifiez la connexion, puis rechargez la page.</p></div>';
      });
    },
    destroy: function () {
      if (!S) return;
      cancelAnimationFrame(S.tick); cancelAnimationFrame(S.rafDisposer);
      S.voyageurs.forEach(function (m) { m.remove(); });
      if (S.offDonnees) S.offDonnees();
      CG.detruireCarte(S.map);
      S = null;
    }
  };
})();
