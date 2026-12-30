/* La recherche de toute la famille (#/recherche) : un bouton la lance, le serveur cherche sur le web (/api/recherche)
   et cette page montre ce qu'il ouvre et ce qu'il trouve. Elle continue si l'on quitte la page.
   Existant : maquette/js/chat-vrai.js, maquette/js/homonymes.js — le chat répond à une question ; ici on suit un travail long. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var RYTHME = 2500, API = '/api/recherche';
  var ouverts = { cherche: 'Cherche', lit: 'Lit' };
  var V = null;            /* la page affichée : { root, hote, minuteur, html } */
  var dernier = null;      /* dernière réponse du serveur */
  var brouillon = '';      /* ce que la personne a écrit, gardé si la page se redessine */
  var charge = '';         /* recherche dont les ajouts sont déjà dans les données de la page */
  var probleme = '';       /* message montré sous le bouton ; il reste jusqu'au prochain geste */
  var muet = false;        /* vrai si ce message vient seulement d'un serveur qui ne répondait pas */
  var arret = '';          /* recherche qu'on vient d'arrêter : le serveur finit son étape */
  var retrait = '';        /* recherche dont le retrait attend un second appui */

  function appeler(methode, corps, suite) {
    return fetch(API + (suite || ''), { method: methode, cache: 'no-store', headers: corps ? { 'content-type': 'application/json' } : {}, body: corps ? JSON.stringify(corps) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok && r.status !== 409) throw new Error(j.message || ''); return j; }); });
  }
  function dire(e) { probleme = (e && e.message && !/fetch|network|load/i.test(e.message)) ? e.message : 'La recherche ne répond pas. Réessayez dans un moment.'; }
  function enMarche() { return !!(dernier && dernier.recherche && dernier.recherche.etat === 'en_cours'); }

  /** Lance la recherche et montre sa page. Sans personne dans l'arbre ni texte, il faut d'abord un nom. */
  CG.lancerRecherche = function (texte) {
    probleme = retrait = '';
    if (!D.persons.length && !texte) { location.hash = '#/recherche'; return Promise.resolve(); }
    return appeler('POST', { texte: texte || '' }).then(function (j) { if (j.recherche) { dernier = j; brouillon = ''; } }, dire).then(function () {
      if (!V) { location.hash = '#/recherche'; return; }
      V.html = null;
      peindre();
      suivre();
      var h = V.hote.querySelector('h1');
      h.focus({ preventScroll: true });
      h.scrollIntoView({ block: 'nearest' });
    });
  };
  /** Le bouton de l'accueil et du chat. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-recherche]');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault();
    var fermer = b.closest('#chat') && document.querySelector('#chat [data-chat-fermer]');
    if (fermer) fermer.click();
    if (b.hasAttribute('data-en-cours')) { location.hash = '#/recherche'; return; }
    b.setAttribute('aria-disabled', 'true');
    CG.lancerRecherche('').then(function () { b.removeAttribute('aria-disabled'); });
  });
  /** Si une recherche tourne déjà, le bouton de l'accueil y mène au lieu d'en lancer une. */
  CG.signalerRecherche = function (root) {
    var b = root.querySelector('[data-recherche]');
    if (!b) return;
    appeler('GET').then(function (j) {
      if (!('recherche' in j)) return;
      dernier = j;
      if (enMarche()) { b.setAttribute('data-en-cours', ''); b.textContent = 'Voir la recherche en cours'; }
    }).catch(function () { /* sans serveur, le bouton garde son texte */ });
  };
  window.addEventListener('hashchange', function () { if (!/^#\/recherche/.test(location.hash)) probleme = retrait = ''; });

  function n(x, un, plusieurs) { return x + ' ' + (x > 1 ? plusieurs : un); }
  function lien(l, texte) { return '<a href="' + CG.esc(l.adresse) + '" target="_blank" rel="noopener noreferrer nofollow">' + texte + '</a>'; }
  function site(l) { try { return new URL(l.adresse).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function sure(l) { return l.adresse && /^https?:/i.test(l.adresse); }
  function fiche(l) { return '#/personne/' + encodeURIComponent(l.personne) + (l.fait ? '/' + encodeURIComponent(l.fait) : ''); }

  function ligne(l, seule) {
    var qui = l.personne && CG.personne(l.personne);
    var t = CG.esc(l.texte);
    if (ouverts[l.genre]) return '<li class="cg-rech-pas"><span class="ui-label">' + ouverts[l.genre] + '</span><span>' + (sure(l) ? lien(l, t) : t) + '</span></li>';
    var noms = { personne: 'Une personne', fait: 'Un fait', piste: 'À ouvrir soi-même' };
    return '<li class="cg-rech-trouve" data-genre="' + l.genre + '">' + (seule ? '' : '<span class="ui-label">' + (noms[l.genre] || '') + '</span>') +
      '<span class="cg-rech-texte">' + (qui ? '<a href="' + fiche(l) + '">' + t + '</a>' : t) + '</span>' +
      (sure(l) ? '<span class="ui-meta">' + lien(l, CG.esc(site(l))) + '</span>' : '') + '</li>';
  }
  function liste(ls, seule) { return '<ol class="cg-rech-liste"' + (seule ? ' data-seule' : '') + '>' + ls.map(function (l) { return ligne(l, seule); }).join('') + '</ol>'; }
  function bloc(titre, ls, seule) { return ls.length ? '<section class="ui-section"><div class="ui-section-tete"><h2>' + titre + '</h2><span class="ui-meta">' + ls.length + '</span></div>' + liste(ls, seule) + '</section>' : ''; }

  function formulaire(encore) {
    var vide = !D.persons.length, bloque = dernier && !dernier.possible;
    return '<form class="cg-rech-form"><button type="submit" class="ui-btn"' + (bloque ? ' disabled' : '') + '>' + (encore ? 'Chercher encore' : 'Lancer la recherche') + '</button>' +
      '<p class="ui-aide" role="status"' + (probleme ? ' data-probleme' : '') + '>' + CG.esc(probleme || (bloque ? dernier.message || '' : '')) + '</p>' +
      '<details class="cg-rech-savoir"' + (vide || brouillon ? ' open' : '') + '><summary>' + (vide ? 'Par qui commencer ?' : 'Ajouter ce que vous savez déjà') + '</summary>' +
      '<div class="ui-champ"><label class="ui-label" for="rech-texte">Un nom, une date, un lieu' + (vide ? '' : ' (facultatif)') + '</label>' +
      '<textarea class="ui-input" id="rech-texte" rows="4" maxlength="4000">' + CG.esc(brouillon) + '</textarea></div></details></form>';
  }

  function tete(titre, texte, dessous) {
    return '<header class="cg-fiche-tete"><h1 class="cg-display cg-display--fiche" tabindex="-1">' + titre + '</h1>' + (texte ? '<p class="cg-lecture">' + texte + '</p>' : '') + (dessous || '') + '</header>';
  }

  function repos() {
    return tete('Chercher toute la famille', 'La recherche part de l’arbre. Elle cherche chacun sur le web\u00a0: registres, livres anciens, inventaires, journaux. Ce qu’elle trouve entre dans les fiches, avec sa source.', formulaire());
  }
  function enCours(r) {
    var c = r.compte, trouve = r.lignes.filter(function (l) { return !ouverts[l.genre]; }).reverse();
    var pas = r.lignes.filter(function (l) { return ouverts[l.genre]; }).slice(-4).reverse();
    return tete('La recherche est en cours', 'Elle prend plusieurs minutes et continue même si vous quittez la page.',
      '<p class="cg-rech-compte" role="status">' +
        ([c.personnes ? n(c.personnes, 'personne', 'personnes') : '', c.faits ? n(c.faits, 'fait', 'faits') : ''].filter(Boolean).join(' et ') || 'Rien encore') + (c.pages ? ', ' + n(c.pages, 'page lue', 'pages lues') : '') + '</p>' +
      '<button type="button" class="ui-btn ui-btn--2" data-arreter' + (arret === r.id ? ' aria-disabled="true">Elle s’arrête…' : '>Arrêter') + '</button>') +
      '<section class="ui-section cg-rech-vif"><div class="ui-section-tete"><h2>En ce moment</h2></div>' + (pas.length ? liste(pas) : '<p class="cg-lecture">Elle relit l’arbre.</p>') + '</section>' +
      bloc('Trouvé', trouve);
  }
  function finie(r) {
    var c = r.compte, total = c.personnes + c.faits;
    var de = function (g) { return r.lignes.filter(function (l) { return l.genre === g; }); };
    var titre = r.retiree ? 'Les ajouts sont retirés' : !total ? 'Rien de nouveau cette fois' :
      [c.personnes ? n(c.personnes, 'personne', 'personnes') : '', c.faits ? n(c.faits, 'fait', 'faits') : ''].filter(Boolean).join(' et ') + (total > 1 ? ' trouvés' : c.faits ? ' trouvé' : ' trouvée');
    if (c.personnes > 1 && !c.faits) titre = titre.replace('trouvés', 'trouvées');
    var texte = r.bilan ? CG.esc(r.bilan) : r.retiree ? 'Les fiches sont comme avant cette recherche.' : r.etat === 'arretee' ? 'La recherche a été arrêtée.' + (total ? ' Ce qu’elle avait trouvé est gardé.' : '') : '';
    if (r.etat === 'echec' && r.message) texte = CG.esc(r.message) + (r.bilan ? ' ' + CG.esc(r.bilan) : '');
    return tete(titre, texte, (total ? '<p class="cg-petit">Ces ajouts restent marqués «\u00a0non vérifié\u00a0» tant que personne n’a relu leur source.</p>' : '') + formulaire(true)) +
      bloc(c.personnes > 1 ? 'Personnes ajoutées' : 'Personne ajoutée', de('personne'), true) + bloc(c.faits > 1 ? 'Faits ajoutés' : 'Fait ajouté', de('fait'), true) + bloc('À ouvrir soi-même', de('piste'), true) +
      (total ? '<p class="cg-rech-retrait"><button type="button" class="ui-btn ui-btn--2" data-retirer>' + (retrait === r.id ? 'Confirmer le retrait' : 'Retirer ces ajouts') + '</button></p>' : '');
  }

  /* comment retrouver, une fois la page redessinée, l'élément qui a le focus */
  var focus = '';
  function ouFocus() {
    var a = document.activeElement;
    if (!V || !a || !V.hote.contains(a)) return '';
    if (a.id) return '#' + a.id;
    if (a.hasAttribute('href')) return 'a[href="' + CSS.escape(a.getAttribute('href')) + '"]';
    return ['[data-arreter]', '[data-retirer]', '[type="submit"]', 'summary'].find(function (s) { return a.matches(s); }) || 'h1';
  }
  /* ne redessine que ce qui a changé, et rend le focus à ce qui l'avait */
  function peindre() {
    if (!V) return;
    var r = dernier && dernier.recherche, html = !r ? repos() : r.etat === 'en_cours' ? enCours(r) : finie(r);
    if (html === V.html) return;
    var voulu = ouFocus() || focus, y = window.scrollY;
    focus = '';
    V.html = html;
    V.hote.innerHTML = html;
    if (voulu) (V.hote.querySelector(voulu) || V.hote.querySelector('h1')).focus({ preventScroll: true });
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  function suivre() {
    if (!V) return;
    clearTimeout(V.minuteur);
    var r = dernier && dernier.recherche;
    if (enMarche()) { V.minuteur = setTimeout(prendre, RYTHME); return; }
    /* finie : les fiches de la page prennent les ajouts (elle se redessine alors avec ses liens) */
    if (r && charge !== r.id + r.etat + !!r.retiree) { charge = r.id + r.etat + !!r.retiree; CG.rechargerDonnees().catch(function () { /* la page reste lisible */ }); }
  }
  function prendre() {
    var v = V;
    return appeler('GET').then(function (j) {
      dernier = j;
      if (muet) { probleme = ''; muet = false; }
    }, function (e) { if (!dernier) { dire(e); muet = true; } }).then(function () { if (V && V === v) { peindre(); suivre(); } });
  }

  function auClic(e) {
    var b = e.target.closest('[data-arreter], [data-retirer]');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    var id = dernier.recherche.id, retirer = b.hasAttribute('data-retirer');
    if (retirer && retrait !== id) { retrait = id; peindre(); return; }   /* un premier appui demande, le second retire */
    if (retirer) b.setAttribute('aria-disabled', 'true');
    else { arret = id; peindre(); }
    probleme = '';
    appeler('DELETE', null, retirer ? '?ajouts=' + encodeURIComponent(id) : '').then(function (j) {
      if (j.recherche) dernier = j; else probleme = j.message || '';
    }, function (x) { arret = ''; dire(x); }).then(function () {
      retrait = '';
      if (!V) return;
      V.html = null;
      peindre();
      clearTimeout(V.minuteur);
      V.minuteur = setTimeout(prendre, 600);
    });
  }

  CG.views.recherche = {
    titre: 'La recherche',
    render: function (root) {
      root.innerHTML = '<div class="ui-page cg-rech">' + CG.retour('#/', 'Retour à l’accueil') + '<div class="cg-rech-hote"></div></div>';
      V = { root: root, hote: root.querySelector('.cg-rech-hote'), minuteur: 0, html: null };
      var page = root.querySelector('.cg-rech');
      page.addEventListener('input', function (e) { if (e.target.id === 'rech-texte') brouillon = e.target.value; });
      page.addEventListener('submit', function (e) {
        e.preventDefault();
        var t = brouillon.trim();
        if (!D.persons.length && !t) { root.querySelector('.cg-rech-savoir').open = true; root.querySelector('#rech-texte').focus(); return; }
        e.target.querySelector('button').disabled = true;
        CG.lancerRecherche(t);
      });
      page.addEventListener('click', auClic);
      if (dernier || probleme) { peindre(); suivre(); }
      prendre();
    },
    destroy: function () { focus = ouFocus(); if (V) clearTimeout(V.minuteur); V = null; }
  };
})();
