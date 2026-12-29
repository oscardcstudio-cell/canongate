/* Canongate, le chat : panneau « Demander », branché sur /api/chat (flux SSE).
   Événements reçus : texte{delta}, outil{nom}, modification{groupe, logIds, resume, jeton}, note{message},
   fin{conversation}, erreur{message}. Une modification s'annule par /api/journal/annuler avec ce qu'on a reçu.
   Un document joint part par tus (/api/depot/fichiers, morceaux de 8 Mo) puis devient un dépôt (/api/depot),
   Tous les dépôts joints depuis le dernier message partent avec le suivant (`depots`, trois au plus). Rien ici n'écrit de HTML venu du serveur sans l'échapper. */
(function () {
  'use strict';
  var CG = window.CG;
  var CLE_NOM = 'canon_nom';
  var CLE_JOURNAL = 'canon_journal'; /* sessionStorage : les cartes et leurs jetons survivent à une navigation ou un rechargement */
  var MORCEAU = 8 * 1024 * 1024;
  var DEPOTS_MAX = 3;

  var el = {
    panneau: document.getElementById('chat'),
    voile: CG.$('.cg-voile'),
    fil: document.getElementById('chat-fil'),
    nom: document.getElementById('chat-nom'),
    qui: document.getElementById('chat-qui'),
    signe: document.getElementById('chat-signe'),
    signeNom: document.getElementById('chat-signe-nom'),
    form: document.getElementById('chat-form'),
    texte: document.getElementById('chat-texte'),
    envoyer: document.getElementById('chat-envoyer'),
    joindre: document.getElementById('chat-joindre'),
    menu: document.getElementById('chat-joindre-menu'),
    fichiers: document.getElementById('chat-fichiers'),
    photo: document.getElementById('chat-photo'),
    joints: document.getElementById('chat-joints'),
    dictee: document.getElementById('chat-dictee'),
    journal: document.getElementById('chat-journal'),
    jTitre: document.getElementById('journal-titre'),
    jListe: document.getElementById('journal-liste')
  };
  if (!el.panneau) return;

  var etat = {
    ouvert: false,
    accueilli: false,
    enCours: false,
    conversation: null,
    lot: [],          /* fichiers du lot en cours d'envoi ou prêts, pas encore dans un dépôt */
    depots: [],       /* [{ id, cle, noms }] : dépôts créés depuis le dernier message, partent avec le prochain */
    lotPromesse: null,
    journal: [],
    suite: 0
  };

  /* ---------- petits outils ---------- */
  function heure() { return new Date().toTimeString().slice(0, 5); }
  function cle() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Array.from({ length: 4 }, function () { return Math.random().toString(36).slice(2, 10); }).join('-');
  }
  function taille(o) {
    if (o < 1024 * 1024) return Math.max(1, Math.round(o / 1024)) + ' Ko';
    if (o < Math.pow(1024, 3)) return (o / Math.pow(1024, 2)).toFixed(1).replace('.', ',') + ' Mo';
    return (o / Math.pow(1024, 3)).toFixed(1).replace('.', ',') + ' Go';
  }
  function nom() { return (el.nom.value || '').trim().slice(0, 80); }
  function memoriserNom() {
    try { if (nom()) localStorage.setItem(CLE_NOM, nom()); } catch (e) { /* stockage refusé */ }
  }
  /* le fil suit la réponse, sauf si la personne est remontée lire plus haut */
  var colle = true;
  function auBas(force) {
    if (force) colle = true;
    if (colle) el.fil.scrollTop = el.fil.scrollHeight;
  }
  /* texte de la réponse : échappé, puis **gras** seulement ; les retours à la ligne restent (pre-wrap) */
  function rendreTexte(t) {
    return CG.esc(t).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s+/gm, '');
  }
  function ico(chemin) { return '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true">' + chemin + '</svg>'; }

  /* ---------- fil ---------- */
  function bloc(qui, html, cls) {
    var m = document.createElement('div');
    m.className = 'cg-msg cg-msg--' + qui + (cls ? ' ' + cls : '');
    m.innerHTML = html || '';
    el.fil.appendChild(m);
    auBas(true);
    return m;
  }

  var SUGGESTIONS = ['Qui a acheté la seigneurie de Canecaude ?', 'Que sait-on de Bongenoult ?'];
  function accueillir() {
    if (etat.accueilli) return;
    etat.accueilli = true;
    bloc('site',
      '<p class="cg-msg-texte">Posez une question sur la famille, ou racontez ce que vous savez : un nom, une date, un lieu. ' +
      'Ce que vous apportez entre dans les fiches tout de suite, signé de votre nom, et chaque changement s’annule d’un appui.</p>' +
      '<div class="cg-sugg-liste">' + SUGGESTIONS.map(function (q) {
        return '<button type="button" class="ui-btn ui-btn--2 cg-sugg" data-q="' + CG.esc(q) + '">' + CG.esc(q) + '</button>';
      }).join('') + '</div>', 'cg-msg--accueil');
  }
  function retirerSuggestions() { CG.$$('.cg-sugg-liste', el.fil).forEach(function (s) { s.remove(); }); }

  /* ce que le chat consulte : une ligne discrète, des mots de tous les jours */
  var OUTILS = {
    chercher_personnes: 'les personnes', lire_personne: 'une fiche', lire_lieu: 'un lieu', lister_lieux: 'les lieux',
    lire_depot: 'votre document', mcp__depot__lire_fichier: 'votre document', lire_fichier: 'votre document',
    ajouter_personne: 'écrit une fiche', modifier_personne: 'écrit une fiche', ajouter_evenement: 'écrit un événement',
    ajouter_lieu: 'écrit un lieu', ajouter_residence: 'écrit un séjour'
  };
  function noterOutil(rep, nomOutil) {
    var mot = OUTILS[nomOutil] || 'les fiches';
    if (rep.outils.indexOf(mot) >= 0) return;
    rep.outils.push(mot);
    var lu = rep.outils.filter(function (m) { return m.indexOf('écrit') !== 0; });
    var ecrit = rep.outils.filter(function (m) { return m.indexOf('écrit') === 0; });
    var t = (lu.length ? 'Consulte ' + lu.join(', ') : '') + (lu.length && ecrit.length ? ' · ' : '') + (ecrit.length ? ecrit.join(', ').replace(/^é/, 'É') : '');
    rep.ligneOutils.hidden = false;
    rep.ligneOutils.textContent = t;
  }

  /* ---------- journal gardé pour la session ---------- */
  function sauverJournal() {
    try {
      var liste = etat.journal.map(function (e) {
        return { evt: e.evt, quand: e.quand, quandAnnule: e.quandAnnule, etat: e.etat === 'attente' ? 'ok' : e.etat };
      });
      sessionStorage.setItem(CLE_JOURNAL, JSON.stringify(liste.slice(0, 100)));
    } catch (x) { /* stockage refusé */ }
  }
  var restaure = false;
  function restaurerJournal() {
    if (restaure) return;
    restaure = true;
    var liste = [];
    try { liste = JSON.parse(sessionStorage.getItem(CLE_JOURNAL) || '[]'); } catch (x) { liste = []; }
    liste = (Array.isArray(liste) ? liste : []).filter(function (r) { return r && r.evt && Array.isArray(r.evt.logIds) && r.evt.jeton; });
    if (!liste.length) return;
    var m = bloc('site', '<p class="cg-msg-texte">Vos changements de cette session, toujours annulables :</p><div class="cg-msg-corps"></div>', 'cg-msg--note');
    var rep = { corps: m.querySelector('.cg-msg-corps') };
    liste.slice().reverse().forEach(function (r) {
      var entree = carteModif(rep, r.evt, r);
      if (r.etat === 'inactif') poserEtat(entree, 'inactif', 'Annulé à ' + (r.quandAnnule || r.quand) + ' : la fiche est revenue comme avant.');
    });
  }

  /* ---------- carte d'une modification ---------- */
  var CHAMPS = { prenom: 'prénom', nom: 'nom', sexe: 'sexe', vivant: 'vivant', notes: 'notes', variantes_nom: 'autres orthographes' };
  function lignesResume(resume) {
    return String(resume || '').split(' ; ').filter(Boolean).map(function (part) {
      var m = /^([A-ZÉÈ][a-zéèêà]+) : (.*)$/.exec(part);
      var verbe = m ? m[1] : 'Changé';
      var quoi = m ? m[2] : part;
      if (verbe === 'Modifié') quoi = quoi.replace(/\(([^)]*)\)\s*$/, function (_, c) {
        return '(' + c.split(', ').map(function (k) { return CHAMPS[k] || k; }).join(', ') + ')';
      });
      return { verbe: verbe, quoi: quoi };
    });
  }

  /* avant / après, si l'événement les porte (objets champ → texte) : une rangée par champ changé */
  function libelleChamp(k) { var t = CHAMPS[k] || String(k).replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); }
  function vide(v) { return v === undefined || v === null || v === ''; }
  function valeur(v) {
    var t = vide(v) ? 'rien' : v === true ? 'oui' : v === false ? 'non' : CG.esc(typeof v === 'object' ? JSON.stringify(v) : v);
    return '<span class="cg-aa-v' + (vide(v) ? ' est-vide' : '') + '">' + t + '</span>';
  }
  function avantApres(e, lignes) {
    var av = e.avant && typeof e.avant === 'object' ? e.avant : {};
    var ap = e.apres && typeof e.apres === 'object' ? e.apres : {};
    var champs = Object.keys(ap).concat(Object.keys(av).filter(function (k) { return !(k in ap); }));
    if (!champs.length) return '';
    var sujet = lignes[0] ? lignes[0].quoi.replace(/\s*\([^)]*\)\s*$/, '') : '';
    return (sujet ? '<p class="cg-aa-sujet">' + CG.esc(sujet) + '</p>' : '') +
      '<dl class="cg-aa">' + champs.map(function (k) {
        return '<div><dt>' + CG.esc(libelleChamp(k)) + '</dt>' +
          '<dd class="cg-aa-avant"><span class="cg-aa-cle">Avant</span>' + valeur(av[k]) + '</dd>' +
          '<dd class="cg-aa-apres"><span class="cg-aa-cle">Après</span>' + valeur(ap[k]) + '</dd></div>';
      }).join('') + '</dl>';
  }

  var ETATS = { ok: 'Enregistré', attente: 'Annulation…', inactif: 'Annulé', bloque: 'Pas annulé' };
  function carteModif(rep, e, ancien) {
    var id = 'modif-' + (++etat.suite);
    var lignes = lignesResume(e.resume);
    var c = document.createElement('div');
    c.className = 'cg-modif';
    c.id = id;
    c.tabIndex = -1;
    c.setAttribute('data-etat', 'ok');
    c.innerHTML =
      '<p class="cg-modif-tete"><span class="ui-voyant" aria-hidden="true"></span><span class="cg-modif-etat">' + ETATS.ok + '</span><span class="cg-modif-heure">' + heure() + '</span></p>' +
      (avantApres(e, lignes) || '<dl class="cg-modif-lignes">' + lignes.map(function (l) {
        return '<div><dt>' + CG.esc(l.verbe) + '</dt><dd>' + CG.esc(l.quoi) + '</dd></div>';
      }).join('') + '</dl>') +
      '<p class="cg-modif-fin" role="status"></p>' +
      '<div class="cg-modif-actions"><button type="button" class="ui-btn ui-btn--2" data-annuler>' + ico('<path d="M7.5 5.5L4 9l3.5 3.5"/><path d="M4 9h8a4 4 0 0 1 0 8H9"/>') + '<span>Annuler</span></button></div>';
    rep.corps.appendChild(c);
    var entree = { id: id, carte: c, evt: e, logIds: e.logIds, jeton: e.jeton, titre: lignes.map(function (l) { return l.verbe + ' : ' + l.quoi; }).join(' ; '), quand: ancien ? ancien.quand : heure(), etat: 'ok' };
    if (ancien) { c.querySelector('.cg-modif-heure').textContent = ancien.quand; entree.quandAnnule = ancien.quandAnnule; }
    etat.journal.unshift(entree);
    c.querySelector('[data-annuler]').addEventListener('click', function () { annuler(entree); });
    rendreJournal();
    sauverJournal();
    if (!ancien) { auBas(); rechargerBientot(); }
    return entree;
  }

  function poserEtat(entree, etatCarte, fin) {
    entree.etat = etatCarte;
    var c = entree.carte;
    c.setAttribute('data-etat', etatCarte);
    c.querySelector('.cg-modif-etat').textContent = ETATS[etatCarte];
    c.querySelector('.cg-modif-fin').textContent = fin || '';
    var b = c.querySelector('[data-annuler]');
    var actions = c.querySelector('.cg-modif-actions');
    if (etatCarte === 'inactif') { if (actions) actions.remove(); }
    else if (b) b.disabled = etatCarte === 'attente';
    rendreJournal();
    sauverJournal();
  }

  var RAISONS = {
    already_undone: 'C’était déjà annulé.',
    superseded: 'Quelqu’un a changé cette fiche depuis : ce changement ne s’annule plus d’ici.',
    introuvable: 'Ce changement est introuvable.',
    non_annulable: 'Ce changement ne peut pas être annulé ici.',
    dependances: 'D’autres changements en dépendent.'
  };
  function annuler(entree) {
    if (entree.etat === 'attente' || entree.etat === 'inactif') return;
    poserEtat(entree, 'attente');
    fetch('/api/journal/annuler', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ logIds: entree.logIds, jeton: entree.jeton, nom: nom() || undefined })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
    }).then(function (res) {
      var j = res.j || {};
      if (res.status === 200 && j.ok) {
        entree.quandAnnule = heure();
        poserEtat(entree, 'inactif', 'Annulé à ' + entree.quandAnnule + ' : la fiche est revenue comme avant.');
        rechargerBientot(true);
        return;
      }
      var raison = (res.status === 200 ? (j.message || RAISONS[j.raison]) : j.message) || 'L’annulation n’a pas abouti. Réessayez dans un moment.';
      poserEtat(entree, 'bloque', raison);
      if (j.raison === 'already_undone') { poserEtat(entree, 'inactif', raison); rechargerBientot(true); }
    }).catch(function () {
      poserEtat(entree, 'bloque', 'La connexion a coupé : rien n’a été annulé. Réessayez.');
    });
  }

  /* la page derrière le panneau se met à jour (une seule demande pour plusieurs changements rapprochés) */
  var minuteurDonnees = null;
  function rechargerBientot(vite) {
    clearTimeout(minuteurDonnees);
    minuteurDonnees = setTimeout(function () {
      CG.rechargerDonnees().catch(function () { /* la page garde ce qu'elle a */ });
    }, vite ? 0 : 250);
  }

  /* ---------- journal de la conversation ---------- */
  function rendreJournal() {
    var n = etat.journal.length;
    el.journal.hidden = n === 0;
    if (!n) return;
    var annules = etat.journal.filter(function (e) { return e.etat === 'inactif'; }).length;
    el.jTitre.textContent = n + (n > 1 ? ' changements' : ' changement') + (annules ? ', ' + annules + (annules > 1 ? ' annulés' : ' annulé') : '');
    el.jListe.innerHTML = etat.journal.map(function (e) {
      var etatJ = e.etat === 'attente' ? 'attente' : e.etat;
      var quand = e.etat === 'inactif' ? 'annulé à ' + (e.quandAnnule || e.quand) : (e.etat === 'bloque' ? 'pas annulé' : 'à ' + e.quand);
      return '<li class="ui-ligne" data-etat="' + etatJ + '"><span class="ui-voyant" aria-hidden="true"></span>' +
        '<button type="button" class="cg-journal-ligne" data-voir="' + e.id + '"><span class="ui-ligne-titre">' +
        (e.etat === 'inactif' ? '<s>' + CG.esc(e.titre) + '</s>' : CG.esc(e.titre)) + '<small>' + quand + '</small></span></button></li>';
    }).join('');
  }
  el.jListe.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-voir]');
    if (!b) return;
    var c = document.getElementById(b.getAttribute('data-voir'));
    if (!c) return;
    c.scrollIntoView({ block: 'center', behavior: CG.reduit() ? 'auto' : 'smooth' });
    c.focus({ preventScroll: true });
  });

  /* ---------- pièces jointes ---------- */
  function rendreJoints() {
    var tout = etat.lot.slice();
    el.joints.hidden = !tout.length && !etat.depots.length;
    var html = nomsDe(etat.depots).map(function (n) {
      return '<li class="cg-joint" data-etat="ok"><span class="ui-voyant" aria-hidden="true"></span><span class="cg-joint-nom">' + CG.esc(n) +
        '</span><span class="cg-joint-etat">Prêt</span></li>';
    }).join('');
    html += tout.map(function (f) {
      var e = f.etat === 'ok' ? 'ok' : f.etat === 'erreur' ? 'bloque' : 'attente';
      var dit = f.etat === 'ok' ? 'Envoyé' : f.etat === 'erreur' ? (f.refus || 'Pas envoyé') : f.pct + ' %';
      return '<li class="cg-joint" data-etat="' + e + '" data-id="' + f.id + '"><span class="ui-voyant" aria-hidden="true"></span>' +
        '<span class="cg-joint-nom">' + CG.esc(f.nom) + ' <small>' + taille(f.taille) + '</small></span>' +
        '<span class="cg-joint-etat">' + CG.esc(dit) + '</span>' +
        (f.etat === 'erreur' ? '<button type="button" class="ui-btn ui-btn--2 cg-joint-btn" data-reessayer-fichier="' + f.id + '">Réessayer</button>' : '') +
        (f.etat !== 'ok' ? '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-joint-btn" data-retirer="' + f.id + '" aria-label="Retirer ' + CG.esc(f.nom) + '">' + ico('<path d="M5 5l10 10M15 5L5 15"/>') + '</button>' : '') +
        '<span class="cg-joint-piste" aria-hidden="true"><i style="transform: scaleX(' + (f.pct / 100) + ')"></i></span></li>';
    }).join('');
    el.joints.innerHTML = html;
    majEnvoyer();
  }
  function nomsDe(depots) { return depots.reduce(function (t, d) { return t.concat(d.noms); }, []); }
  function fichierDe(id) { return etat.lot.filter(function (f) { return f.id === id; })[0]; }

  function ajouterFichier(blob, nomFichier) {
    if (!window.tus) {
      bloc('site', '<p class="cg-msg-texte">L’envoi de fichiers n’a pas pu se charger. Vous pouvez passer par <a href="/deposer">Déposer</a>.</p>', 'cg-msg--erreur');
      return;
    }
    /* un nouveau lot deviendra un dépôt de plus : trois au plus par message */
    if (!etat.lot.length && etat.depots.length >= DEPOTS_MAX) {
      bloc('site', '<p class="cg-msg-texte">Trois envois de documents au plus avec un même message. Envoyez d’abord votre message, puis joignez la suite.</p>', 'cg-msg--erreur');
      return;
    }
    var f = { id: ++etat.suite, nom: nomFichier, taille: blob.size, type: blob.type || 'application/octet-stream', pct: 0, etat: 'envoi' };
    etat.lot.push(f);
    f.fin = new Promise(function (resolve) {
      f.upload = new window.tus.Upload(blob, {
        endpoint: '/api/depot/fichiers',
        chunkSize: MORCEAU,
        retryDelays: [0, 1000, 3000, 5000, 10000],
        metadata: { filename: nomFichier, filetype: f.type },
        onProgress: function (fait, total) { f.pct = total ? Math.round(fait / total * 100) : 100; majJoint(f); },
        onSuccess: function () { f.pct = 100; f.etat = 'ok'; f.uploadId = (f.upload.url || '').split('/').pop(); rendreJoints(); resolve(); },
        onError: function (err) {
          var rep = err && err.originalResponse;
          f.refus = rep && rep.getStatus && rep.getStatus() === 413 ? 'Plus de place' : '';
          f.etat = 'erreur';
          rendreJoints();
          resolve();
        }
      });
      f.upload.start();
    });
    rendreJoints();
    surveillerLot();
  }
  /* barre de progression : seule la piste bouge, pas toute la liste */
  function majJoint(f) {
    var li = el.joints.querySelector('[data-id="' + f.id + '"]');
    if (!li) return rendreJoints();
    li.querySelector('.cg-joint-piste i').style.transform = 'scaleX(' + (f.pct / 100) + ')';
    li.querySelector('.cg-joint-etat').textContent = f.pct + ' %';
  }

  /* Quand tout le lot est arrivé : il devient un dépôt (il reste dans la boîte d'Oscar, même si le chat ne répond pas). */
  function surveillerLot() {
    var p = etat.lotPromesse = Promise.all(etat.lot.map(function (f) { return f.fin; })).then(function () {
      if (p !== etat.lotPromesse) return etat.lotPromesse;
      return creerDepot();
    });
    return p;
  }
  function creerDepot() {
    var prets = etat.lot.filter(function (f) { return f.etat === 'ok'; });
    if (!prets.length || etat.lot.some(function (f) { return f.etat !== 'ok'; })) return Promise.resolve();
    var c = cle();
    memoriserNom();
    return fetch('/api/depot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        cle: c, nom: nom() || 'Anonyme', note: (el.texte.value || '').trim().slice(0, 4000) || 'Joint au chat',
        fichiers: prets.map(function (f) { return { uploadId: f.uploadId, nomFichier: f.nom, taille: f.taille, type: f.type }; })
      })
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (j) {
      etat.lot = etat.lot.filter(function (f) { return prets.indexOf(f) < 0; });
      etat.depots.push({ id: j.id, cle: c, noms: prets.map(function (f) { return f.nom; }) });
      bloc('site', '<p class="cg-msg-texte">' + (prets.length > 1 ? 'Bien reçu : ' + prets.length + ' fichiers. Ils partent' : 'Bien reçu : ' + CG.esc(prets[0].nom) + '. Il part') +
        ' avec votre prochain message ; dites-moi ce que c’est, ou ce que vous voulez en faire.</p>', 'cg-msg--note');
      rendreJoints();
    }).catch(function () {
      prets.forEach(function (f) { f.etat = 'erreur'; f.refus = 'Pas arrivé'; });
      rendreJoints();
    });
  }

  el.joints.addEventListener('click', function (ev) {
    var r = ev.target.closest('[data-retirer]');
    if (r) {
      var f = fichierDe(+r.getAttribute('data-retirer'));
      if (f) {
        try { f.upload.abort(true); } catch (e) { /* déjà fini */ }
        etat.lot = etat.lot.filter(function (x) { return x !== f; });
        rendreJoints();
        surveillerLot();
        el.texte.focus();
      }
      return;
    }
    var a = ev.target.closest('[data-reessayer-fichier]');
    if (a) {
      var g = fichierDe(+a.getAttribute('data-reessayer-fichier'));
      if (!g) return;
      g.refus = '';
      if (g.uploadId) { g.etat = 'ok'; rendreJoints(); surveillerLot(); return; }  /* le fichier est là, c'est le dépôt qui a manqué */
      g.etat = 'envoi';
      g.fin = new Promise(function (resolve) {
        var u = g.upload;
        u.options.onSuccess = function () { g.pct = 100; g.etat = 'ok'; g.uploadId = (u.url || '').split('/').pop(); rendreJoints(); resolve(); };
        u.options.onError = function () { g.etat = 'erreur'; rendreJoints(); resolve(); };
        u.start();
      });
      rendreJoints();
      surveillerLot();
    }
  });

  /* menu « Joindre » : deux choix, fichiers ou photo */
  function menu(ouvrir) {
    el.menu.hidden = !ouvrir;
    el.joindre.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) el.menu.querySelector('button').focus();
  }
  el.joindre.addEventListener('click', function () { menu(el.menu.hidden); });
  el.menu.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-joindre]');
    if (!b) return;
    menu(false);
    (b.getAttribute('data-joindre') === 'photo' ? el.photo : el.fichiers).click();
  });
  el.menu.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); menu(false); el.joindre.focus(); }
  });
  document.addEventListener('click', function (ev) {
    if (!el.menu.hidden && !ev.target.closest('.cg-joindre')) menu(false);
  });
  [el.fichiers, el.photo].forEach(function (input) {
    input.addEventListener('change', function () {
      Array.prototype.forEach.call(input.files || [], function (f) { ajouterFichier(f, f.name); });
      input.value = '';
      el.texte.focus();
    });
  });
  /* glisser un fichier sur le panneau (bureau) */
  el.panneau.addEventListener('dragover', function (ev) { if (ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types, 'Files') >= 0) ev.preventDefault(); });
  el.panneau.addEventListener('drop', function (ev) {
    if (!ev.dataTransfer || !ev.dataTransfer.files.length) return;
    ev.preventDefault();
    Array.prototype.forEach.call(ev.dataTransfer.files, function (f) { ajouterFichier(f, f.name); });
  });

  /* ---------- envoyer, recevoir le flux ---------- */
  function majEnvoyer() {
    el.envoyer.disabled = etat.enCours;
    el.envoyer.textContent = etat.enCours ? 'Réponse…' : 'Envoyer';
    el.envoyer.setAttribute('aria-busy', String(etat.enCours));
  }

  function nouvelleReponse() {
    var m = bloc('site', '<p class="cg-outils" hidden></p><div class="cg-msg-corps"><p class="cg-msg-texte"></p><div class="cg-msg-attente" aria-label="Réponse en préparation"><span class="ui-skel"></span><span class="ui-skel"></span></div></div>');
    m.setAttribute('aria-busy', 'true');
    return { el: m, ligneOutils: m.querySelector('.cg-outils'), corps: m.querySelector('.cg-msg-corps'), texteEl: m.querySelector('.cg-msg-texte'), texte: '', outils: [], attente: m.querySelector('.cg-msg-attente') };
  }
  function finAttente(rep) {
    if (rep.attente) { rep.attente.remove(); rep.attente = null; }
  }
  /* un nouveau paragraphe de texte après une carte : la réponse continue sous la carte */
  function ecrire(rep, delta) {
    finAttente(rep);
    var dernier = rep.corps.lastElementChild;
    if (!dernier || !dernier.classList.contains('cg-msg-texte')) {
      rep.texteEl = document.createElement('p');
      rep.texteEl.className = 'cg-msg-texte';
      rep.texteEl._t = '';
      rep.corps.appendChild(rep.texteEl);
    }
    rep.texteEl._t = (rep.texteEl._t || '') + delta;
    rep.texte += delta;
    rep.texteEl.innerHTML = rendreTexte(rep.texteEl._t.replace(/^\s+/, ''));
    auBas();
  }

  function probleme(rep, html, opts) {
    opts = opts || {};
    finAttente(rep);
    rep.el.removeAttribute('aria-busy');
    if (!rep.texte) CG.$$('.cg-msg-texte', rep.corps).forEach(function (p) { if (!p.textContent) p.remove(); });
    var p = document.createElement('div');
    p.className = 'cg-msg-probleme';
    p.setAttribute('role', 'alert');
    p.innerHTML = '<span class="ui-voyant" aria-hidden="true"></span><div><p>' + html + '</p>' +
      (opts.reessayer ? '<div class="ui-actions"><button type="button" class="ui-btn ui-btn--2" data-reessayer>' + ico('<path d="M15.5 8A6 6 0 1 0 16 12"/><path d="M16 3.5V8h-4.5"/>') + '<span>Réessayer</span></button></div>' : '') +
      (opts.deposer ? '<div class="ui-actions">' +
        /* un seul bouton : le texte tapé part tel quel s'il y en a un, sinon la page de dépôt */
        (opts.note ? '<button type="button" class="ui-btn ui-btn--2" data-note-depot>' + ico('<path d="M10 14V4M6 8l4-4 4 4M4 16h12"/>') + '<span>Envoyer comme dépôt</span></button>'
          : '<a class="ui-btn ui-btn--2" href="/deposer">' + ico('<path d="M10 14V4M6 8l4-4 4 4M4 16h12"/>') + '<span>Déposer</span></a>') + '</div>' : '') +
      '</div>';
    /* le même avis ne s'empile pas : un nouvel essai remplace le précédent */
    if (opts.panne) {
      CG.$$('[data-panne]').forEach(function (m) { if (m !== rep.el) m.remove(); });
      rep.el.setAttribute('data-panne', '');
    }
    rep.el.appendChild(p);
    rep.el.classList.add('est-probleme');
    var bn = p.querySelector('[data-note-depot]');
    if (bn) bn.addEventListener('click', function () { deposerNote(p, bn, opts.note); });
    if (opts.reessayer) p.querySelector('[data-reessayer]').addEventListener('click', function () {
      p.querySelector('.ui-actions').remove();
      envoyer(opts.reessayer.message, { depots: opts.reessayer.depots, relance: true });
    });
    auBas(true);
  }

  /* le texte tapé part comme dépôt (nom + note) : Oscar le lit, rien n'est perdu */
  function deposerNote(zone, bouton, texteNote) {
    bouton.disabled = true;
    memoriserNom();
    fetch('/api/depot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cle: cle(), nom: nom() || 'Anonyme', note: texteNote, fichiers: [] })
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      if (el.texte.value.trim() === texteNote.trim()) { el.texte.value = ''; ajusterTexte(); }
      var a = zone.querySelector('.ui-actions');
      if (a) a.remove();
      var ok = document.createElement('p');
      ok.setAttribute('role', 'status');
      ok.textContent = 'Bien reçu : on le lira.';
      zone.querySelector('div').appendChild(ok);
    }).catch(function () {
      bouton.disabled = false;
      var a = zone.querySelector('.ui-actions');
      if (a && !a.querySelector('.cg-echec')) {
        var t = document.createElement('small');
        t.className = 'cg-echec';
        t.textContent = 'Le dépôt n’est pas parti. Réessayez.';
        a.appendChild(t);
      }
    });
  }

  function lireFlux(r, rep, demande) {
    var lecteur = r.body.getReader();
    var dec = new TextDecoder();
    var tampon = '';
    var fini = false;
    function traiter(bloc) {
      var type = 'message', data = '';
      bloc.split('\n').forEach(function (l) {
        if (l.indexOf('event:') === 0) type = l.slice(6).trim();
        else if (l.indexOf('data:') === 0) data += l.slice(5).trim();
      });
      if (!data) return;
      var e;
      try { e = JSON.parse(data); } catch (x) { return; }
      type = e.type || type;
      if (type === 'texte') ecrire(rep, e.delta || '');
      else if (type === 'outil') noterOutil(rep, String(e.nom || ''));
      else if (type === 'modification') { finAttente(rep); carteModif(rep, e); }
      else if (type === 'note') {
        var n = document.createElement('p');
        n.className = 'cg-msg-note';
        n.textContent = e.message || '';
        rep.corps.appendChild(n);
      } else if (type === 'fin') {
        fini = true;
        if (e.conversation) etat.conversation = e.conversation;
      } else if (type === 'erreur') {
        fini = true;
        rep.erreur = true;
        probleme(rep, CG.esc(e.message || 'Le chat ne répond pas pour le moment.'), { reessayer: demande });
      }
    }
    function pas() {
      return lecteur.read().then(function (res) {
        if (res.value) {
          tampon += dec.decode(res.value, { stream: true });
          var i;
          while ((i = tampon.indexOf('\n\n')) >= 0) { traiter(tampon.slice(0, i)); tampon = tampon.slice(i + 2); }
        }
        if (res.done) {
          if (tampon.trim()) traiter(tampon);
          return fini;
        }
        return pas();
      });
    }
    return pas().then(function (ok) {
      if (!ok) coupure(rep, demande);
      else if (!rep.erreur) { finAttente(rep); rep.el.removeAttribute('aria-busy'); if (!rep.texte && !rep.corps.querySelector('.cg-modif, .cg-msg-note')) ecrire(rep, 'C’est fait.'); }
    }, function () { coupure(rep, demande); });
  }
  function coupure(rep, demande) {
    probleme(rep, rep.texte ? 'La réponse s’est coupée en route. Ce qui précède est bien arrivé.' : 'La connexion a coupé avant la réponse.', { reessayer: demande });
  }

  function envoyer(texte, opts) {
    opts = opts || {};
    texte = (texte || '').trim();
    if (etat.enCours) return;
    var attendre = etat.lot.length ? (etat.lotPromesse || Promise.resolve()) : Promise.resolve();
    if (!texte && !etat.depots.length && !etat.lot.length) { el.texte.focus(); return; }
    retirerSuggestions();
    memoriserNom();
    etat.enCours = true;
    majEnvoyer();
    if (!opts.relance) {
      el.texte.value = '';
      ajusterTexte();
    }
    var monBloc = opts.relance ? null : bloc('moi', '<p class="cg-msg-texte">' + rendreTexte(texte || 'Je vous envoie ce document.') + '</p>');
    var rep = nouvelleReponse();

    attendre.then(function () {
      if (etat.lot.some(function (f) { return f.etat !== 'ok'; })) {
        etat.enCours = false; majEnvoyer();
        rep.el.remove();
        if (monBloc) { monBloc.remove(); el.texte.value = texte; ajusterTexte(); }
        bloc('site', '<p class="cg-msg-texte">Un fichier n’est pas parti. Réessayez-le ou retirez-le, puis envoyez de nouveau.</p>', 'cg-msg--erreur');
        return;
      }
      var depots = opts.depots || etat.depots.slice(0, DEPOTS_MAX);
      if (depots.length && monBloc) {
        var j = document.createElement('p');
        j.className = 'cg-msg-joint';
        j.innerHTML = ico('<path d="M13.5 7.5l-5.6 5.6a1.8 1.8 0 0 1-2.5-2.5l6-6a3.2 3.2 0 0 1 4.5 4.5l-6.2 6.2a4.6 4.6 0 0 1-6.5-6.5L8.5 3.5"/>') + '<span>' + CG.esc(nomsDe(depots).join(', ')) + '</span>';
        monBloc.appendChild(j);
      }
      /* ce qui part avec ce message quitte la liste ; une relance garde ce qui a été joint depuis */
      etat.depots = etat.depots.filter(function (d) { return depots.indexOf(d) < 0; });
      rendreJoints();
      var message = texte || 'Je vous envoie ce document.';
      var demande = { message: message, depots: depots };
      var corps = { message: message, nom: nom() || undefined, conversation: etat.conversation || undefined };
      if (depots.length) corps.depots = depots.map(function (d) { return { id: d.id, cle: d.cle }; });
      return fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) }).then(function (r) {
        var type = r.headers.get('content-type') || '';
        if (r.ok && type.indexOf('text/event-stream') >= 0 && r.body) return lireFlux(r, rep, demande);
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 503 && (j.erreur === 'non_branche' || j.erreur === 'pause' || j.erreur === 'plafond')) {
            /* rien ne se perd : le texte revient dans le champ, et il peut partir comme dépôt */
            var brut = texte || '';
            if (monBloc && brut) { monBloc.remove(); el.texte.value = brut; ajusterTexte(); }
            var dit = j.erreur === 'non_branche' ? 'Le chat n’est pas encore branché. ' : CG.esc(j.message || 'Le chat est en pause.') + ' ';
            probleme(rep, dit + (depots.length ? 'Vos documents sont bien arrivés : on les lira. ' : '') + 'En attendant, vous pouvez déposer ce que vous savez : on le range avec le reste.',
              { deposer: true, note: brut || null, panne: true });
          }
          else if (r.status === 429 && j.erreur === 'limite')
            probleme(rep, CG.esc(j.message || 'Beaucoup de messages en peu de temps, réessayez dans un moment.'), { reessayer: demande });
          else if (r.status === 401)
            probleme(rep, 'La page a besoin d’être rechargée pour continuer.');
          else
            probleme(rep, CG.esc(j.message || 'Le chat ne répond pas pour le moment, réessayez dans un moment.'), { reessayer: demande });
        });
      }, function () { coupure(rep, demande); });
    }).then(function () {
      etat.enCours = false;
      majEnvoyer();
    }, function () {
      etat.enCours = false;
      majEnvoyer();
    });
  }

  function ajusterTexte() {
    el.texte.style.height = 'auto';
    el.texte.style.height = Math.min(el.texte.scrollHeight + 2, window.innerHeight * 0.3) + 'px';
  }
  el.texte.addEventListener('input', ajusterTexte);
  el.form.addEventListener('submit', function (e) { e.preventDefault(); envoyer(el.texte.value); });
  el.texte.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !CG.mobile()) { e.preventDefault(); envoyer(el.texte.value); }
  });
  el.fil.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]');
    if (q) envoyer(q.getAttribute('data-q'));
  });
  /* la signature : repliée sur une ligne dans l'en-tête, un appui la déplie */
  function majSigne() {
    var n = nom();
    el.signeNom.textContent = n || 'Votre nom';
    el.signe.classList.toggle('est-signe', !!n);
    el.signe.setAttribute('aria-label', n ? 'Signé ' + n + ', changer le nom' : 'Indiquer votre nom');
  }
  function deplierNom(ouvrir) {
    el.qui.hidden = !ouvrir;
    el.signe.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) el.nom.focus();
  }
  el.signe.addEventListener('click', function () { deplierNom(el.qui.hidden); });
  el.nom.addEventListener('input', majSigne);
  el.nom.addEventListener('change', memoriserNom);
  el.nom.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      memoriserNom();
      deplierNom(false);
      el.signe.focus();
    }
  });
  el.fil.addEventListener('scroll', function () {
    colle = el.fil.scrollHeight - el.fil.scrollTop - el.fil.clientHeight < 48;
  }, { passive: true });

  /* ---------- dictée (si le navigateur sait faire) ---------- */
  var Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Reco) {
    el.dictee.hidden = false;
    var reco = null, base = '';
    el.dictee.addEventListener('click', function () {
      if (reco) { reco.stop(); return; }
      reco = new Reco();
      reco.lang = 'fr-FR';
      reco.interimResults = true;
      reco.continuous = true;
      base = el.texte.value ? el.texte.value.replace(/\s*$/, ' ') : '';
      reco.onresult = function (ev) {
        var t = '';
        for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
        el.texte.value = base + t;
        ajusterTexte();
      };
      reco.onend = reco.onerror = function () {
        reco = null;
        el.dictee.setAttribute('aria-pressed', 'false');
        el.dictee.setAttribute('aria-label', 'Dicter');
        el.dictee.classList.remove('est-ecoute');
        el.texte.focus();
      };
      try {
        reco.start();
        el.dictee.setAttribute('aria-pressed', 'true');
        el.dictee.setAttribute('aria-label', 'Arrêter la dictée');
        el.dictee.classList.add('est-ecoute');
      } catch (e) { reco = null; }
    });
  }

  /* ---------- ouvrir, fermer : modal, focus gardé dans le panneau ---------- */
  var dehors = [];
  function ouvrir() {
    accueillir();
    restaurerJournal();
    if (etat.ouvert) { el.texte.focus(); return; }
    etat.ouvert = true;
    if (!el.nom.value) { try { el.nom.value = localStorage.getItem(CLE_NOM) || ''; } catch (e) { /* stockage refusé */ } }
    majSigne();
    CG.fermerBulle && CG.fermerBulle();
    dehors = Array.prototype.filter.call(document.body.children, function (n) {
      return n !== el.panneau && n !== el.voile && n.tagName !== 'SCRIPT' && !n.hasAttribute('inert');
    });
    dehors.forEach(function (n) { n.setAttribute('inert', ''); });
    el.panneau.removeAttribute('inert');
    el.panneau.setAttribute('aria-hidden', 'false');
    el.voile.hidden = false;
    document.body.classList.add('chat-ouvert');
    requestAnimationFrame(function () { el.panneau.classList.add('est-ouvert'); el.voile.classList.add('est-ouvert'); });
    CG.$$('[data-chat-ouvrir]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { el.texte.focus({ preventScroll: true }); }, CG.reduit() ? 0 : 60);
  }
  function fermer() {
    if (!etat.ouvert) return;
    etat.ouvert = false;
    menu(false);
    el.panneau.classList.remove('est-ouvert');
    el.voile.classList.remove('est-ouvert');
    el.panneau.setAttribute('aria-hidden', 'true');
    el.panneau.setAttribute('inert', '');
    dehors.forEach(function (n) { n.removeAttribute('inert'); });
    dehors = [];
    document.body.classList.remove('chat-ouvert');
    var b = CG.$('.cg-demander-btn');
    CG.$$('[data-chat-ouvrir]').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
    if (b) b.focus({ preventScroll: true });
    setTimeout(function () { if (!etat.ouvert) el.voile.hidden = true; }, CG.reduit() ? 0 : CG.jetonMs('--cg-d-panneau'));
  }
  /* ouvre le panneau avec un début de message (« Modifier » d'un paragraphe de récit) : la personne écrit la suite */
  function preparer(debut) {
    ouvrir();
    el.texte.value = debut;
    ajusterTexte();
    setTimeout(function () {
      el.texte.focus({ preventScroll: true });
      el.texte.setSelectionRange(el.texte.value.length, el.texte.value.length);
    }, CG.reduit() ? 0 : 80);
  }
  CG.chat = { ouvrir: ouvrir, fermer: fermer, preparer: preparer };

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-chat-ouvrir]')) { e.preventDefault(); ouvrir(); return; }
    if (e.target.closest('[data-chat-fermer]')) fermer();
  });
  /* un lien suivi depuis le panneau : on referme pour montrer la page */
  el.fil.addEventListener('click', function (e) {
    if (e.target.closest('a[href^="#/"]')) setTimeout(fermer, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (!etat.ouvert) return;
    if (e.key === 'Escape') {
      if (!el.menu.hidden) { menu(false); el.joindre.focus(); return; }
      e.preventDefault();
      fermer();
      return;
    }
    if (e.key !== 'Tab') return;
    var f = CG.$$('button, [href], input, textarea, select, summary, [tabindex]:not([tabindex="-1"])', el.panneau).filter(function (n) {
      return !n.disabled && !n.hidden && n.offsetParent !== null;
    });
    if (!f.length) return;
    var premier = f[0], dernier = f[f.length - 1];
    if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
  });
  /* retour du réseau : les envois en pause repartent */
  window.addEventListener('online', function () { etat.lot.forEach(function (f) { if (f.etat === 'envoi') f.upload.start(); }); });

  try { el.nom.value = localStorage.getItem(CLE_NOM) || ''; } catch (e) { /* stockage refusé */ }
  majSigne();
  majEnvoyer();
  /* Au téléphone, le clavier recouvre le bas de l'écran sans réduire la page : le panneau prend la hauteur
     de ce qui reste visible (visualViewport), pour que le champ où l'on écrit reste au-dessus du clavier. */
  var vv = window.visualViewport;
  if (vv) {
    var racine = document.documentElement;
    var ajuster = function () {
      racine.style.setProperty('--cg-vv-h', vv.height + 'px');
      racine.style.setProperty('--cg-vv-haut', vv.offsetTop + 'px');
      if (document.activeElement === el.texte) el.fil.scrollTop = el.fil.scrollHeight;
    };
    vv.addEventListener('resize', ajuster);
    vv.addEventListener('scroll', ajuster);
    ajuster();
  }
  /* « Demander » depuis une autre page du site (la page de dépôt) rouvre la maquette avec le panneau ouvert */
  if (/[?&]demander=1(&|$)/.test(location.search)) setTimeout(ouvrir, 300);
})();
