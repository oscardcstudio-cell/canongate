/* Documents : déposer d'abord (glisser-déposer, photo), ranger ensuite. Table filtrable
   par type, personne, lieu. États par la forme : validé plein, à valider demi, manquant pointillé.
   Maquette : rien ne quitte l'appareil, le dépôt ajoute une ligne « à valider ». */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;
  var TYPES = { livre: 'Livre', acte: 'Acte', registre: 'Registre', photo: 'Photo', blason: 'Blason', article: 'Article', audio: 'Enregistrement', lettre: 'Lettre', document: 'Document' };
  var nUp = 0;
  var S = null;

  function typeDe(f) {
    if (/^image\//.test(f.type)) return 'photo';
    if (/^audio\//.test(f.type)) return 'audio';
    if (/pdf$/.test(f.type)) return 'acte';
    return 'document';
  }

  function filtres(sel) {
    var docs = CG.tousDocuments();
    var types = [];
    docs.forEach(function (d) { if (types.indexOf(d.type) < 0) types.push(d.type); });
    function opt(v, t, cur) { return '<option value="' + CG.esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + CG.esc(t) + '</option>'; }
    return '<form class="ui-form cg-filtres" onsubmit="return false">' +
      '<div class="ui-champ"><label class="ui-label" for="f-type">Type</label><select class="ui-input" id="f-type" data-f="type">' + opt('', 'Tous les types', sel.type) + types.map(function (t) { return opt(t, TYPES[t] || t, sel.type); }).join('') + '</select></div>' +
      '<div class="ui-champ"><label class="ui-label" for="f-pers">Personne</label><select class="ui-input" id="f-pers" data-f="personne">' + opt('', 'Toute la famille', sel.personne) +
      D.persons.filter(function (p) { return !p.placeholder; }).map(function (p) { return opt(p.id, CG.nom(p), sel.personne); }).join('') + '</select></div>' +
      '<div class="ui-champ"><label class="ui-label" for="f-lieu">Lieu</label><select class="ui-input" id="f-lieu" data-f="lieu">' + opt('', 'Tous les lieux', sel.lieu) +
      D.places.map(function (l) { return opt(l.id, l.nom, sel.lieu); }).join('') + '</select></div>' +
      '<div class="ui-actions"><button type="button" class="ui-btn ui-btn--2" data-raz>Tout afficher</button></div>' +
      '</form>';
  }

  function lignes() {
    var sel = S.sel;
    var docs = CG.tousDocuments().filter(function (d) {
      return (!sel.type || d.type === sel.type) &&
        (!sel.personne || (d.personnes || []).indexOf(sel.personne) >= 0) &&
        (!sel.lieu || (d.lieux || []).indexOf(sel.lieu) >= 0);
    });
    var total = CG.tousDocuments().length;
    S.racine.querySelector('[data-compte]').textContent = docs.length === total ? total + ' documents' : docs.length + ' sur ' + total;
    var corps = S.racine.querySelector('tbody');
    if (!docs.length) {
      corps.innerHTML = '<tr><td colspan="6"><div class="ui-vide"><span class="ui-vide-titre">Aucun document pour ce choix</span><p>Personne n’a encore déposé de document qui corresponde. Vous en avez un ?</p><button type="button" class="ui-btn ui-btn--2" data-raz>Tout afficher</button></div></td></tr>';
      return;
    }
    corps.innerHTML = docs.map(function (d) {
      var etat = CG.ETAT_DOC[d.statut];
      var qui = (d.personnes || []).map(function (id) { var p = CG.personne(id); return '<a href="#/personne/' + id + '">' + CG.esc(CG.prenom(p)) + '</a>'; }).join(', ') || '<span class="cg-a-ranger">à préciser</span>';
      var ou = (d.lieux || []).map(function (id) { return CG.lienLieu(CG.lieu(id)); }).join(', ') || '<span class="cg-a-ranger">à préciser</span>';
      var action = d.statut === 'manquant'
        ? '<a class="ui-btn ui-btn--2" href="' + CG.lienDepotSujet(d.titre) + '">Je l’ai</a>'
        : (d.depose_par ? '<span class="ui-meta">' + CG.esc(d.depose_par) + '</span>' : '');
      return '<tr data-etat="' + etat + '" data-doc="' + CG.esc(d.id) + '"' + (d.id === S.vise ? ' class="est-vise"' : '') + (d.nouveau ? ' data-nouveau' : '') + '>' +
        '<td class="titre" data-label="Document"><a class="cg-doc" href="#/document/' + encodeURIComponent(d.id) + '">' +
        (CG.estPhoto(d) ? '<img class="cg-doc-vignette" src="' + CG.esc(d.fichier) + '" alt="" loading="lazy">' : d.vignette ? '<img class="cg-doc-vignette" src="' + d.vignette + '" alt="">' : '<span class="cg-doc-ico" data-type="' + d.type + '" aria-hidden="true">' + ico(d.type) + '</span>') +
        '<span class="cg-doc-titre">' + CG.esc(d.titre) + '<small>' + CG.esc(TYPES[d.type] || d.type) + (d.annee ? '<span class="cg-doc-an"> · ' + d.annee + '</span>' : '') + '</small></span></a></td>' +
        '<td class="date" data-label="Année">' + (d.annee || 'sans date') + '</td>' +
        '<td data-label="Personnes"' + ((d.personnes || []).length ? '' : ' class="est-vide"') + '><span>' + qui + '</span></td>' +
        '<td data-label="Lieux"' + ((d.lieux || []).length ? '' : ' class="est-vide"') + '><span>' + ou + '</span></td>' +
        '<td data-label="État"><span class="ui-etat" data-etat="' + etat + '"><span class="ui-voyant" aria-hidden="true"></span>' + CG.NOM_ETAT_DOC[d.statut] + '</span></td>' +
        '<td data-label="">' + action + '</td></tr>';
    }).join('');
    var v = S.racine.querySelector('tr.est-vise');
    if (v && !S.viseVu) { S.viseVu = true; v.scrollIntoView({ block: 'center', behavior: CG.reduit() ? 'auto' : 'smooth' }); }
  }

  function ico(t) {
    var p = {
      photo: '<rect x="3" y="5" width="14" height="11"/><circle cx="10" cy="10.5" r="3"/><path d="M7 5l1.5-2h3L13 5"/>',
      audio: '<rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M5 9.5a5 5 0 0 0 10 0M10 14.5v3"/>',
      livre: '<path d="M3 4h5.5a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 0-1.5-1.5H3zM17 4h-5.5A1.5 1.5 0 0 0 10 5.5V17a1.5 1.5 0 0 1 1.5-1.5H17z"/>',
      blason: '<path d="M4 3h12v7c0 4-3 6.5-6 7.5C7 16.5 4 14 4 10z"/>',
      registre: '<rect x="4" y="2.5" width="12" height="15"/><path d="M7 6.5h6M7 9.5h6M7 12.5h4"/>'
    }[t] || '<path d="M5 2.5h7l3 3v12H5z"/><path d="M8 9h4M8 12h4"/>';
    return '<svg class="cg-ico" viewBox="0 0 20 20">' + p + '</svg>';
  }
  CG.TYPES_DOC = TYPES;
  CG.icoDoc = ico;

  function deposer(fichiers, simule) {
    var ctx = S.ctx;
    var ajoutes = [];
    if (simule) {
      var maintenant = new Date();
      fichiers = [{ name: 'Photo du ' + CG.dateCourte(maintenant) + ', ' + maintenant.toTimeString().slice(0, 5), type: 'image/simulee', simule: true }];
    }
    Array.prototype.forEach.call(fichiers, function (f) {
      var cible = S.pour ? D.documents.find(function (d) { return d.id === S.pour; }) : null;
      var url = !f.simule && /^image\//.test(f.type) ? URL.createObjectURL(f) : null;
      if (cible) {
        cible.statut = 'a_valider';
        cible.depose_par = 'Vous, aujourd’hui';
        if (url) cible.vignette = url;
        cible.nouveau = true;
        ajoutes.push(cible);
      } else {
        var d = {
          id: 'u' + (++nUp), titre: f.name.replace(/\.[a-z0-9]+$/i, ''), type: f.simule ? 'photo' : typeDe(f), annee: null,
          personnes: ctx && ctx.type === 'personne' ? [ctx.id] : [], lieux: ctx && ctx.type === 'lieu' ? [ctx.id] : [],
          depose_par: 'Vous, aujourd’hui', statut: 'a_valider', vignette: url, nouveau: true
        };
        CG.depots.unshift(d);
        ajoutes.push(d);
      }
    });
    S.pour = null;
    S.sel = { type: '', personne: '', lieu: '' };
    S.racine.querySelector('.cg-filtres').outerHTML = filtres(S.sel);
    brancherFiltres();
    lignes();
    var n = ajoutes.length;
    S.racine.querySelector('[data-annonce]').textContent = n === 1 ? '« ' + ajoutes[0].titre + ' » est bien arrivé, à valider. Vous pourrez dire plus tard de qui il s’agit.' : n + ' documents ajoutés, à valider.';
    var t = S.racine.querySelector('[data-annonce]');
    t.hidden = false;
    var premier = S.racine.querySelector('tr[data-nouveau]');
    if (premier) premier.scrollIntoView({ block: 'center', behavior: CG.reduit() ? 'auto' : 'smooth' });
    setTimeout(function () { CG.tousDocuments().forEach(function (d) { delete d.nouveau; }); }, 2000);
    CG.emit('donnees');
  }

  function brancherFiltres() {
    CG.$$('[data-f]', S.racine).forEach(function (s) {
      s.addEventListener('change', function () { S.sel[s.getAttribute('data-f')] = s.value; lignes(); });
    });
  }

  /* Toutes les sources citées par les faits du site, avec le nombre de faits qui s'appuient sur chacune. */
  function sources(ouvert) {
    var n = {};
    function compter(ids) { (ids || []).forEach(function (k) { n[k] = (n[k] || 0) + 1; }); }
    D.persons.forEach(function (p) { compter(p.sources); });
    D.places.forEach(function (l) { compter(l.sources); });
    D.events.forEach(function (e) { compter(e.source ? [e.source] : []); });
    (D.objets || []).forEach(function (o) { compter(o.sources); });
    var ids = Object.keys(D.sources).sort(function (a, b) { return (n[b] || 0) - (n[a] || 0); });
    /* une référence qu'on ouvre, pas un mur qu'on traverse : repliée, sauf quand on arrive par « Toutes les sources » */
    return '<section class="ui-section" id="sources"><details class="cg-sources-det"' + (ouvert ? ' open' : '') + '>' +
      '<summary class="cg-sources-resume"><h2>Les ' + ids.length + ' sources</h2><svg class="cg-ico cg-sources-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4"/></svg></summary>' +
      '<p class="cg-lecture">Les livres, les archives, les arbres et la mémoire de la famille sur lesquels s’appuient les faits du site.</p>' +
      '<ul class="cg-sources">' + ids.map(function (k) {
        return '<li>' + CG.lienSource(k) + (n[k] ? ' <span class="ui-meta">· ' + n[k] + (n[k] > 1 ? ' faits' : ' fait') + '</span>' : '') + '</li>';
      }).join('') + '</ul></details></section>';
  }

  CG.views.documents = {
    titre: 'Documents',
    render: function (root, args) {
      var sel = { type: '', personne: '', lieu: '' };
      var ctx = null, vise = null;
      if (args[0] === 'personne' && CG.personne(args[1])) { sel.personne = args[1]; ctx = { type: 'personne', id: args[1], nom: CG.nom(CG.personne(args[1])) }; }
      if (args[0] === 'lieu' && CG.lieu(args[1])) { sel.lieu = args[1]; ctx = { type: 'lieu', id: args[1], nom: CG.lieu(args[1]).nom }; }
      if (args[0] === 'doc') vise = args[1];
      S = { racine: root, sel: sel, ctx: ctx, vise: vise, viseVu: false, pour: null };
      root.innerHTML = '<div class="ui-page cg-archives">' +
        '<header class="cg-fiche-tete"><p class="ui-label">Ce que la famille a déposé</p>' +
        '<h1 class="cg-display cg-display--fiche">Documents</h1>' +
        '<p class="cg-lecture cg-intro">Un acte, une photo, une lettre, un souvenir enregistré. Pas besoin de savoir de qui il s’agit : on range après, ensemble.</p>' +
        '<p class="cg-acces">' + (CG.objets().length ? '<a href="#/objets">Objets de famille</a>' : '') + ((D.homonymes || []).length ? '<a href="#/homonymes">Même nom, lien à trouver</a>' : '') + '</p></header>' +
        '<section class="cg-depot" id="depot" aria-label="Déposer un document">' +
        '<div class="cg-depot-zone ui-vide" data-zone>' +
        '<span class="ui-vide-titre">Déposer un document</span>' +
        '<p>Une photo, un scan, une vidéo, un souvenir à voix haute ou quelques lignes, sans limite de taille.</p>' +
        (ctx ? '<p class="cg-depot-ctx">Il sera rattaché à : <b>' + CG.esc(ctx.nom) + '</b></p>' : '') +
        '<div class="ui-actions">' +
        '<a class="ui-btn" href="' + (ctx ? CG.lienDepot(ctx.type === 'lieu' ? 'places' : 'persons', ctx.id) : '/deposer') + '">Déposer maintenant</a>' +
        '<button type="button" class="ui-btn" data-photo hidden><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="5" width="14" height="11"/><circle cx="10" cy="10.5" r="3"/><path d="M7 5l1.5-2h3L13 5"/></svg>Prendre en photo</button>' +
        '<label class="ui-btn ui-btn--2" for="depot-fichier" hidden>Choisir un fichier</label>' +
        '<input class="ui-sr" id="depot-fichier" type="file" multiple tabindex="-1">' +
        '</div>' +
        '<p class="ui-aide">Ce que vous déposez est lu, puis rangé avec le reste des documents.</p>' +
        '<p class="cg-annonce" data-annonce role="status" hidden></p>' +
        '</div></section>' +
        '<section class="ui-section"><div class="ui-section-tete"><h2>Les documents</h2><span class="ui-meta" data-compte></span></div>' +
        filtres(sel) +
        '<table class="ui-table cg-table-docs"><thead><tr><th>Document</th><th class="c-date">Année</th><th>Personnes</th><th>Lieux</th><th class="c-etat">État</th><th><span class="ui-sr">Action</span></th></tr></thead><tbody></tbody></table>' +
        '</section>' + CG.bandeObjets() + CG.ligneEcartes() + sources(args[0] === 'sources') + '</div>';
      brancherFiltres();
      lignes();
      if (args[0] === 'sources') setTimeout(function () { var ancre = root.querySelector('#sources'); if (ancre) ancre.scrollIntoView({ block: 'start' }); }, 80);

      var zone = root.querySelector('[data-zone]');
      var input = root.querySelector('#depot-fichier');
      input.addEventListener('change', function () { if (input.files.length) deposer(input.files); else S.pour = null; input.value = ''; });
      /* sélecteur fermé sans fichier : on oublie le document visé */
      input.addEventListener('cancel', function () { S.pour = null; });
      root.querySelector('label[for="depot-fichier"]').addEventListener('click', function () { S.pour = null; });
      function oublierSiAnnule() {
        window.removeEventListener('focus', oublierSiAnnule);
        setTimeout(function () { if (S && !input.files.length) S.pour = null; }, 600);
      }
      root.querySelector('[data-photo]').addEventListener('click', function () {
        zone.classList.remove('est-flash'); void zone.offsetWidth; zone.classList.add('est-flash');
        setTimeout(function () { if (S) deposer(null, true); }, CG.reduit() ? 0 : 260);
      });
      ['dragenter', 'dragover'].forEach(function (ev) {
        zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('est-survol'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('est-survol'); });
      });
      zone.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) deposer(e.dataTransfer.files); });
      root.addEventListener('click', function (e) {
        /* toute la ligne ouvre le document ; un lien ou un bouton de la ligne garde son propre geste */
        var tr = e.target.closest('tr[data-doc]');
        if (tr && !e.target.closest('a, button, input, select, label')) { location.hash = '#/document/' + encodeURIComponent(tr.getAttribute('data-doc')); return; }
        var j = e.target.closest('[data-jai]');
        if (j) { S.pour = j.getAttribute('data-jai'); window.addEventListener('focus', oublierSiAnnule); input.click(); return; }
        if (e.target.closest('[data-raz]')) {
          S.sel = { type: '', personne: '', lieu: '' };
          root.querySelector('.cg-filtres').outerHTML = filtres(S.sel);
          brancherFiltres();
          lignes();
        }
      });
    },
    destroy: function () { S = null; }
  };

  /* un fichier lâché à côté de la zone ne doit pas remplacer la page */
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });
})();
