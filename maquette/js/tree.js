/* Arbre : mise en page maison (générations en rangs, couples côte à côte, enfants sous le couple),
   rendu SVG, zoom et déplacement par d3-zoom. Un clic recentre, deux clics ouvrent la fiche.
   Les liens incertains sont en tirets, les personnes à retrouver ont un cadre en tirets. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;

  function siecle(y) { return CG.romain(Math.ceil(y / 100)) + 'e siècle'; }

  function mise() {
    var W = CG.jetonNum('--cg-arbre-w'), H = CG.jetonNum('--cg-arbre-h');
    var GX = CG.jetonNum('--cg-arbre-gx'), GY = CG.jetonNum('--cg-arbre-gy'), GC = CG.jetonNum('--cg-arbre-couple');
    var pos = {};
    var gens = [];
    D.persons.forEach(function (p) { if (gens.indexOf(p.generation) < 0) gens.push(p.generation); });
    gens.sort(function (a, b) { return a - b; });
    gens.forEach(function (g, gi) {
      var rang = D.persons.filter(function (p) { return p.generation === g; });
      var places = {};
      var unites = [];
      rang.forEach(function (p) {
        if (places[p.id]) return;
        var membres = [p];
        places[p.id] = 1;
        (p.conjoints || []).forEach(function (cid) {
          var c = rang.find(function (o) { return o.id === cid; });
          if (c && !places[c.id] && !(c.parents || []).some(function (x) { return pos[x]; })) { membres.push(c); places[c.id] = 1; }
        });
        var par = (p.parents || []).filter(function (x) { return pos[x]; });
        var voulu = par.length ? par.reduce(function (s, x) { return s + pos[x].cx; }, 0) / par.length : 0;
        unites.push({ membres: membres, voulu: voulu, l: membres.length * W + (membres.length - 1) * GC });
      });
      unites.sort(function (a, b) { return a.voulu - b.voulu; });
      /* placement gauche à droite sans chevauchement, puis recentrage du rang */
      var x = -Infinity;
      unites.forEach(function (u) {
        u.g = Math.max(u.voulu - u.l / 2, x);
        x = u.g + u.l + GX;
      });
      var decal = unites.reduce(function (s, u) { return s + (u.voulu - (u.g + u.l / 2)); }, 0) / unites.length;
      unites.forEach(function (u) {
        u.membres.forEach(function (m, i) {
          var gx = u.g + decal + i * (W + GC);
          pos[m.id] = { x: gx, y: gi * (H + GY), cx: gx + W / 2, cy: gi * (H + GY) + H / 2, p: m, gen: g };
        });
      });
    });
    return { pos: pos, gens: gens, W: W, H: H, GY: GY, GC: GC };
  }

  function libelleGen(g) {
    var ps = D.persons.filter(function (p) { return p.generation === g; });
    if (ps.every(function (p) { return p.vivant; })) return 'aujourd’hui';
    if (ps.every(function (p) { return p.placeholder; })) return ps[0].nom;
    var ys = ps.filter(function (p) { return !p.placeholder; }).map(CG.anneeRepere).filter(Boolean);
    return ys.length ? siecle(Math.min.apply(null, ys)) : '';
  }

  function datesNoeud(p) {
    var n = p.naissance, d = p.deces;
    function u(v, s) { return s && s !== 'fait' ? '<span class="cg-u" data-statut="' + s + '">' + v + '</span>' : v; }
    if (p.placeholder) return 'à retrouver';
    if (p.vivant) return n && n.annee ? 'né en ' + u(n.annee, n.statut) : 'vivant';
    if (n && n.annee && d && d.annee) return u(n.annee, n.statut) + ' – ' + u(d.annee, d.statut);
    if (n && n.annee) return 'né en ' + u(n.annee, n.statut);
    if (d && d.annee) return 'mort en ' + u(d.annee, d.statut);
    if (p.actif) return 'cité en ' + p.actif.annee;
    return '';
  }

  var etat = null;

  CG.views.arbre = {
    titre: 'L’arbre',
    plein: true,
    render: function (root, args) {
      root.innerHTML = '<div class="cg-plein cg-arbre">' +
        '<div class="cg-barre">' +
        '<div class="cg-barre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' +
        '<p class="ui-meta">Touchez une personne pour la centrer. Deux fois pour ouvrir sa fiche.</p></div>' +
        '<div class="ui-actions cg-barre-outils">' +
        '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn" data-z="plus" aria-label="Rapprocher"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg></button>' +
        '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn" data-z="moins" aria-label="Éloigner"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg></button>' +
        '<button type="button" class="ui-btn ui-btn--2" data-z="tout">Tout voir</button>' +
        '</div></div>' +
        '<svg class="cg-arbre-svg" aria-label="Arbre de la famille, de la génération I à la génération X"><g class="cg-arbre-monde"></g></svg>' +
        '<div class="cg-arbre-legende">' + CG.legende() + '</div>' +
        '<section class="cg-arbre-fiche" aria-live="polite" hidden></section>' +
        '</div>';

      var L = mise();
      var svgEl = root.querySelector('.cg-arbre-svg');
      var svg = d3.select(svgEl);
      var monde = svg.select('.cg-arbre-monde');
      var pos = L.pos, W = L.W, H = L.H;

      /* liens couple : le signe « = » des tableaux généalogiques */
      var couples = monde.append('g').attr('class', 'cg-couples');
      var vus = {};
      D.persons.forEach(function (p) {
        (p.conjoints || []).forEach(function (cid) {
          var k = [p.id, cid].sort().join('|');
          if (vus[k] || !pos[cid]) return;
          vus[k] = 1;
          var a = pos[p.id], b = pos[cid];
          var g = a.x < b.x ? [a, b] : [b, a];
          var x1 = g[0].x + W, x2 = g[1].x, y = g[0].cy;
          couples.append('path').attr('class', 'cg-lien-arbre').attr('d', 'M' + x1 + ' ' + (y - 3) + 'H' + x2 + 'M' + x1 + ' ' + (y + 3) + 'H' + x2);
        });
      });
      /* filiations : du couple (ou du parent) vers l'enfant */
      var liens = monde.append('g').attr('class', 'cg-filiations');
      D.persons.forEach(function (p) {
        var par = (p.parents || []).filter(function (x) { return pos[x]; });
        if (!par.length) return;
        var c = pos[p.id];
        var sx, sy;
        if (par.length === 2) { sx = (pos[par[0]].cx + pos[par[1]].cx) / 2; sy = pos[par[0]].cy + 3; }
        else { sx = pos[par[0]].cx; sy = pos[par[0]].y + H; }
        var my = c.y - L.GY / 2, r = 8;
        var dir = c.cx > sx ? 1 : -1;
        var d = Math.abs(c.cx - sx) < 1 ? 'M' + sx + ' ' + sy + 'V' + c.y :
          'M' + sx + ' ' + sy + 'V' + (my - r) + 'Q' + sx + ' ' + my + ' ' + (sx + dir * r) + ' ' + my +
          'H' + (c.cx - dir * r) + 'Q' + c.cx + ' ' + my + ' ' + c.cx + ' ' + (my + r) + 'V' + c.y;
        var statut = p.parentStatut || (p.placeholder || CG.personne(par[0]).placeholder ? 'deduction' : 'fait');
        liens.append('path').attr('class', 'cg-lien-arbre').attr('data-statut', statut).attr('d', d);
      });

      /* générations, à gauche de chaque rang */
      var minX = Math.min.apply(null, Object.keys(pos).map(function (k) { return pos[k].x; }));
      var maxX = Math.max.apply(null, Object.keys(pos).map(function (k) { return pos[k].x + W; }));
      var gensG = monde.append('g').attr('class', 'cg-gens');
      L.gens.forEach(function (g, gi) {
        var fo = gensG.append('foreignObject').attr('x', minX - 370).attr('y', gi * (H + L.GY)).attr('width', 340).attr('height', H);
        fo.append('xhtml:div').attr('class', 'cg-gen').html('<span class="ui-label">Génération ' + CG.romain(g) + '</span><span class="cg-gen-p">' + CG.esc(libelleGen(g)) + '</span>');
      });

      /* nœuds */
      var noeuds = monde.append('g').attr('class', 'cg-noeuds');
      Object.keys(pos).forEach(function (id) {
        var o = pos[id], p = o.p;
        var g = noeuds.append('g').attr('class', 'cg-n').attr('data-id', id)
          .attr('transform', 'translate(' + o.x + ',' + o.y + ')')
          .attr('tabindex', 0).attr('role', 'button')
          .attr('aria-label', CG.nom(p) + ', ' + CG.vieTexte(p) + (p.placeholder ? ', à retrouver' : ''));
        var fo = g.append('foreignObject').attr('width', W).attr('height', H);
        fo.append('xhtml:div').attr('class', 'cg-noeud' + (p.placeholder ? ' cg-noeud--vide' : '') + (p.vivant ? ' cg-noeud--vivant' : ''))
          .html('<span class="cg-noeud-prenom">' + CG.esc(CG.prenom(p)) + '</span>' +
            '<span class="cg-noeud-nom">' + CG.esc(p.placeholder ? '' : p.nom || '') + '</span>' +
            '<span class="cg-noeud-dates">' + datesNoeud(p) + '</span>');
      });

      var zoom = d3.zoom().scaleExtent([0.25, 2.2]).clickDistance(6)
        .on('zoom', function (e) { monde.attr('transform', e.transform); svgEl.classList.toggle('est-loin', e.transform.k < CG.jetonNum('--cg-arbre-loin')); });
      svg.call(zoom).on('dblclick.zoom', null);
      /* redessiné après un changement de données : même zoom, même centrage, même personne ouverte */
      var reprise = this.reprise;
      if (reprise) svg.call(zoom.transform, reprise.t);

      var d = CG.reduit() ? 0 : 650;
      function taille() { var r = svgEl.getBoundingClientRect(); return { w: r.width, h: r.height }; }
      function centrer(id, k) {
        var o = pos[id], t = taille();
        var cur = d3.zoomTransform(svgEl).k;
        k = k || Math.max(cur, CG.mobile() ? 0.8 : 0.9);
        var tr = d3.zoomIdentity.translate(t.w / 2 - k * o.cx, t.h * 0.42 - k * o.cy).scale(k);
        svg.transition().duration(d).ease(d3.easeCubicOut).call(zoom.transform, tr);
      }
      /* tout l'arbre dans l'écran, sans descendre sous un zoom plancher lisible */
      function toutVoir(anime) {
        var t = taille(), marge = 16;
        var hTot = L.gens.length * (H + L.GY) - L.GY;
        var larg = maxX - (minX - 370);
        var k = Math.min((t.w - marge * 2) / larg, (t.h - marge * 2) / hTot, 1);
        k = Math.max(k, CG.jetonNum('--cg-arbre-plancher'));
        var ty = hTot * k <= t.h - marge * 2 ? (t.h - hTot * k) / 2 : marge;
        var tr = d3.zoomIdentity.translate(t.w / 2 - k * ((minX - 370 + maxX) / 2), ty).scale(k);
        (anime ? svg.transition().duration(d).ease(d3.easeCubicOut) : svg).call(zoom.transform, tr);
      }
      /* au téléphone : la personne la plus proche du centre de l'arbre, à un zoom lisible */
      function centrale() {
        var cx = (minX + maxX) / 2, cy = (L.gens.length * (H + L.GY) - L.GY) / 2, best = null, dmin = Infinity;
        Object.keys(pos).forEach(function (id) {
          if (pos[id].p.placeholder) return;
          var dd = Math.hypot(pos[id].cx - cx, pos[id].cy - cy);
          if (dd < dmin) { dmin = dd; best = id; }
        });
        return best;
      }
      function debut() {
        if (!CG.mobile()) { toutVoir(false); return; }
        var t = taille(), k = 0.9, o = pos[centrale()];
        svg.call(zoom.transform, d3.zoomIdentity.translate(t.w / 2 - k * o.cx, t.h * 0.4 - k * o.cy).scale(k));
      }

      var fiche = root.querySelector('.cg-arbre-fiche');
      function choisir(id, sansCentre) {
        var p = CG.personne(id);
        etat.choisi = id;
        noeuds.selectAll('.cg-n').classed('est-choisi', function () { return this.getAttribute('data-id') === id; });
        var rs = CG.residences(id);
        var actions = '<a class="ui-btn" href="#/personne/' + CG.esc(id) + '">Ouvrir la fiche</a>';
        if (rs.length) actions += '<a class="ui-btn ui-btn--2" href="#/carte/' + (CG.anneeRepere(p) || rs[0].de) + '">Sur la carte</a>';
        if (p.placeholder) actions = '<a class="ui-btn" href="' + CG.lienDepot('persons', p.id) + '">Je sais quelque chose</a>' + actions.replace('class="ui-btn"', 'class="ui-btn ui-btn--2"');
        fiche.innerHTML = '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-fiche-fermer" aria-label="Fermer"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>' +
          '<p class="ui-label">Génération ' + CG.romain(p.generation) + '</p>' +
          '<h2 class="cg-fiche-nom">' + CG.esc(CG.nom(p)) + '</h2>' +
          '<p class="cg-fiche-vie">' + CG.vie(p) + ' ' + CG.marque(p.statut, p.sources) + '</p>' +
          (p.fonction ? '<p class="cg-fiche-fonction">' + CG.esc(p.fonction) + '</p>' : (p.inconnus && p.inconnus[0] ? '<p class="cg-fiche-fonction">' + CG.esc(p.inconnus[0]) + '</p>' : '')) +
          '<div class="ui-actions">' + actions + '</div>';
        fiche.hidden = false;
        fiche.querySelector('.cg-fiche-fermer').addEventListener('click', function () {
          fiche.hidden = true; etat.choisi = null;
          noeuds.selectAll('.cg-n').classed('est-choisi', false);
        });
        if (!sansCentre) centrer(id);
        history.replaceState(null, '', '#/arbre/' + id);
      }

      noeuds.selectAll('.cg-n')
        .on('click', function () { choisir(this.getAttribute('data-id')); })
        .on('dblclick', function () { location.hash = '#/personne/' + this.getAttribute('data-id'); })
        .on('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          var id = this.getAttribute('data-id');
          if (etat.choisi === id) location.hash = '#/personne/' + id; else choisir(id);
        });

      root.querySelector('[data-z="plus"]').addEventListener('click', function () { svg.transition().duration(d / 2).call(zoom.scaleBy, 1.3); });
      root.querySelector('[data-z="moins"]').addEventListener('click', function () { svg.transition().duration(d / 2).call(zoom.scaleBy, 1 / 1.3); });
      root.querySelector('[data-z="tout"]').addEventListener('click', function () { toutVoir(true); });

      etat = { choisi: null, svgEl: svgEl };
      if (reprise) {
        if (reprise.choisi && pos[reprise.choisi]) choisir(reprise.choisi, true);
        return;
      }
      requestAnimationFrame(function () {
        if (!svgEl.isConnected) return;
        debut();
        if (args[0] && pos[args[0]]) choisir(args[0]);
      });
    },
    memoire: function () {
      return etat && etat.svgEl ? { t: d3.zoomTransform(etat.svgEl), choisi: etat.choisi } : null;
    },
    destroy: function () { etat = null; }
  };
})();
