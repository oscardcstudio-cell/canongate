/* Canongate, noyau : données, grammaire des statuts, bulle de source, petits utilitaires.
   Tout passe par window.CG. Fonctionne avec ou sans recits.js (repli sur data.js). */
(function () {
  'use strict';
  var CG = window.CG = window.CG || {};
  var D = CG.D = window.CANON_DATA;
  var R = CG.R = window.CANON_RECITS || {};
  CG.views = {};

  /* ---------- outils ---------- */
  CG.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  CG.$ = function (sel, root) { return (root || document).querySelector(sel); };
  CG.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  CG.reduit = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  CG.mobile = function () { return window.matchMedia('(max-width: 760px)').matches; };
  CG.romain = function (n) {
    var v = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], s = '';
    v.forEach(function (p) { while (n >= p[0]) { s += p[1]; n -= p[0]; } });
    return s;
  };
  CG.jeton = function (nom) {
    return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  };
  CG.jetonNum = function (nom) { return parseFloat(CG.jeton(nom)) || 0; };
  CG.jetonMs = function (nom) {
    var v = CG.jeton(nom);
    if (/ms$/.test(v)) return parseFloat(v);
    if (/s$/.test(v)) return parseFloat(v) * 1000;
    return parseFloat(v) || 0;
  };

  /* Résout un jeton couleur (color-mix compris) en rgba lisible par MapLibre. */
  var toile = null;
  CG.couleur = function (nom) {
    if (!toile) { toile = document.createElement('canvas'); toile.width = toile.height = 1; }
    var sonde = document.createElement('span');
    sonde.style.color = 'var(' + nom + ')';
    sonde.style.display = 'none';
    document.body.appendChild(sonde);
    var c = getComputedStyle(sonde).color;
    sonde.remove();
    var ctx = toile.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    var p = ctx.getImageData(0, 0, 1, 1).data;
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (p[3] / 255).toFixed(3) + ')';
  };

  /* petit bus : la carte, les fiches et le chat se tiennent au courant */
  var abonnes = {};
  CG.on = function (evt, fn) { (abonnes[evt] = abonnes[evt] || []).push(fn); return function () { abonnes[evt] = abonnes[evt].filter(function (f) { return f !== fn; }); }; };
  CG.emit = function (evt, data) { (abonnes[evt] || []).slice().forEach(function (f) { f(data); }); };

  /* ---------- données vivantes ---------- */
  /* La base remplace data.js sur place (tous les modules lisent CG.D) ; data.js reste si le serveur ne répond pas.
     La première demande est celle que index.html a lancée avant les scripts. */
  var CLES = ['sources', 'persons', 'places', 'residences', 'events', 'monde', 'documents', 'blason'];
  CG.rechargerDonnees = function () {
    var demande = window.CANON_PRET;
    window.CANON_PRET = null;
    if (!demande) demande = fetch('/api/donnees', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    return demande.then(function (nouv) {
      if (!nouv || !Array.isArray(nouv.persons)) throw new Error('données vides');
      CLES.forEach(function (k) { if (nouv[k] !== undefined) D[k] = nouv[k]; });
      /* Récits privés (vivants) venus de la base : remplacent par id, sinon s'ajoutent aux récits publics. */
      if (Array.isArray(nouv.recits)) {
        R.recits = (R.recits || []).filter(function (r) { return !r.prive; });
        nouv.recits.forEach(function (r) {
          r.prive = true;
          var i = R.recits.findIndex(function (x) { return x.id === r.id; });
          if (i >= 0) R.recits[i] = r; else R.recits.push(r);
        });
      }
      CG.emit('donnees');
      return true;
    });
  };

  /* ---------- thème ---------- */
  CG.theme = function () {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  };

  /* ---------- données ---------- */
  CG.personne = function (id) { return D.persons.find(function (p) { return p.id === id; }); };
  CG.lieu = function (id) { return D.places.find(function (p) { return p.id === id; }); };
  CG.source = function (id) { return D.sources[id]; };

  CG.nom = function (p) {
    if (!p) return '';
    return (p.prenom + ' ' + (p.nom || '')).trim();
  };
  /* Prénom court pour les étiquettes (carte, arbre, listes) : deux éléments au plus d'un prénom composé
     (« Marie-Cécile-Fanny-Gabrielle » → « Marie-Cécile ») ; la fiche garde le prénom complet. */
  CG.prenom = function (p) { return p ? String(p.prenom || '').split('-').slice(0, 2).join('-') : ''; };

  CG.enfants = function (id) { return D.persons.filter(function (p) { return (p.parents || []).indexOf(id) >= 0; }); };
  CG.parents = function (p) { return (p.parents || []).map(CG.personne).filter(Boolean); };
  CG.conjoints = function (p) { return (p.conjoints || []).map(CG.personne).filter(Boolean); };
  CG.fratrie = function (p) {
    if (!p.parents || !p.parents.length) return [];
    return D.persons.filter(function (o) {
      return o.id !== p.id && (o.parents || []).some(function (x) { return p.parents.indexOf(x) >= 0; });
    });
  };
  CG.residences = function (id) {
    return D.residences.filter(function (r) { return r.personne === id; }).sort(function (a, b) { return a.de - b.de; });
  };
  CG.evenements = function (filtre) {
    return D.events.filter(filtre || function () { return true; }).sort(function (a, b) { return a.annee - b.annee; });
  };
  CG.evenementsDe = function (id) { return CG.evenements(function (e) { return e.personnes.indexOf(id) >= 0; }); };
  CG.evenementsA = function (id) { return CG.evenements(function (e) { return e.lieu === id; }); };
  CG.documentsDe = function (id) { return CG.tousDocuments().filter(function (d) { return (d.personnes || []).indexOf(id) >= 0; }); };
  CG.documentsA = function (id) { return CG.tousDocuments().filter(function (d) { return (d.lieux || []).indexOf(id) >= 0; }); };
  CG.depots = [];   /* dépôts faits pendant la visite (simulés) */
  CG.tousDocuments = function () { return CG.depots.concat(D.documents); };
  CG.temoignages = [];  /* témoignages laissés via le chat, en attente de validation */

  CG.anneeRepere = function (p) {
    if (p.naissance && p.naissance.annee) return p.naissance.annee;
    if (p.actif && p.actif.annee) return p.actif.annee;
    if (p.deces && p.deces.annee) return p.deces.annee;
    var r = CG.residences(p.id);
    return r.length ? r[0].de : null;
  };

  /* ---------- textes (recits.js d'abord, data.js en repli) ---------- */
  /* Ce n'est pas une archive, c'est le site de la famille : le mot ne s'affiche pas.
     Le surtitre est fixé ici ; la phrase de l'intro qui le portait est reprise à l'affichage. */
  CG.accueil = function () {
    var a = R.accueil || {};
    var intro = a.intro || 'Ce que la famille sait d’elle-même, avec la source de chaque fait. Ce qu’on ignore y figure aussi.';
    return {
      titre: a.titre || 'de Canongettes de Canecaude',
      sousTitre: 'Histoire de la famille',
      intro: intro.replace(/L[’']archive n[’']est pas finie/, 'Cette histoire n’est pas finie')
    };
  };

  /* Toute contribution passe par le dépôt : rattachée à une fiche (persons:<id>, places:<id>),
     ou à un sujet libre que la page de dépôt affiche. */
  CG.lienDepot = function (table, id) { return '/deposer?lien=' + table + ':' + encodeURIComponent(id); };
  CG.lienDepotSujet = function (sujet) { return '/deposer?sujet=' + encodeURIComponent(sujet); };
  CG.bio = function (p) { return (R.bios && R.bios[p.id]) || p.fonction || ''; };
  CG.texteLieu = function (l) { return (R.lieux && R.lieux[l.id]) || l.role || ''; };
  CG.recits = function () {
    if (R.recits && R.recits.length) return R.recits.slice().sort(function (a, b) { return (a.numero || 0) - (b.numero || 0); });
    /* repli : un récit par grand événement, texte tiré de data.js */
    return [
      { id: 'repli-1', numero: 1, titre: 'La métairie, puis la seigneurie', periode: '1643 – 1676', accroche: 'Texte du récit en attente.', pourquoi: '',
        sections: ['e1643', 'e1676'].map(evtSection) },
      { id: 'repli-2', numero: 2, titre: 'Le départ vers le nord', periode: '1730 – 1801', accroche: 'Texte du récit en attente.', pourquoi: '',
        sections: ['e1730', 'e1772', 'e1789b'].map(evtSection) }
    ];
  };
  function evtSection(id) {
    var e = D.events.find(function (x) { return x.id === id; });
    var l = CG.lieu(e.lieu);
    return { texte: e.titre + '. ' + (l ? l.role : ''), annee: e.annee, camera: { lat: l.lat, lng: l.lng, zoom: 11 }, personnes: e.personnes, lieux: [e.lieu], source: e.source };
  }
  CG.recitsDe = function (personId) {
    return CG.recits().filter(function (r) { return r.sections.some(function (s) { return (s.personnes || []).indexOf(personId) >= 0; }); });
  };
  CG.recitsA = function (lieuId) {
    return CG.recits().filter(function (r) { return r.sections.some(function (s) { return (s.lieux || []).indexOf(lieuId) >= 0; }); });
  };
  CG.lacunes = function () {
    if (R.lacunes && R.lacunes.length) return R.lacunes;
    var out = [];
    D.documents.filter(function (d) { return d.statut === 'manquant'; }).forEach(function (d) {
      out.push({ titre: d.titre, appel: 'Ce document manque encore.' });
    });
    D.persons.forEach(function (p) { (p.inconnus || []).slice(0, 1).forEach(function (i) { out.push({ titre: CG.nom(p) + ' : ' + i, appel: '' }); }); });
    return out.slice(0, 6);
  };

  /* ---------- grammaire de la certitude ---------- */
  CG.STATUTS = {
    fait: { nom: 'Fait', dit: 'Lu dans une source. Le trait est plein.' },
    deduction: { nom: 'Déduction', dit: 'Une lecture plausible des sources, à confirmer par un document. Trait en tirets.' },
    non_verifie: { nom: 'Non vérifié', dit: 'Une source le dit, mais personne n’a encore ouvert le document d’origine. Trait en pointillés.' },
    legende: { nom: 'Légende', dit: 'Tradition de famille, sans document. Trait creux.' },
    temoignage: { nom: 'Témoignage', dit: 'Raconté par un proche, pas encore confirmé par un document. Trait en pointillés.' }
  };
  CG.statutDe = function (s) { return CG.STATUTS[s] ? s : 'fait'; };

  /* voyant : la forme dit le statut (plein, demi, pointillé, creux) */
  CG.voyant = function (statut) {
    return '<span class="cg-voyant" data-statut="' + CG.statutDe(statut) + '" aria-hidden="true"></span>';
  };
  /* marque cliquable : voyant + nom du statut, ouvre la bulle de source */
  CG.marque = function (statut, sources, opts) {
    statut = CG.statutDe(statut);
    sources = [].concat(sources || []).filter(Boolean);
    opts = opts || {};
    var info = CG.STATUTS[statut];
    return '<button type="button" class="cg-statut' + (opts.seul ? ' cg-statut--seul' : '') + '" data-statut="' + statut +
      '" data-sources="' + CG.esc(sources.join(',')) + '" aria-label="Statut : ' + info.nom + '. Voir la source">' +
      CG.voyant(statut) + (opts.seul ? '' : '<span class="cg-statut-nom">' + info.nom + '</span>') + '</button>';
  };
  /* valeur dans le texte : soulignée selon son statut, rien si c'est un fait */
  CG.val = function (texte, statut, sources) {
    statut = statut || 'fait';
    if (statut === 'fait') return CG.esc(texte);
    sources = [].concat(sources || []).filter(Boolean);
    return '<button type="button" class="cg-val" data-statut="' + statut + '" data-sources="' + CG.esc(sources.join(',')) +
      '" aria-label="' + CG.esc(texte) + ', ' + CG.STATUTS[statut].nom + '. Voir la source">' + CG.esc(texte) + '</button>';
  };
  CG.vie = function (p) {
    var n = p.naissance, d = p.deces, src = p.sources;
    if (p.placeholder) return 'à retrouver';
    if (p.vivant) return 'vivant';
    if (n && n.annee && d && d.annee) return CG.val(n.annee, n.statut, src) + ' – ' + CG.val(d.annee, d.statut, src);
    if (n && n.annee) return 'né en ' + CG.val(n.annee, n.statut, src);
    if (d && d.annee) return 'mort en ' + CG.val(d.annee, d.statut, src);
    if (p.actif && p.actif.annee) return 'cité en ' + p.actif.annee;
    return 'dates inconnues';
  };
  CG.vieTexte = function (p) {   /* même chose, sans balise (arbre, carte) */
    var n = p.naissance, d = p.deces;
    if (p.placeholder) return 'à retrouver';
    if (p.vivant) return 'vivant';
    if (n && n.annee && d && d.annee) return n.annee + ' – ' + d.annee;
    if (n && n.annee) return 'né en ' + n.annee;
    if (d && d.annee) return 'mort en ' + d.annee;
    if (p.actif && p.actif.annee) return 'cité en ' + p.actif.annee;
    return 'dates inconnues';
  };
  /* Le nom commun à toute la famille se dit une fois (titre des vues) : en liste, une personne de la famille
     se nomme par son prénom, et la génération départage les homonymes (Pierre, gén. II). */
  CG.deLaFamille = function (p) { return !!p && !p.placeholder && p.nom === CG.accueil().titre; };
  CG.nomLien = function (p) {
    if (!p) return '';
    if (!CG.deLaFamille(p)) return CG.nom(p);
    return CG.prenom(p) + (p.generation ? ', gén. ' + CG.romain(p.generation) : '');
  };
  CG.lienPersonne = function (p) {
    if (!p) return '';
    return '<a href="#/personne/' + CG.esc(p.id) + '">' + CG.esc(CG.nomLien(p)) + '</a>';
  };
  CG.lienLieu = function (l) {
    if (!l) return '';
    return '<a href="#/lieu/' + CG.esc(l.id) + '">' + CG.esc(l.nom) + '</a>';
  };
  CG.lienSource = function (id) {
    var s = CG.source(id);
    if (!s) return '';
    return s.url ? '<a href="' + CG.esc(s.url) + '" target="_blank" rel="noopener">' + CG.esc(s.label) + '</a>' : CG.esc(s.label);
  };

  /* ---------- bulle de source (un clic, pas un survol : lisible au doigt) ---------- */
  var bulle = null, declencheur = null;
  function fermerBulle() {
    if (!bulle || bulle.hidden) return;
    bulle.hidden = true;
    bulle.classList.remove('est-ouverte');
    if (declencheur) declencheur.setAttribute('aria-expanded', 'false');
    declencheur = null;
  }
  CG.fermerBulle = fermerBulle;
  function ouvrirBulle(btn) {
    bulle = bulle || document.getElementById('bulle');
    var statut = btn.getAttribute('data-statut');
    var info = CG.STATUTS[statut] || CG.STATUTS.fait;
    var srcs = (btn.getAttribute('data-sources') || '').split(',').filter(Boolean);
    var html = '<p class="cg-bulle-tete">' + CG.voyant(statut) + '<span class="ui-label">' + info.nom + '</span></p>' +
      '<p class="cg-bulle-dit">' + CG.esc(info.dit) + '</p>';
    if (srcs.length) {
      html += '<p class="ui-label cg-bulle-label">Source' + (srcs.length > 1 ? 's' : '') + '</p><ul class="cg-bulle-sources">' +
        srcs.map(function (s) { return '<li>' + CG.lienSource(s) + '</li>'; }).join('') + '</ul>';
    } else {
      html += '<p class="cg-bulle-dit ui-meta">Aucune source pour l’instant.</p>';
    }
    html += '<button type="button" class="ui-btn ui-btn--2 cg-bulle-fermer" data-bulle-fermer>Fermer</button>';
    bulle.innerHTML = html;
    bulle.hidden = false;
    var r = btn.getBoundingClientRect();
    var bw = bulle.offsetWidth, bh = bulle.offsetHeight;
    var x = Math.min(Math.max(8, r.left), window.innerWidth - bw - 8);
    var y = r.bottom + 8;
    var haut = y + bh > window.innerHeight - 8;
    if (haut) y = Math.max(8, r.top - bh - 8);
    bulle.style.left = x + 'px';
    bulle.style.top = y + 'px';
    /* la bulle naît de son déclencheur */
    bulle.style.transformOrigin = (r.left + r.width / 2 - x) + 'px ' + (haut ? '100%' : '0');
    requestAnimationFrame(function () { bulle.classList.add('est-ouverte'); });
    declencheur = btn;
    btn.setAttribute('aria-expanded', 'true');
    var f = bulle.querySelector('a, button');
    if (f) f.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.cg-statut, .cg-val');
    if (b) {
      e.preventDefault();
      e.stopPropagation();
      if (declencheur === b) { fermerBulle(); return; }
      ouvrirBulle(b);
      return;
    }
    if (e.target.closest('[data-bulle-fermer]')) { var d = declencheur; fermerBulle(); if (d) d.focus(); return; }
    if (bulle && !bulle.hidden && !e.target.closest('#bulle')) fermerBulle();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bulle && !bulle.hidden) { e.stopImmediatePropagation(); var d = declencheur; fermerBulle(); if (d) d.focus(); }
  });
  window.addEventListener('hashchange', fermerBulle);
  window.addEventListener('resize', fermerBulle);

  /* ---------- légende de la grammaire, réutilisée partout ---------- */
  CG.legende = function () {
    return '<ul class="cg-legende" aria-label="Comment lire les statuts">' +
      Object.keys(CG.STATUTS).map(function (k) {
        return '<li>' + CG.voyant(k) + '<span class="cg-trait" data-statut="' + k + '" aria-hidden="true"></span>' + CG.STATUTS[k].nom + '</li>';
      }).join('') + '</ul>';
  };

  /* ---------- plein écran (arbre complet, carte, image ou PDF d'un document) ----------
     Un bouton [data-ecran] bascule ; sa cible est la page entière (la bulle et le chat restent visibles),
     ou l'élément nommé par data-ecran (l'objet d'un document). Là où le navigateur ne sait pas (iPhone), pas de bouton. */
  var ICO_ECRAN = '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path class="cg-i-entrer" d="M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4"/><path class="cg-i-sortir" d="M7.5 3.5v4h-4M16.5 7.5h-4v-4M12.5 16.5v-4h4M3.5 12.5h4v4"/></svg>';
  function elEcran() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function nomEcran(actif) { return actif ? 'Quitter le plein écran' : 'Plein écran'; }
  CG.ecranPossible = function () { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); };
  CG.ecranActif = function () { return !!elEcran(); };
  /* opts.cible : sélecteur de l'élément à agrandir, cherché parmi les parents du bouton (défaut : la page) */
  CG.boutonEcran = function (opts) {
    if (!CG.ecranPossible()) return '';
    opts = opts || {};
    var actif = CG.ecranActif();
    return '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-ecran-btn' + (opts.classe ? ' ' + opts.classe : '') + '" data-ecran="' + CG.esc(opts.cible || '') +
      '" aria-pressed="' + actif + '" aria-label="' + nomEcran(actif) + '" title="' + nomEcran(actif) + '">' + ICO_ECRAN + '</button>';
  };
  function sansErreur(p) { if (p && p.catch) p.catch(function () {}); }
  CG.quitterEcran = function () {
    if (!elEcran()) return;
    sansErreur(document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen());
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ecran]');
    if (!b) return;
    if (elEcran()) { CG.quitterEcran(); return; }
    var sel = b.getAttribute('data-ecran');
    var el = (sel && b.closest(sel)) || document.documentElement;
    sansErreur(el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen());
  });
  function surEcran() {
    var actif = CG.ecranActif();
    document.documentElement.classList.toggle('est-ecran', actif);
    CG.$$('[data-ecran]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(actif));
      b.setAttribute('aria-label', nomEcran(actif));
      b.title = nomEcran(actif);
    });
    fermerBulle();
    /* l'en-tête part ou revient : l'arbre et la carte reprennent leurs mesures */
    window.dispatchEvent(new Event('resize'));
    CG.emit('ecran', actif);
  }
  document.addEventListener('fullscreenchange', surEcran);
  document.addEventListener('webkitfullscreenchange', surEcran);

  /* ---------- date du jour ---------- */
  CG.aujourdhui = function () { return new Date(); };
  CG.dateFr = function (d) {
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  CG.dateCourte = function (d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  };
})();
