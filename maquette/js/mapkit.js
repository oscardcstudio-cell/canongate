/* Cartes : fond OpenFreeMap (Positron) ramené au noir et blanc du thème.
   On retire routes, voies ferrées, aéroports et bâtiments : ils n'existaient pas pour la plupart
   des personnes de l'archive, et la carte se lit mieux sans. Relief Natural Earth en filigrane.
   Les couleurs viennent des jetons (tokens-canongate.css), réappliquées par setPaintProperty
   quand le thème change. */
(function () {
  'use strict';
  var CG = window.CG;
  var STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
  var RETIRES = ['transportation', 'transportation_name', 'aeroway', 'aerodrome_label', 'building', 'park'];
  var stylePret = null;
  var cartes = [];

  CG.styleCarte = function () {
    if (!stylePret) {
      stylePret = fetch(STYLE_URL).then(function (r) { return r.json(); }).then(function (s) {
        s.layers = s.layers.filter(function (l) { return RETIRES.indexOf(l['source-layer']) < 0; });
        var i = s.layers.findIndex(function (l) { return l.id === 'background'; });
        s.layers.splice(i + 1, 0, {
          id: 'relief', type: 'raster', source: 'ne2_shaded', maxzoom: 12,
          paint: { 'raster-saturation': -1, 'raster-opacity': 0.2, 'raster-fade-duration': 0 }
        });
        /* la mention des fonds, en français comme sur la carte du temps (sans elle, la tuile écrit « Data from OpenStreetMap ») */
        if (s.sources && s.sources.openmaptiles) {
          s.sources.openmaptiles.attribution = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · ' +
            '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · ' +
            '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© contributeurs OpenStreetMap</a>';
        }
        /* tous les noms en français quand la tuile le connaît, sinon le nom local */
        s.layers.forEach(function (l) {
          if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
            l.layout['text-field'] = ['coalesce', ['get', 'name:fr'], ['get', 'name']];
          }
        });
        return s;
      });
    }
    return stylePret.then(function (s) { return JSON.parse(JSON.stringify(s)); });
  };

  function peindre(map, id, prop, val) {
    if (map.getLayer(id)) { try { map.setPaintProperty(id, prop, val); } catch (e) { /* propriété absente : on passe */ } }
  }

  CG.themerCarte = function (map) {
    var c = {
      fond: CG.couleur('--cg-carte-fond'), eau: CG.couleur('--cg-carte-eau'), bois: CG.couleur('--cg-carte-bois'),
      riviere: CG.couleur('--cg-carte-riviere'), frontiere: CG.couleur('--cg-carte-frontiere'),
      region: CG.couleur('--cg-carte-region'), texte: CG.couleur('--cg-carte-texte'),
      texteEau: CG.couleur('--cg-carte-texte-eau'), halo: CG.couleur('--cg-carte-halo'), trace: CG.couleur('--cg-carte-trace')
    };
    var relief = CG.jetonNum('--cg-carte-relief');
    map.getStyle().layers.forEach(function (l) {
      var id = l.id;
      if (id === 'background') peindre(map, id, 'background-color', c.fond);
      else if (id === 'relief') {
        peindre(map, id, 'raster-opacity', ['interpolate', ['linear'], ['zoom'], 4, relief, 9, relief * 0.6, 12, 0]);
        peindre(map, id, 'raster-brightness-max', CG.theme() === 'dark' ? 0.55 : 1);
        peindre(map, id, 'raster-brightness-min', CG.theme() === 'dark' ? 0 : 0.35);
      }
      else if (id === 'water') peindre(map, id, 'fill-color', c.eau);
      else if (/^landcover|^landuse/.test(id)) { peindre(map, id, 'fill-color', c.bois); peindre(map, id, 'fill-opacity', 1); }
      else if (id === 'waterway') peindre(map, id, 'line-color', c.riviere);
      else if (id === 'boundary_2') { peindre(map, id, 'line-color', c.frontiere); peindre(map, id, 'line-opacity', 1); }
      else if (/^boundary/.test(id)) peindre(map, id, 'line-color', c.region);
      else if (l.type === 'symbol') {
        peindre(map, id, 'text-color', /water/.test(id) ? c.texteEau : c.texte);
        peindre(map, id, 'text-halo-color', c.halo);
        peindre(map, id, 'text-halo-width', 1.4);
        peindre(map, id, 'text-halo-blur', 0);
      }
      else if (/^traces/.test(id)) peindre(map, id, 'line-color', c.trace);
    });
  };

  CG.on('theme', function () {
    cartes.forEach(function (m) { if (m.isStyleLoaded && m.getStyle()) CG.themerCarte(m); });
  });

  /* crée une carte ; resolve quand le style est chargé et thémé */
  CG.creerCarte = function (conteneur, opts) {
    opts = opts || {};
    /* indicateur d'attente : reste tant que les tuiles ne sont pas toutes arrivées */
    var attente = document.createElement('div');
    attente.className = 'cg-carte-attente';
    attente.setAttribute('role', 'status');
    attente.innerHTML = '<span class="ui-skel" aria-hidden="true"></span><span class="ui-label">La carte se charge</span>';
    conteneur.appendChild(attente);
    return CG.styleCarte().then(function (style) {
      if (!conteneur.isConnected) return null;
      var map = new maplibregl.Map({
        container: conteneur, style: style,
        center: opts.center || [2.3, 46.5], zoom: opts.zoom != null ? opts.zoom : 4.6,
        interactive: opts.interactive !== false,
        attributionControl: opts.attribution === false ? false : (opts.attribution || { compact: false }),
        dragRotate: false, pitchWithRotate: false, touchPitch: false,
        fadeDuration: 0, maxZoom: 15, minZoom: 2
      });
      if (map.touchZoomRotate) map.touchZoomRotate.disableRotation();
      if (opts.interactive !== false && opts.controles !== false) {
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), opts.navPos || 'top-right');
      }
      cartes.push(map);
      /* 'idle' ne vient jamais tant qu'une animation tourne : on retire aussi l'attente
         dès que les tuiles visibles sont là, et au plus tard 6 s après le chargement du style */
      var attenteFinie = false;
      function finirAttente() {
        if (attenteFinie) return;
        attenteFinie = true;
        attente.classList.add('est-fini');
        setTimeout(function () { attente.remove(); }, CG.reduit() ? 0 : CG.jetonMs('--d-fade'));
      }
      map.once('idle', finirAttente);
      map.on('sourcedata', function () { if (map.isStyleLoaded() && map.areTilesLoaded()) finirAttente(); });
      return new Promise(function (ok) {
        map.on('load', function () {
          setTimeout(finirAttente, 6000);
          ajouterTraces(map);
          CG.themerCarte(map);
          ok(map);
        });
      });
    });
  };
  CG.detruireCarte = function (map) {
    if (!map) return;
    cartes = cartes.filter(function (m) { return m !== map; });
    try { map.remove(); } catch (e) { /* déjà retirée */ }
  };

  /* traînées des déplacements : une couche par statut, la forme du trait porte la certitude */
  function ajouterTraces(map) {
    var l = CG.jetonNum('--cg-carte-trace-l') || 2;
    var tiret = CG.jeton('--cg-tiret').split(/\s+/).map(function (v) { return parseFloat(v) / l; });
    var point = CG.jeton('--cg-point').split(/\s+/).map(function (v) { return Math.max(0.01, parseFloat(v) / l); });
    map.addSource('traces', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    var defs = {
      fait: { 'line-width': l },
      deduction: { 'line-width': l, 'line-dasharray': tiret },
      non_verifie: { 'line-width': l, 'line-dasharray': point },
      legende: { 'line-width': 1, 'line-gap-width': CG.jetonNum('--cg-double-ecart') }
    };
    Object.keys(defs).forEach(function (k) {
      map.addLayer({
        id: 'traces-' + k, type: 'line', source: 'traces',
        filter: ['==', ['get', 'statut'], k],
        layout: { 'line-cap': k === 'non_verifie' ? 'round' : 'butt', 'line-join': 'round' },
        paint: Object.assign({ 'line-color': CG.couleur('--cg-carte-trace'),'line-opacity': ['coalesce', ['get', 'opacite'], 1] }, defs[k])
      });
    });
  }

  /* arc doux entre deux lieux (courbe de Bézier dans le plan lng/lat) */
  CG.arc = function (a, b, n) {
    n = n || 40;
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy);
    var cx = (a[0] + b[0]) / 2 - dy * 0.18, cy = (a[1] + b[1]) / 2 + dx * 0.18;
    if (d < 0.0001) return [a, b];
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]);
    }
    return pts;
  };
  CG.pointArc = function (a, b, t) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var cx = (a[0] + b[0]) / 2 - dy * 0.18, cy = (a[1] + b[1]) / 2 + dx * 0.18;
    var u = 1 - t;
    return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]];
  };
  CG.coord = function (l) { return [l.lng, l.lat]; };
  /* un lieu ajouté par le chat ou la recherche peut n'avoir pas de coordonnées : il a sa fiche, pas de point sur la carte */
  CG.situe = function (l) { return !!l && isFinite(parseFloat(l.lat)) && isFinite(parseFloat(l.lng)); };
  /* mention obligatoire des fonds, écrite en clair (carte du temps, où la place manque sur la carte) */
  CG.credits = function () {
    /* au téléphone (.cg-court), la même mention tient sur une ligne de moins */
    return '<p class="cg-credits"><span class="cg-long">Fond de carte : </span><span class="cg-court">Fond : </span><a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener"><span class="cg-long">© contributeurs OpenStreetMap</span><span class="cg-court">© OpenStreetMap</span></a></p>';
  };
  /* sur la carte, le nom court : « Villardonnel » plutôt que « Château de Villardonnel » */
  CG.nomCourt = function (l) { return l.nom.replace(/^Château de /, '').replace(/,.*$/, '').replace(/\s*\(.*\)$/, ''); };

  /* marqueur de lieu (HTML : texte du système, lisible, cliquable) */
  CG.marqueurLieu = function (l, opts) {
    opts = opts || {};
    var el = document.createElement('a');
    el.href = '#/lieu/' + l.id;
    el.className = 'cg-m-lieu';
    el.setAttribute('data-statut', l.statut || 'fait');
    el.setAttribute('data-lieu', l.id);
    el.innerHTML = '<span class="cg-m-lieu-point" aria-hidden="true"></span><span class="cg-m-lieu-nom">' + CG.esc(opts.nom || CG.nomCourt(l)) + '</span>';
    return el;
  };
})();
