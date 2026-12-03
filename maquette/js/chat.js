/* « Demander à l'archive » : démo scriptée, sans serveur.
   (a) une question → réponse sourcée, outils consultés visibles, lien vers la fiche ;
   (b) un souvenir → modification proposée avant / après, Appliquer ou Annuler, puis journal annulable.
   Tout autre message avec un sujet ouvert devient un témoignage « à valider ». */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var Q_A = 'Qui a acheté la seigneurie ?';
  var Q_B = 'Mon grand-père disait que Bongenoult a été vendu après la guerre de 14';
  var QUI = 'Ton père';
  var el = {}, ctx = null, ouvert = false, accueilli = false, nJ = 0;
  var journal = [];
  CG.modifs = {};

  function heure() { return new Date().toTimeString().slice(0, 5); }
  function auBas() { el.fil.scrollTop = el.fil.scrollHeight; }

  function msg(qui, html, cls) {
    var m = document.createElement('div');
    m.className = 'cg-msg cg-msg--' + qui + (cls ? ' ' + cls : '');
    m.innerHTML = (qui === 'archive' ? '<p class="ui-label cg-msg-qui"><span class="cg-blason-mini" aria-hidden="true">' + CG.blasonSVG(true) + '</span>L’archive</p>' : '') + html;
    el.fil.appendChild(m);
    auBas();
    return m;
  }
  function attendre(fn) {
    var m = msg('archive', '<div class="cg-msg-attente" aria-label="L’archive cherche"><span class="ui-skel"></span><span class="ui-skel"></span></div>', 'est-en-attente');
    setTimeout(function () { m.remove(); fn(); }, CG.reduit() ? 200 : 900);
  }

  function suggestions(liste) {
    el.sugg.innerHTML = liste.map(function (q) { return '<button type="button" class="ui-btn ui-btn--2 cg-sugg" data-q="' + CG.esc(q) + '">' + CG.esc(q) + '</button>'; }).join('');
  }

  /* ---------- scénarios ---------- */
  function repondreA() {
    var jean = CG.personne('jean');
    msg('archive',
      '<p class="cg-outils">Consulté : recherche « seigneurie » · fiche de Jean · Chaix, t. 8, p. 202</p>' +
      '<p>C’est ' + CG.lienPersonne(jean) + ', en janvier 1676 : 6 104 livres, avec toute justice. Son père Pierre avait acheté la métairie de Canecaude en 1643.</p>' +
      '<p class="cg-msg-source">' + CG.marque('fait', 'chaix') + '</p>' +
      '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/personne/jean">Fiche de Jean</a><a class="ui-btn ui-btn--2" href="#/carte/1676">1676 sur la carte</a></div>');
    suggestions([Q_B]);
  }

  function proposerB() {
    var l = CG.lieu('bongenoult');
    var dejaFait = !!CG.modifs.bongenoult;
    if (dejaFait) {
      msg('archive', '<p>C’est déjà noté : la période de Bongenoult indique la vente après 1918, d’après votre témoignage du ' + CG.dateCourte(new Date()) + '.</p><div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/lieu/bongenoult">Fiche de Bongenoult</a></div>');
      return;
    }
    var m = msg('archive',
      '<p class="cg-outils">Consulté : fiche de Bongenoult · événements après 1854</p>' +
      '<p>L’archive ne dit rien de cette vente. Je propose de l’ajouter, marquée comme témoignage non vérifié :</p>' +
      '<div class="cg-proposition" data-etat="attente">' +
      '<p class="ui-label">Modification proposée · ' + CG.esc(l.nom) + '</p>' +
      '<dl class="cg-aa">' +
      '<div><dt>Période</dt><dd class="cg-avant"><span class="ui-label">Avant</span><s>' + CG.esc(l.periode) + '</s></dd><dd class="cg-apres"><span class="ui-label">Après</span>1772 – après 1918</dd></div>' +
      '<div><dt>Nouvel événement</dt><dd class="cg-avant"><span class="ui-label">Avant</span><span>rien</span></dd><dd class="cg-apres"><span class="ui-label">Après</span>Bongenoult vendu, après la guerre de 1914-1918</dd></div>' +
      '</dl>' +
      '<p class="cg-prop-source">' + CG.voyant('non_verifie') + '<span>Source : témoignage, ' + CG.dateCourte(new Date()) + ', ton père, d’après son grand-père. Statut : non vérifié.</span></p>' +
      '<div class="ui-actions"><button type="button" class="ui-btn" data-appliquer>Appliquer</button><button type="button" class="ui-btn ui-btn--2" data-renoncer>Annuler</button></div>' +
      '</div>');
    var carte = m.querySelector('.cg-proposition');
    carte.querySelector('[data-appliquer]').addEventListener('click', function () { appliquerB(carte); });
    carte.querySelector('[data-renoncer]').addEventListener('click', function () {
      carte.setAttribute('data-etat', 'inactif');
      carte.querySelector('.ui-actions').outerHTML = '<p class="cg-prop-fin">' + CG.voyant('non_verifie') + 'Rien n’a changé dans l’archive.</p>';
    });
    suggestions([Q_A]);
  }

  function appliquerB(carte) {
    var l = CG.lieu('bongenoult');
    var avant = l.periode;
    var srcId = 'temoignage_' + CG.dateCourte(new Date()).replace(/\./g, '');
    D.sources[srcId] = { label: 'Témoignage de ton père, ' + CG.dateCourte(new Date()) + ', d’après son grand-père', url: null };
    l.periode = '1772 – après 1918';
    var evt = { id: 'e-vente-bongenoult', annee: 1919, titre: 'Bongenoult vendu, après la guerre de 1914-1918', lieu: 'bongenoult', personnes: [], statut: 'non_verifie', source: srcId };
    D.events.push(evt);
    var entree = noter('Bongenoult : vente après 1918 ajoutée', function () {
      l.periode = avant;
      var i = D.events.indexOf(evt);
      if (i >= 0) D.events.splice(i, 1);
      delete CG.modifs.bongenoult;
      carte.setAttribute('data-etat', 'inactif');
      var a = carte.querySelector('.cg-prop-fin');
      if (a) a.innerHTML = CG.voyant('non_verifie') + 'Modification annulée à ' + heure() + '. L’archive est revenue à l’état d’avant.';
    });
    CG.modifs.bongenoult = { id: entree.id, date: CG.dateCourte(new Date()) };
    carte.setAttribute('data-etat', 'ok');
    carte.querySelector('.ui-actions').outerHTML =
      '<p class="cg-prop-fin">' + CG.voyant('fait') + 'Appliqué à ' + heure() + ', noté au journal.</p>' +
      '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/lieu/bongenoult">Voir la fiche</a><a class="ui-btn ui-btn--2" href="#/carte/1919">1919 sur la carte</a>' +
      '<button type="button" class="ui-btn ui-btn--2" data-annuler="' + entree.id + '">Annuler</button></div>';
    auBas();
    CG.emit('donnees');
  }

  function temoigner(texte) {
    var sujet = ctx.personne ? CG.personne(ctx.personne) : null;
    var t = { sujet: sujet ? sujet.id : null, texte: texte, qui: QUI, date: CG.dateCourte(new Date()) };
    CG.temoignages.push(t);
    var cible = sujet ? CG.lienPersonne(sujet) : '« ' + CG.esc(ctx.texte) + ' »';
    noter('Témoignage ajouté' + (sujet ? ' sur ' + CG.nom(sujet) : '') + ', à valider', function () {
      var i = CG.temoignages.indexOf(t);
      if (i >= 0) CG.temoignages.splice(i, 1);
    });
    msg('archive', '<p>Merci. Je garde vos mots tels quels, datés d’aujourd’hui, pour ' + cible + '.</p>' +
      '<p class="cg-prop-source">' + CG.voyant('non_verifie') + '<span>Statut : non vérifié, jusqu’à ce qu’un éditeur le relise. Un document qui le confirme ? <a href="#/archives' + (sujet ? '/personne/' + sujet.id : '') + '">Déposez-le</a>.</span></p>' +
      (sujet ? '<div class="ui-actions"><a class="ui-btn ui-btn--2" href="#/personne/' + sujet.id + '">Voir la fiche</a></div>' : ''));
    poserContexte(null);
    CG.emit('donnees');
  }

  function envoyer(texte) {
    texte = (texte || '').trim();
    if (!texte) return;
    msg('moi', '<p>' + CG.esc(texte) + '</p>');
    el.texte.value = '';
    el.sugg.innerHTML = '';
    attendre(function () {
      if (/seigneurie|achet/i.test(texte)) repondreA();
      else if (/bongenoult|vendu|guerre/i.test(texte)) proposerB();
      else if (ctx) temoigner(texte);
      else {
        msg('archive', '<p>Dans cette maquette, je sais répondre à deux exemples. La vraie version cherchera dans toute l’archive.</p>');
        suggestions([Q_A, Q_B]);
      }
    });
  }

  /* ---------- journal ---------- */
  function noter(quoi, annuler) {
    var e = { id: 'j' + (++nJ), quoi: quoi, quand: heure(), annuler: annuler, annulee: false };
    journal.unshift(e);
    rendreJournal();
    return e;
  }
  function rendreJournal() {
    el.jn.textContent = '(' + journal.length + ')';
    el.jl.innerHTML = journal.length ? journal.map(function (e) {
      return '<li class="ui-ligne" data-etat="' + (e.annulee ? 'inactif' : 'ok') + '"><span class="ui-voyant" aria-hidden="true"></span>' +
        '<span class="ui-ligne-titre">' + (e.annulee ? '<s>' + CG.esc(e.quoi) + '</s>' : CG.esc(e.quoi)) + '<small>' + QUI + ', depuis le chat, à ' + e.quand + (e.annulee ? ' · annulée' : '') + '</small></span>' +
        (e.annulee ? '<span></span>' : '<button type="button" class="ui-btn ui-btn--2" data-annuler="' + e.id + '">Annuler</button>') + '</li>';
    }).join('') : '<li class="ui-meta">Aucune modification pour l’instant.</li>';
  }
  function annuler(id) {
    var e = journal.find(function (x) { return x.id === id; });
    if (!e || e.annulee) return;
    e.annule = true; e.annulee = true;
    e.annuler();
    rendreJournal();
    CG.$$('[data-annuler="' + id + '"]').forEach(function (b) { if (!b.closest('#journal')) b.remove(); });
    CG.emit('donnees');
  }

  /* ---------- contexte (« Je sais quelque chose ») ---------- */
  function poserContexte(texte) {
    if (!texte) { ctx = null; el.ctx.hidden = true; el.ctx.innerHTML = ''; el.texte.placeholder = 'Posez une question, ou racontez ce que vous savez.'; return; }
    var p = D.persons.find(function (x) { return texte.indexOf(CG.nom(x)) === 0 && !x.vivant; });
    ctx = { texte: texte, personne: p ? p.id : null };
    el.ctx.hidden = false;
    el.ctx.innerHTML = '<span class="ui-label">À propos de</span><span class="cg-ctx-txt">' + CG.esc(texte) + '</span>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn" data-ctx-retirer aria-label="Retirer le sujet"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>';
    el.texte.placeholder = 'Racontez ce que vous savez, même approximatif.';
  }

  /* ---------- dictée simulée ---------- */
  function dicter() {
    if (el.dictee.getAttribute('aria-pressed') === 'true') return;
    el.dictee.setAttribute('aria-pressed', 'true');
    el.dictee.classList.add('est-ecoute');
    var lbl = el.dictee.querySelector('span');
    lbl.innerHTML = '<span class="cg-ondes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>J’écoute';
    setTimeout(function () {
      var phrase = Q_B, i = 0;
      el.texte.value = '';
      var tape = function () {
        if (CG.reduit()) i = phrase.length; else i += 2;
        el.texte.value = phrase.slice(0, i);
        if (i < phrase.length) setTimeout(tape, 24);
        else {
          el.dictee.setAttribute('aria-pressed', 'false');
          el.dictee.classList.remove('est-ecoute');
          lbl.textContent = 'Dicter';
          el.texte.focus();
        }
      };
      tape();
    }, CG.reduit() ? 300 : 2000);
  }

  /* ---------- ouvrir, fermer ---------- */
  function ouvrir(opts) {
    opts = opts || {};
    if (opts.contexte !== undefined) poserContexte(opts.contexte);
    if (!accueilli) {
      accueilli = true;
      msg('archive', '<p>Posez une question sur la famille, ou racontez un souvenir. Je montre d’où vient chaque réponse, et rien ne change dans l’archive sans votre accord.</p>');
      suggestions([Q_A, Q_B]);
    }
    if (ouvert) { el.texte.focus(); return; }
    ouvert = true;
    el.panneau.removeAttribute('inert');
    el.panneau.setAttribute('aria-hidden', 'false');
    el.voile.hidden = false;
    document.body.classList.add('chat-ouvert');
    requestAnimationFrame(function () { el.panneau.classList.add('est-ouvert'); el.voile.classList.add('est-ouvert'); });
    CG.$$('[data-chat-ouvrir][aria-controls]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { el.texte.focus({ preventScroll: true }); }, CG.reduit() ? 0 : 120);
  }
  function fermer() {
    if (!ouvert) return;
    ouvert = false;
    el.panneau.classList.remove('est-ouvert');
    el.voile.classList.remove('est-ouvert');
    el.panneau.setAttribute('aria-hidden', 'true');
    el.panneau.setAttribute('inert', '');
    document.body.classList.remove('chat-ouvert');
    CG.$$('[data-chat-ouvrir][aria-controls]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.focus({ preventScroll: true }); });
    setTimeout(function () { if (!ouvert) el.voile.hidden = true; }, CG.reduit() ? 0 : CG.jetonMs('--cg-d-panneau'));
  }
  CG.chat = { ouvrir: ouvrir, fermer: fermer };

  el.panneau = document.getElementById('chat');
  el.voile = CG.$('.cg-voile');
  el.fil = document.getElementById('chat-fil');
  el.sugg = document.getElementById('chat-suggestions');
  el.form = document.getElementById('chat-form');
  el.texte = document.getElementById('chat-texte');
  el.ctx = document.getElementById('chat-contexte');
  el.dictee = document.getElementById('chat-dictee');
  el.jn = document.getElementById('journal-n');
  el.jl = document.getElementById('journal-liste');
  rendreJournal();

  el.form.addEventListener('submit', function (e) { e.preventDefault(); envoyer(el.texte.value); });
  el.texte.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(el.texte.value); } });
  el.dictee.addEventListener('click', dicter);
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-chat-ouvrir]');
    if (o) {
      var c = o.getAttribute('data-contexte');
      ouvrir(c !== null ? { contexte: c } : {});
      return;
    }
    if (e.target.closest('[data-chat-fermer]')) { fermer(); return; }
    var q = e.target.closest('[data-q]');
    if (q) { envoyer(q.getAttribute('data-q')); return; }
    var a = e.target.closest('[data-annuler]');
    if (a) { annuler(a.getAttribute('data-annuler')); return; }
    if (e.target.closest('[data-ctx-retirer]')) { poserContexte(null); el.texte.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ouvert && !(document.getElementById('bulle') && !document.getElementById('bulle').hidden)) fermer();
  });
  /* un lien suivi depuis le chat : sur téléphone on referme pour montrer la page */
  el.fil.addEventListener('click', function (e) {
    if (e.target.closest('a[href^="#/"]') && CG.mobile()) setTimeout(fermer, 0);
  });
})();
