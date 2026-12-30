/* Canongate, maquette : routeur par hash, thème, rail de navigation. */
(function () {
  'use strict';
  var CG = window.CG;
  /* « archives » reste lu pour les anciens liens : la vue s'appelle Documents */
  var ROUTES = { '': 'accueil', arbre: 'arbre', carte: 'carte', personne: 'personne', lieu: 'lieu', recits: 'recits', recit: 'recit', documents: 'documents', archives: 'documents', document: 'document', objets: 'objets', objet: 'objet', homonymes: 'homonymes', recherche: 'recherche' };
  var RAIL = { accueil: '', recherche: '', arbre: 'arbre', personne: 'arbre', carte: 'carte', lieu: 'carte', recits: 'recits', recit: 'recits', documents: 'documents', document: 'documents', objets: 'documents', objet: 'documents', homonymes: 'documents' };
  var main = document.getElementById('vue');
  var courante = null, nomCourant = null, demarre = false;

  /* Chaque page vue a son rang dans l'historique : revenir en arrière rend la page là où on l'avait laissée,
     et « Retour » (CG.retour) mène à la page d'où l'on vient. Gardé le temps de l'onglet. */
  var positions = {}, rang = -1;
  try { positions = JSON.parse(sessionStorage.getItem('cg-positions')) || {}; } catch (e) { /* stockage indisponible */ }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function retenir() {
    var b = main.querySelector('.cg-bande');
    if (rang >= 0) positions[rang] = [window.scrollY, b ? b.scrollLeft : 0];
  }
  function situer() {
    retenir();   /* la page qu'on quitte est encore là */
    var s = history.state;
    if (!s || typeof s.rang !== 'number') {
      var entree = rang < 0;   /* première page de cette visite : rien du site derrière elle */
      s = { rang: entree ? Object.keys(positions).reduce(function (m, k) { return Math.max(m, +k); }, -1) + 1 : rang + 1, entree: entree };
      delete positions[s.rang];
      history.replaceState(s, '');
    }
    rang = s.rang;
    CG.vientDuSite = !s.entree;
  }
  /* sans glisser : on change de page, on ne la parcourt pas */
  function aller(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function replacer() {
    var vise = !positions[rang] && main.querySelector('[data-vise]');   /* un lien peut mener à un fait précis d'une fiche */
    if (vise) { vise.scrollIntoView({ block: 'center', behavior: 'instant' }); return; }
    var p = positions[rang] || [0, 0], b = main.querySelector('.cg-bande');
    if (b) b.scrollLeft = p[1];
    aller(p[0]);
    if (!p[0]) return;
    /* les images arrivent après : on se replace une fois, sauf si la personne a déjà bougé */
    var pose = window.scrollY;
    setTimeout(function () { if (Math.abs(window.scrollY - pose) < 2) aller(p[0]); }, 300);
  }
  window.addEventListener('pagehide', function () {
    retenir();
    try { sessionStorage.setItem('cg-positions', JSON.stringify(positions)); } catch (e) { /* stockage indisponible */ }
  });
  main.addEventListener('click', function (e) {
    if (!e.target.closest('[data-retour]') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.back();
  });

  function lire() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    var nom = ROUTES[parts[0] || ''] || 'accueil';
    return { nom: nom, args: parts.slice(1) };
  }

  function afficher(opts) {
    opts = opts || {};
    var r = lire();
    if (!opts.garder) situer();
    var vue = CG.views[r.nom];
    var memeVue = nomCourant === r.nom && opts.garder;
    /* même vue redessinée (données nouvelles) : elle garde ce que la personne regardait (zoom de l'arbre…) */
    var memoire = memeVue && courante && courante.memoire ? courante.memoire() : null;
    if (courante && courante.destroy) courante.destroy();
    CG.fermerBulle();
    courante = vue;
    vue.reprise = memoire;
    nomCourant = r.nom;
    var y = window.scrollY;
    document.body.classList.toggle('vue-pleine', !!vue.plein);
    document.body.setAttribute('data-vue', r.nom);
    main.classList.remove('est-entree');
    vue.render(main, r.args);
    vue.reprise = null;
    if (!memeVue) {
      void main.offsetWidth;
      main.classList.add('est-entree');
      replacer();
      main.focus({ preventScroll: true });
    } else window.scrollTo(0, y);
    var cle = RAIL[r.nom];
    CG.$$('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === cle) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    montrerOnglet();
    document.title = (vue.titre && r.nom !== 'accueil' ? vue.titre + ' · ' : '') + 'Canongate';
  }

  /* au téléphone, le rail défile : l'onglet actif est ramené au centre, sans bouger la page */
  var rail = document.querySelector('.cg-rail ol');
  function montrerOnglet() {
    var a = document.querySelector('.cg-rail a[aria-current]');
    if (!rail || !a || rail.scrollWidth <= rail.clientWidth) return;
    var li = a.parentNode;
    rail.scrollTo({ left: li.offsetLeft - (rail.clientWidth - li.offsetWidth) / 2, behavior: CG.reduit() ? 'auto' : 'smooth' });
  }
  window.addEventListener('resize', montrerOnglet);

  /* Dès qu'on bouge (page qui défile, arbre ou carte qu'on déplace), le haut se replie : la marque et
     les barres d'outils s'effacent, le rail reste. « Menu » ou un retour vers le haut les ramène. */
  var bMenu = document.createElement('button');
  bMenu.type = 'button';
  bMenu.className = 'ui-btn ui-btn--2 cg-menu-btn';
  bMenu.textContent = 'Menu';
  bMenu.setAttribute('aria-label', 'Réafficher le menu et les outils');
  document.body.appendChild(bMenu);
  var verrou = 0, dernierY = 0, depart = null;
  /* au bureau large, le haut tient peu de place et « Demander » doit rester sous la main */
  var etroit = window.matchMedia('(max-width: 900px), (max-height: 600px)');
  function replier(oui) {
    if (oui && !etroit.matches) return;
    if (document.body.classList.contains('cg-compact') === oui) return;
    document.body.classList.toggle('cg-compact', oui);
    verrou = Date.now() + 350;   /* le repli déplace la page : ce défilement-là ne compte pas */
    window.dispatchEvent(new Event('resize'));
  }
  bMenu.addEventListener('click', function () { replier(false); });
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    retenir();
    if (Date.now() < verrou) { dernierY = y; return; }
    if (y <= 8) replier(false);
    else if (y > dernierY && y > 120) replier(true);
    else if (dernierY - y > 40) replier(false);
    else return;
    dernierY = y;
  }, { passive: true });
  /* arbre et carte ne défilent pas : on replie à la fin du geste, pour ne pas bouger le dessin sous le doigt */
  var ZONES = '.cg-complet-zone, .cg-atlas-carte';
  main.addEventListener('pointerdown', function (e) { depart = e.target.closest(ZONES) ? { x: e.clientX, y: e.clientY } : null; }, true);
  function finGeste(e) {
    if (depart && (e.type === 'pointercancel' || Math.abs(e.clientX - depart.x) + Math.abs(e.clientY - depart.y) > 12)) replier(true);
    depart = null;
  }
  window.addEventListener('pointerup', finGeste, true);
  window.addEventListener('pointercancel', finGeste, true);
  main.addEventListener('wheel', function (e) { if (e.target.closest(ZONES)) replier(true); }, { capture: true, passive: true });
  window.addEventListener('hashchange', function () { replier(false); dernierY = 0; });

  window.addEventListener('hashchange', function () { afficher(); });

  /* une donnée qui change se voit tout de suite sur la page ouverte */
  CG.on('donnees', function () {
    if (!demarre) return;
    if (['lieu', 'personne', 'accueil', 'document', 'arbre', 'recits', 'objets', 'objet', 'recherche'].indexOf(nomCourant) >= 0) afficher({ garder: true });
  });

  /* thème : sombre par défaut (ui-tokens), clair inversé, choix mémorisé */
  var bT = document.getElementById('theme');
  function etiquette() {
    var t = CG.theme();
    bT.querySelector('.cg-theme-txt').textContent = t === 'light' ? 'Sombre' : 'Clair';
    bT.setAttribute('aria-pressed', String(t === 'light'));
    bT.setAttribute('aria-label', t === 'light' ? 'Passer en thème sombre' : 'Passer en thème clair');
  }
  bT.addEventListener('click', function () {
    var t = CG.theme() === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('cg-theme', t); } catch (e) { /* stockage indisponible */ }
    etiquette();
    CG.emit('theme');
  });
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () {
    if (!document.documentElement.getAttribute('data-theme')) { etiquette(); CG.emit('theme'); }
  });
  var q = new URLSearchParams(location.search).get('theme');
  if (q === 'light' || q === 'dark') document.documentElement.setAttribute('data-theme', q);
  etiquette();

  /* Premier rendu : les données de la base si elles arrivent en moins de 2 s, sinon data.js tout de suite,
     puis le rendu se refait à l'arrivée (la carte se met à jour seule, via « donnees »). */
  function demarrer() { if (demarre) return; demarre = true; afficher(); }
  main.textContent = 'Chargement…';
  var minuteur = setTimeout(demarrer, 2000);
  CG.rechargerDonnees().then(function () { return true; }, function () { return false; }).then(function (arrivee) {
    clearTimeout(minuteur);
    if (!demarre) { demarrer(); return; }
    /* arrivée tardive : lieu, personne et accueil se redessinent déjà sur « donnees » */
    if (arrivee && ['lieu', 'personne', 'accueil', 'carte'].indexOf(nomCourant) < 0) afficher({ garder: true });
  });
})();
