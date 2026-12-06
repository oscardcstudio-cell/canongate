/* Arbre. Deux échelles, toujours dans cet ordre : la famille entière d'abord, une personne ensuite.
   Vue d'ensemble (#/arbre) : toute la descendance depuis l'ancêtre le plus ancien, mise en page comme une page qui se remplit :
     la lignée jusqu'à la personne où la famille se divise, puis une carte par branche, en colonnes équilibrées ;
     la hauteur s'allonge et la page défile, jamais la largeur. La dernière génération est repliée en « +N ».
   Arbre complet (#/arbre/complet) : l'arbre de descendance classique, toutes les personnes, dessiné par family-chart ;
     on le parcourt (glisser, pincer), repères de génération, mini-carte, recherche qui zoome.
   Détail (#/arbre/<id>) : la personne au centre, ses parents, sa fratrie, ses enfants, sa lignée ; retour à toute la famille.
   La forme du trait dit le statut du lien (plein, tirets, pointillés, double), jamais une couleur.
   Composants inventés (absents du kit ui-) : cg-ens (vue d'ensemble : lignée et cartes de branche), cg-pers, cg-branche,
   cg-lignee, cg-chercher. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;

  function siecle(y) { return CG.romain(Math.ceil(y / 100)) + 'ᵉ siècle'; }

  function libelleGen(g) {
    var ps = D.persons.filter(function (p) { return p.generation === g; });
    if (!ps.length) return '';
    if (ps.every(function (p) { return p.vivant; })) return 'aujourd’hui';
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

  /* ---------- liens de famille ---------- */
  function statutLien(p) {
    var par = CG.parents(p);
    return CG.statutDe(p.parentStatut || (p.placeholder || (par[0] && par[0].placeholder) ? 'deduction' : 'fait'));
  }
  function annee(p) { return CG.anneeRepere(p) || 99999; }
  function parAge(a, b) { return annee(a) - annee(b); }
  function enfants(id) { return CG.enfants(id).sort(parAge); }

  /* la lignée : on remonte par le parent qui a le plus d'ancêtres connus */
  var hauteurs = {};
  function hauteur(id, vus) {
    if (hauteurs[id] != null) return hauteurs[id];
    vus = vus || {};
    if (vus[id]) return 0;
    vus[id] = 1;
    var p = CG.personne(id), h = 1;
    if (p) (p.parents || []).forEach(function (x) { h = Math.max(h, 1 + hauteur(x, vus)); });
    return (hauteurs[id] = h);
  }
  function lignee(id) {
    var chaine = [], p = CG.personne(id), vus = {};
    while (p && !vus[p.id]) {
      vus[p.id] = 1;
      chaine.unshift(p);
      var par = CG.parents(p);
      if (!par.length) break;
      par.sort(function (a, b) { return hauteur(b.id) - hauteur(a.id); });
      p = par[0];
    }
    return chaine;
  }
  /* quelqu'un entré par mariage n'a pas d'ascendants ici : on montre la lignée de son conjoint */
  function ligneeAffichee(p) {
    var l = lignee(p.id);
    if (l.length > 1) return { chaine: l, par: null };
    var meilleur = null;
    CG.conjoints(p).forEach(function (c) { var lc = lignee(c.id); if (lc.length > 1 && (!meilleur || lc.length > meilleur.length)) meilleur = lc; });
    return meilleur ? { chaine: meilleur, par: meilleur[meilleur.length - 1] } : { chaine: l, par: null };
  }

  function sansAccent(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  /* ---------- gabarits ---------- */
  function nbEnfants(n) { return n + (n > 1 ? ' enfants' : ' enfant'); }

  /* une personne qu'on touche pour la mettre au centre */
  function pers(p, opts) {
    opts = opts || {};
    var cls = 'cg-pers' + (p.placeholder ? ' cg-pers--vide' : '') + (opts.cls ? ' ' + opts.cls : '');
    return '<button type="button" class="' + cls + '" data-id="' + CG.esc(p.id) + '" aria-label="' +
      CG.esc(CG.nom(p) + ', ' + CG.vieTexte(p) + '. Mettre au centre') + '">' +
      '<span class="cg-pers-prenom">' + CG.esc(CG.prenom(p)) + '</span>' +
      (p.placeholder || !p.nom ? '' : '<span class="cg-pers-nom">' + CG.esc(p.nom) + '</span>') +
      '<span class="cg-pers-dates">' + datesNoeud(p) + '</span>' +
      '</button>';
  }

  /* une rangée de la liste : la personne, son conjoint, et sa branche repliée */
  function rangee(p, ouverts, profondeur) {
    var ks = enfants(p.id);
    var ouvert = ouverts[p.id] && ks.length;
    var cj = CG.conjoints(p);
    var h = '<div class="cg-rang' + (p.placeholder ? ' cg-rang--vide' : '') + '">' + pers(p);
    if (cj.length || ks.length) {
      h += '<div class="cg-rang-suite">';
      if (cj.length) h += '<span class="cg-rang-conjoints">' + cj.map(function (c) {
        return '<button type="button" class="cg-conjoint" data-id="' + CG.esc(c.id) + '" aria-label="' + CG.esc('Conjoint : ' + CG.nom(c) + '. Mettre au centre') + '"><span class="cg-egal" aria-hidden="true">=</span>' + CG.esc(CG.nom(c)) + '</button>';
      }).join('') + '</span>';
      if (ks.length) h += '<button type="button" class="cg-deplier" data-deplier="' + CG.esc(p.id) + '" aria-expanded="' + (ouvert ? 'true' : 'false') + '">' +
        '<span>' + nbEnfants(ks.length) + '</span><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4"/></svg></button>';
      h += '</div>';
    }
    h += '</div>';
    if (ouvert && profondeur < 12) h += branche(ks, ouverts, profondeur + 1);
    return h;
  }

  /* liste indentée : chaque enfant pend au filet de ses parents, le filet a la forme du statut du lien.
     Une entrée { repli } est une partie de la fratrie repliée en un bouton. */
  function branche(liste, ouverts, profondeur, centre) {
    return '<ul class="cg-branche" role="list">' + liste.map(function (p, i) {
      var suivant = liste[i + 1];
      var suite = suivant ? ' data-suite="' + statutLien(suivant.repli ? suivant.repli[0] : suivant) + '"' : '';
      if (p.repli) {
        return '<li class="cg-branche-li" data-statut="' + statutLien(p.repli[0]) + '"' + suite + '>' +
          '<button type="button" class="cg-deplier cg-deplier--fratrie" data-deplier="' + CG.esc(p.cle) + '" aria-expanded="false">' +
          '<span>' + p.repli.length + ' ' + p.titre + '</span><span class="cg-deplier-qui">' + CG.esc(p.repli.map(CG.prenom).join(', ')) + '</span>' +
          '<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4"/></svg></button></li>';
      }
      var estCentre = centre && p.id === centre.id;
      var corps = estCentre ? blocCentre(p, ouverts) : rangee(p, ouverts, profondeur);
      return '<li class="cg-branche-li' + (estCentre ? ' est-centre' : '') + '" data-statut="' + statutLien(p) + '"' + suite + '>' + corps + '</li>';
    }).join('') + '</ul>';
  }

  /* une grande fratrie : la personne au centre seule, les plus âgés et les plus jeunes repliés de part et d'autre */
  var FRATRIE_MAX = 4;
  function replierFratrie(fratrie, centre, ouverts) {
    if (fratrie.length <= FRATRIE_MAX) return fratrie;
    var i = fratrie.indexOf(centre);
    var avant = fratrie.slice(0, i), apres = fratrie.slice(i + 1);
    var cA = 'avant:' + centre.id, cB = 'apres:' + centre.id;
    var out = [];
    if (avant.length) out = out.concat(ouverts[cA] || avant.length === 1 ? avant : [{ repli: avant, cle: cA, titre: 'plus âgés' }]);
    out.push(centre);
    if (apres.length) out = out.concat(ouverts[cB] || apres.length === 1 ? apres : [{ repli: apres, cle: cB, titre: 'plus jeunes' }]);
    return out;
  }

  /* la personne au centre : en grand, son couple, ce qu'on peut faire, ses enfants dépliés */
  function blocCentre(p, ouverts) {
    var rs = CG.residences(p.id);
    var actions = '<a class="ui-btn" href="#/personne/' + CG.esc(p.id) + '">Ouvrir la fiche</a>';
    if (rs.length) actions += '<a class="ui-btn ui-btn--2" href="#/carte/' + (CG.anneeRepere(p) || rs[0].de) + '">Sur la carte</a>';
    if (p.placeholder) actions = '<a class="ui-btn" href="' + CG.lienDepot('persons', p.id) + '">Je sais quelque chose</a>' + actions.replace('class="ui-btn"', 'class="ui-btn ui-btn--2"');
    var info = p.fonction || (p.inconnus && p.inconnus[0]) || '';
    var cj = CG.conjoints(p);
    var ks = enfants(p.id);
    var h = '<article class="cg-centre' + (p.placeholder ? ' cg-centre--vide' : '') + '" data-fiche="' + CG.esc(p.id) + '" aria-labelledby="cg-centre-nom">' +
      '<p class="ui-label">Génération ' + CG.romain(p.generation) + (libelleGen(p.generation) ? ' · ' + CG.esc(libelleGen(p.generation)) : '') + '</p>' +
      '<h2 class="cg-centre-nom" id="cg-centre-nom" tabindex="-1">' + CG.esc(CG.nom(p)) + '</h2>' +
      '<p class="cg-fiche-vie">' + CG.vie(p) + ' ' + CG.marque(p.statut, p.sources) + '</p>' +
      (info ? '<p class="cg-fiche-fonction">' + CG.esc(info) + '</p>' : '') +
      '<div class="ui-actions">' + actions + '</div>' +
      '</article>';
    if (cj.length) h += '<div class="cg-couple">' + cj.map(function (c) { return '<span class="cg-egal cg-egal--grand" aria-hidden="true">=</span>' + pers(c, { cls: 'cg-pers--conjoint' }); }).join('') + '</div>';
    if (ks.length) {
      /* plusieurs unions : les enfants rangés par l'autre parent */
      var groupes = [];
      if (cj.length > 1) {
        cj.forEach(function (c) {
          var g = ks.filter(function (k) { return (k.parents || []).indexOf(c.id) >= 0; });
          if (g.length) groupes.push({ titre: 'Avec ' + CG.prenom(c), liste: g });
        });
        var reste = ks.filter(function (k) { return !groupes.some(function (g) { return g.liste.indexOf(k) >= 0; }); });
        if (reste.length) groupes.push({ titre: 'Second parent pas encore relié', liste: reste });
      } else groupes.push({ titre: '', liste: ks });
      h += '<div class="cg-enfants"><p class="ui-label cg-enfants-titre">' + nbEnfants(ks.length) + '</p>' +
        groupes.map(function (g) { return (g.titre ? '<p class="ui-meta cg-enfants-groupe">' + CG.esc(g.titre) + '</p>' : '') + branche(g.liste, ouverts, 1); }).join('') +
        '</div>';
    }
    return h;
  }

  function blocParents(p) {
    var par = CG.parents(p);
    if (!par.length) return '';
    return '<div class="cg-parents"><p class="ui-label">' + (par.length > 1 ? 'Parents' : 'Parent') + ' · génération ' + CG.romain(par[0].generation) + '</p>' +
      '<div class="cg-couple cg-couple--parents">' + par.map(function (x, i) { return (i ? '<span class="cg-egal cg-egal--grand" aria-hidden="true">=</span>' : '') + pers(x); }).join('') + '</div></div>';
  }

  function blocLignee(p) {
    var L = ligneeAffichee(p), ch = L.chaine;
    var premier = ch[0];
    var resume = ch.length > 1 ?
      'De ' + CG.esc(CG.prenom(premier)) + ' à ' + CG.esc(CG.prenom(ch[ch.length - 1])) + ' · ' + ch.length + ' générations' :
      'Pas d’ancêtre connu';
    var h = '<summary class="cg-lignee-resume"><span class="ui-label">La lignée</span><span class="cg-lignee-de">' + resume + '</span>' +
      '<svg class="cg-ico cg-lignee-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4"/></svg></summary>';
    if (L.par) h += '<p class="ui-meta cg-lignee-note">' + CG.esc(CG.prenom(p)) + ' entre dans la famille par son union avec ' + CG.esc(CG.prenom(L.par)) + '.</p>';
    h += '<ol class="cg-lignee-liste" role="list">' + ch.map(function (x, i) {
      var cur = x.id === p.id;
      return '<li data-statut="' + (i ? statutLien(x) : 'fait') + '"' + (i ? '' : ' class="est-premier"') + '>' +
        '<button type="button" class="cg-lignee-btn" data-id="' + CG.esc(x.id) + '"' + (cur ? ' aria-current="true"' : '') + ' aria-label="' + CG.esc('Génération ' + CG.romain(x.generation) + ', ' + CG.nom(x) + ', ' + CG.vieTexte(x) + (cur ? '. Au centre' : '. Mettre au centre')) + '">' +
        '<span class="cg-lignee-gen">' + CG.romain(x.generation) + '</span>' +
        '<span class="cg-lignee-qui"><span class="cg-lignee-prenom">' + CG.esc(CG.prenom(x)) + '</span><span class="cg-lignee-dates">' + datesNoeud(x) + '</span></span>' +
        '</button></li>';
    }).join('') + '</ol>';
    return h;
  }

  /* ---------- la forêt de descendance ----------
     Chaque personne née dans la famille pend sous un de ses parents (celui qui a le plus d'ancêtres connus) ;
     un conjoint venu d'ailleurs ne fait pas de nœud, il est porté par son couple. Les personnes sans lien
     forment de petites souches à part, sous l'arbre. */
  function foret() {
    var par = {};
    D.persons.forEach(function (p) { par[p.id] = p; });
    function sansParents(p) { return !(p.parents || []).some(function (x) { return par[x]; }); }
    var allie = {};
    D.persons.forEach(function (p) {
      if (!sansParents(p)) return;
      var cj = (p.conjoints || []).map(function (id) { return par[id]; }).filter(Boolean);
      if (cj.some(function (c) { return !sansParents(c); })) { allie[p.id] = 1; return; }
      /* couple sans parents des deux côtés : la souche est le parent cité en premier pour leurs enfants */
      cj.forEach(function (c) {
        if (allie[p.id]) return;
        var k = D.persons.find(function (e) { var ps = e.parents || []; return ps.indexOf(p.id) >= 0 && ps.indexOf(c.id) >= 0; });
        if (k && k.parents[0] === c.id) allie[p.id] = 1;
      });
    });
    var noeuds = {};
    D.persons.forEach(function (p) {
      if (allie[p.id]) return;
      noeuds[p.id] = { p: p, kids: [], conj: CG.conjoints(p) };
    });
    var racines = [];
    Object.keys(noeuds).forEach(function (id) {
      var n = noeuds[id], p = n.p;
      var cands = (p.parents || []).filter(function (x) { return noeuds[x]; });
      if (!cands.length) (p.parents || []).forEach(function (x) { if (par[x]) (par[x].conjoints || []).forEach(function (c) { if (noeuds[c] && cands.indexOf(c) < 0) cands.push(c); }); });
      cands.sort(function (a, b) { return hauteur(b) - hauteur(a); });
      if (cands.length && cands[0] !== id) { n.haut = noeuds[cands[0]]; n.haut.kids.push(n); }
      else racines.push(n);
    });
    function taille(n) { n.desc = n.kids.reduce(function (s, k) { return s + 1 + taille(k); }, 0); return n.desc; }
    function ranger(n) { n.kids.sort(function (a, b) { return parAge(a.p, b.p); }); n.kids.forEach(ranger); }
    racines.forEach(function (r) { taille(r); ranger(r); });
    racines.sort(function (a, b) { return b.desc - a.desc || parAge(a.p, b.p); });
    /* génération affichée : celle des données, sinon celle du parent + 1 */
    function gen(n, g) { n.gen = n.p.generation || g; n.kids.forEach(function (k) { gen(k, n.gen + 1); }); }
    racines.forEach(function (r) { gen(r, 1); });
    return { racines: racines, noeuds: noeuds };
  }
  function cheminVers(n) { var c = []; while (n) { c.unshift(n); n = n.haut; } return c; }

  /* ---------- recherche : une liste de choix qui naît du champ ---------- */
  function rechercheHTML() {
    return '<div class="cg-chercher" role="search">' +
      '<label class="ui-sr" for="cg-chercher-champ">Chercher une personne</label>' +
      '<svg class="cg-ico cg-chercher-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.5 12.5L17 17"/></svg>' +
      '<input class="ui-input cg-chercher-champ" id="cg-chercher-champ" type="search" autocomplete="off" spellcheck="false" placeholder="Chercher un nom" ' +
      'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cg-chercher-liste">' +
      '<ul class="cg-chercher-liste" id="cg-chercher-liste" role="listbox" aria-label="Personnes trouvées" hidden></ul>' +
      '</div>';
  }
  function brancherRecherche(root, nettoyer, choisirId) {
    var champ = root.querySelector('.cg-chercher-champ');
    var liste = root.querySelector('.cg-chercher-liste');
    var trouves = [], actif = -1;
    function fermer() { liste.hidden = true; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); actif = -1; }
    function marquer(i) {
      actif = i;
      CG.$$('[role="option"]', liste).forEach(function (o, j) { o.setAttribute('aria-selected', String(j === i)); });
      if (i >= 0) { champ.setAttribute('aria-activedescendant', 'cg-trouve-' + i); var o = liste.querySelector('#cg-trouve-' + i); if (o) o.scrollIntoView({ block: 'nearest' }); }
      else champ.removeAttribute('aria-activedescendant');
    }
    function chercher() {
      var q = sansAccent(champ.value).trim();
      if (!q) { fermer(); return; }
      var mots = q.split(/\s+/);
      trouves = D.persons.filter(function (p) {
        var t = sansAccent(CG.nom(p));
        return mots.every(function (m) { return t.indexOf(m) >= 0; });
      }).sort(function (a, b) {
        var pa = sansAccent(a.prenom).indexOf(mots[0]) === 0 ? 0 : 1, pb = sansAccent(b.prenom).indexOf(mots[0]) === 0 ? 0 : 1;
        return pa - pb || parAge(a, b);
      });
      var montres = trouves.slice(0, 8);
      liste.innerHTML = montres.length ? montres.map(function (p, i) {
        return '<li role="option" id="cg-trouve-' + i + '" aria-selected="false" data-trouve="' + CG.esc(p.id) + '">' +
          '<span class="cg-trouve-nom">' + CG.esc(CG.nom(p)) + '</span>' +
          '<span class="cg-trouve-meta">' + CG.esc(CG.vieTexte(p)) + ' · gén. ' + CG.romain(p.generation) + '</span></li>';
      }).join('') + (trouves.length > 8 ? '<li class="cg-trouve-plus" aria-hidden="true">' + (trouves.length - 8) + ' autres : précisez le nom</li>' : '') :
        '<li class="cg-trouve-plus">Personne de ce nom dans l’arbre</li>';
      liste.hidden = false;
      champ.setAttribute('aria-expanded', 'true');
      marquer(montres.length ? 0 : -1);
    }
    function choisir(id) { champ.value = ''; fermer(); champ.blur(); choisirId(id); }
    champ.addEventListener('input', chercher);
    champ.addEventListener('focus', function () { if (champ.value) chercher(); });
    champ.addEventListener('keydown', function (e) {
      var n = Math.min(trouves.length, 8);
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); if (liste.hidden) chercher(); marquer((actif + 1) % n); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); marquer((actif - 1 + n) % n); }
      else if (e.key === 'Enter') { e.preventDefault(); if (actif >= 0 && trouves[actif]) choisir(trouves[actif].id); }
      else if (e.key === 'Escape' && !liste.hidden) { e.stopPropagation(); fermer(); }
    });
    liste.addEventListener('mousedown', function (e) { e.preventDefault(); });
    liste.addEventListener('click', function (e) { var o = e.target.closest('[data-trouve]'); if (o) choisir(o.getAttribute('data-trouve')); });
    function dehors(e) { if (!e.target.closest('.cg-chercher')) fermer(); }
    document.addEventListener('click', dehors);
    nettoyer.push(function () { document.removeEventListener('click', dehors); });
  }

  function resumeFamille(F) {
    var r = F.racines[0], gens = {};
    D.persons.forEach(function (p) { if (p.generation) gens[p.generation] = 1; });
    return D.persons.length + ' personnes sur ' + Object.keys(gens).length + ' générations' +
      (r ? ', depuis ' + CG.esc(CG.prenom(r.p)) + ' (' + CG.esc(CG.vieTexte(r.p)) + ')' : '') + '.';
  }

  /* ---------- état gardé d'une visite à l'autre (on revient d'une fiche là où on était) ---------- */
  var ENS = { ouverts: {}, groupes: {}, tout: false, dernier: null, trouve: null };
  var etat = null;

  /* ================= vue d'ensemble : la page se remplit, la hauteur s'allonge, jamais la largeur =================
     À gauche (au-dessus sous 1024 px) : la lignée, de l'ancêtre le plus ancien jusqu'à la personne où la famille se divise
     en plusieurs branches. À droite : une carte par enfant de cette personne, ses descendants en liste à filets dedans ;
     les cartes se rangent en colonnes qui s'équilibrent en hauteur. La dernière génération est repliée en « +N ». */
  function vueEnsemble(root) {
    var F = foret();
    document.body.classList.remove('vue-pleine');
    var gmax = -Infinity;
    Object.keys(F.noeuds).forEach(function (id) { gmax = Math.max(gmax, F.noeuds[id].gen); });
    function ouvert(n) { if (ENS.ouverts[n.p.id] != null) return ENS.ouverts[n.p.id]; if (ENS.tout) return true; return n.gen <= gmax - 2; }
    function groupeOuvert(id) { return ENS.groupes[id] != null ? ENS.groupes[id] : ENS.tout; }

    /* la lignée : on descend tant qu'un seul enfant a une suite ; le pivot est la personne où la famille se divise */
    var racine = F.racines[0], lignee = [];
    for (var n = racine; n;) {
      lignee.push(n);
      var suites = n.kids.filter(function (k) { return k.kids.length; });
      n = suites.length === 1 ? suites[0] : null;
    }
    var pivot = lignee[lignee.length - 1];
    var autres = F.racines.slice(1);

    function cj(n) { return n.conj.length ? '<span class="cg-ens-cj">= ' + CG.esc(n.conj.map(CG.nom).join(', ')) + '</span>' : ''; }
    function nom(n, cls) {
      return '<a class="cg-ens-nom' + (cls ? ' ' + cls : '') + (n.p.placeholder ? ' cg-ens-nom--vide' : '') + '" href="#/arbre/' + CG.esc(n.p.id) + '" data-id="' + CG.esc(n.p.id) + '">' +
        '<span class="cg-ens-prenom">' + CG.esc(CG.prenom(n.p)) + '</span>' + cj(n) +
        '<span class="cg-ens-dates">' + datesNoeud(n.p) + '</span></a>';
    }
    function plus(n) {
      if (!n.kids.length) return '';
      var o = ouvert(n);
      return '<button type="button" class="cg-ens-plus" data-plier="' + CG.esc(n.p.id) + '" aria-expanded="' + o + '" aria-label="' +
        CG.esc((o ? 'Replier' : 'Afficher') + ' les ' + nbEnfants(n.kids.length) + ' de ' + CG.prenom(n.p)) + '">' +
        (o ? '−' : '+' + n.kids.length) + '</button>';
    }
    /* une liste à filets : chaque enfant pend au trait de ses parents, le trait a la forme du statut du lien */
    function liste(ns) {
      return '<ul class="cg-branche cg-ens-liste" role="list">' + ns.map(function (k, i) {
        var s = ns[i + 1] ? ' data-suite="' + statutLien(ns[i + 1].p) + '"' : '';
        return '<li data-statut="' + statutLien(k.p) + '"' + s + '>' + rangee(k) + '</li>';
      }).join('') + '</ul>';
    }
    function rangee(k) {
      return '<div class="cg-ens-rang' + (ENS.trouve === k.p.id ? ' est-trouve' : '') + '">' + nom(k) + plus(k) + '</div>' +
        (k.kids.length && ouvert(k) ? liste(k.kids) : '');
    }

    /* la lignée, génération par génération ; les frères et sœurs sans suite resserrés en « +N », qu'on déplie */
    var sDer = null;
    var htmlLignee = '<ol class="cg-ens-lignee" role="list">' + lignee.map(function (m, i) {
      var s = libelleGen(m.gen).replace(' siècle', '');
      var gen = '<span class="cg-ens-gen"><span class="ui-label">' + CG.romain(m.gen) + '</span>' + (s !== sDer ? '<span class="cg-ens-siecle">' + CG.esc(s) + '</span>' : '') + '</span>';
      sDer = s;
      var freres = i ? lignee[i - 1].kids.filter(function (k) { return k !== m; }) : [];
      var parentId = i ? lignee[i - 1].p.id : null;
      var note = '';
      if (freres.length) {
        var o = groupeOuvert(parentId);
        note = '<button type="button" class="cg-ens-note" data-groupe="' + CG.esc(parentId) + '" aria-expanded="' + o + '">' +
          (o ? 'Replier ' + (freres.length > 1 ? 'les frères et sœurs' : 'le frère ou la sœur') :
            (freres.length <= 2 ? '+ ' + CG.esc(freres.map(function (k) { return CG.prenom(k.p); }).join(', ')) : '+' + freres.length + ' frères et sœurs')) + '</button>' +
          (o ? liste(freres) : '');
      }
      var dernier = m === pivot && m.kids.length;
      var suite = lignee[i + 1] ? ' data-suite="' + statutLien(lignee[i + 1].p) + '"' : '';
      return '<li data-statut="' + (i ? statutLien(m.p) : 'fait') + '"' + suite + (dernier ? ' class="est-pivot"' : '') + '>' + gen +
        '<div class="cg-ens-qui"><div class="cg-ens-rang' + (ENS.trouve === m.p.id ? ' est-trouve' : '') + '">' + nom(m, 'cg-ens-nom--lignee') + '</div>' + note +
        (dernier ? '<p class="cg-ens-vers">Ses ' + CG.esc(nbEnfants(m.kids.length)) + '</p>' : '') + '</div></li>';
    }).join('') + '</ol>';

    /* une carte par enfant du pivot ; son trait du haut est le lien vers le pivot, avec la forme de son statut */
    var cartes = pivot.kids.map(function (k) {
      return '<article class="cg-ens-carte" data-statut="' + statutLien(k.p) + '">' +
        '<header class="cg-ens-carte-tete">' +
        '<div class="cg-ens-rang' + (ENS.trouve === k.p.id ? ' est-trouve' : '') + '">' + nom(k, 'cg-ens-nom--carte') + plus(k) + '</div>' +
        (k.kids.length ? '<p class="cg-ens-compte">' + nbEnfants(k.kids.length) + '</p>' : '') + '</header>' +
        (k.kids.length && ouvert(k) ? liste(k.kids) : '') + '</article>';
    }).join('');

    root.innerHTML = '<div class="ui-page cg-arbre cg-arbre--ens">' +
      '<header class="cg-arbre-tete">' +
      '<div class="cg-arbre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' + selecteurVues('ensemble') +
      '<p class="ui-meta">' + resumeFamille(F) + ' Touchez un nom pour voir sa famille.</p></div>' +
      '<div class="ui-actions cg-ens-outils">' + rechercheHTML() +
      '<button type="button" class="ui-btn ui-btn--2" data-ens-tout aria-pressed="' + !!ENS.tout + '">' + (ENS.tout ? 'Replier' : 'Tout déplier') + '</button>' +
      '<details class="cg-ens-legende"><summary class="ui-btn ui-btn--2">Lire les traits</summary><div class="cg-ens-legende-corps">' + CG.legende() + '</div></details>' +
      '</div></header>' +
      '<div class="cg-ens-corps">' +
      '<section class="cg-ens-zone-lignee" aria-label="La lignée"><h2 class="ui-label cg-ens-titre">La lignée</h2>' + htmlLignee + '</section>' +
      (pivot.kids.length ? '<section class="cg-ens-zone-branches" aria-label="' + CG.esc('Les enfants de ' + CG.prenom(pivot.p)) + '">' +
        '<h2 class="ui-label cg-ens-titre">Les enfants de ' + CG.esc(CG.prenom(pivot.p)) + ' · génération ' + CG.romain(pivot.gen + 1) + '</h2>' +
        '<div class="cg-ens-cartes">' + cartes + '</div></section>' : '') +
      '</div>' +
      (autres.length ? '<section class="cg-ens-autres" aria-label="Pas encore rattachés à l’arbre"><h2 class="ui-label cg-ens-titre">Pas encore rattachés à l’arbre</h2>' +
        '<div class="cg-ens-autres-liste">' + autres.map(function (r) { return '<div class="cg-ens-rang">' + nom(r) + plus(r) + '</div>' + (r.kids.length && ouvert(r) ? liste(r.kids) : ''); }).join('') + '</div></section>' : '') +
      '</div>';

    var arbre = root.querySelector('.cg-arbre');
    arbre.setAttribute('data-vue', 'ensemble');
    arbre.setAttribute('data-personnes', String(D.persons.length));

    function redessiner(ancre) {
      var el = ancre && root.querySelector('[data-plier="' + CSS.escape(ancre) + '"], [data-groupe="' + CSS.escape(ancre) + '"]');
      var y = el ? el.getBoundingClientRect().top : null;
      vueEnsemble(root);
      var neuf = ancre && root.querySelector('[data-plier="' + CSS.escape(ancre) + '"], [data-groupe="' + CSS.escape(ancre) + '"]');
      if (neuf && y != null) { window.scrollBy(0, neuf.getBoundingClientRect().top - y); neuf.focus({ preventScroll: true }); }
    }
    root.querySelector('.cg-arbre').addEventListener('click', function (e) {
      var b = e.target.closest('[data-plier]');
      if (b) { var id = b.getAttribute('data-plier'); ENS.ouverts[id] = !ouvert(F.noeuds[id]); redessiner(id); return; }
      var g = e.target.closest('[data-groupe]');
      if (g) { var p = g.getAttribute('data-groupe'); ENS.groupes[p] = !groupeOuvert(p); redessiner(p); return; }
      var a = e.target.closest('a[data-id]');
      if (a) ENS.dernier = a.getAttribute('data-id');
    });
    root.querySelector('[data-ens-tout]').addEventListener('click', function () {
      ENS.tout = !ENS.tout; ENS.ouverts = {}; ENS.groupes = {};
      var y = window.scrollY;
      vueEnsemble(root);
      window.scrollTo(0, y);
      var b = root.querySelector('[data-ens-tout]'); if (b) b.focus({ preventScroll: true });
    });
    function montrer(id, focus) {
      var a = root.querySelector('a[data-id="' + CSS.escape(id) + '"]');
      if (!a) return;
      var haut = CG.jetonNum('--hdr') + CG.jetonNum('--rail-h');
      var r = a.getBoundingClientRect();
      if (r.top < haut || r.bottom > window.innerHeight) window.scrollTo({ top: window.scrollY + r.top - haut - window.innerHeight / 3, behavior: 'auto' });
      if (focus) a.focus({ preventScroll: true });
    }
    /* recherche : on ouvre ce qui cache la personne, on la montre, sans quitter la vue d'ensemble */
    brancherRecherche(root, etat.nettoyer, function (id) {
      var m = F.noeuds[id] || CG.conjoints(CG.personne(id)).map(function (c) { return F.noeuds[c.id]; }).filter(Boolean)[0];
      if (!m) return;
      cheminVers(m).forEach(function (x, i, ch) {
        if (x === m) return;
        if (!ouvert(x)) ENS.ouverts[x.p.id] = true;
        var j = lignee.indexOf(x);
        if (j >= 0 && ch[i + 1] && lignee[j + 1] !== ch[i + 1] && x !== pivot) ENS.groupes[x.p.id] = true;
      });
      ENS.trouve = m.p.id; ENS.dernier = m.p.id;
      vueEnsemble(root);
      montrer(m.p.id, true);
    });
    /* retour d'une fiche : on retrouve la personne qu'on venait de toucher */
    if (ENS.dernier && !etat.vu) { etat.vu = true; requestAnimationFrame(function () { if (root.isConnected) montrer(ENS.dernier, false); }); }
  }

  /* ================= l'arbre complet : un arbre de descendance classique, toutes les personnes =================
     Mise en page par family-chart (donatso, MIT, sur d3 7) : couples côte à côte, enfants sous le couple, générations en rangées,
     remariages compris. Bibliothèque chargée à la demande depuis jsDelivr, version figée, intégrité SRI vérifiée par le navigateur
     (empreinte identique au paquet npm family-chart@0.9.0) : rien de tiers n'est copié dans le dépôt. */
  var FC = {
    src: 'https://cdn.jsdelivr.net/npm/family-chart@0.9.0/dist/family-chart.min.js',
    sri: 'sha384-NM8dDml1dIv0ER64ifVPPKyets2Cl2cM8nScTMGb4CwgjGziYwIrOT4W7AI6zc83',
    charge: null
  };
  function chargerFamilyChart() {
    if (window.f3) return Promise.resolve();
    if (FC.charge) return FC.charge;
    FC.charge = new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = FC.src; s.integrity = FC.sri; s.crossOrigin = 'anonymous';
      s.onload = function () { ok(); };
      s.onerror = function () { FC.charge = null; ko(new Error('family-chart')); };
      document.head.appendChild(s);
    });
    return FC.charge;
  }

  var COMPLET = { t: null, choisi: null };

  /* le sélecteur des deux vues, en tête de l'arbre */
  function selecteurVues(actif) {
    return '<nav class="cg-vues" aria-label="Deux façons de voir l’arbre">' +
      '<a class="cg-vues-lien" href="#/arbre"' + (actif === 'ensemble' ? ' aria-current="page"' : '') + '>Vue d’ensemble</a>' +
      '<a class="cg-vues-lien" href="#/arbre/complet"' + (actif === 'complet' ? ' aria-current="page"' : '') + '>Arbre complet</a>' +
      '</nav>';
  }

  /* les données au format de family-chart : liens rendus symétriques (enfants déduits des parents, conjoints dans les deux sens) */
  function donneesF3() {
    var par = {}, enfantsDe = {}, conj = {};
    D.persons.forEach(function (p) { par[p.id] = p; });
    D.persons.forEach(function (p) {
      (p.parents || []).forEach(function (x) { if (par[x]) (enfantsDe[x] = enfantsDe[x] || []).push(p.id); });
      (p.conjoints || []).forEach(function (c) {
        if (!par[c]) return;
        (conj[p.id] = conj[p.id] || {})[c] = 1;
        (conj[c] = conj[c] || {})[p.id] = 1;
      });
    });
    return D.persons.map(function (p) {
      return {
        id: p.id,
        data: { gender: p.sexe === 'F' ? 'F' : 'M' },
        rels: {
          parents: (p.parents || []).filter(function (x) { return par[x]; }).slice(0, 2),
          spouses: Object.keys(conj[p.id] || {}),
          children: (enfantsDe[p.id] || []).slice().sort(function (a, b) { return parAge(par[a], par[b]); })
        }
      };
    });
  }

  function vueComplet(root) {
    var F = foret();
    var racine = F.racines[0];
    document.body.classList.add('vue-pleine');
    root.innerHTML = '<div class="cg-plein cg-complet">' +
      '<div class="cg-barre">' +
      '<div class="cg-barre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' + selecteurVues('complet') + '</div>' +
      '<div class="ui-actions cg-barre-outils cg-complet-outils">' + rechercheHTML() +
      '<button type="button" class="ui-btn ui-btn--2" data-cc="tout">Tout voir</button>' +
      '<button type="button" class="ui-btn ui-btn--2" data-cc="recentrer">Recentrer</button>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-cc-zoom" data-cc="plus" aria-label="Rapprocher"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg></button>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-cc-zoom" data-cc="moins" aria-label="Éloigner"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg></button>' +
      '<details class="cg-ens-legende"><summary class="ui-btn ui-btn--2">Lire les traits</summary><div class="cg-ens-legende-corps">' + CG.legende() + '</div></details>' +
      '</div></div>' +
      '<div class="cg-complet-zone">' +
      '<div class="cg-complet-f3 f3" role="group" aria-label="Arbre de descendance complet, une rangée par génération"></div>' +
      '<div class="cg-complet-gens" aria-hidden="true"></div>' +
      '<p class="cg-complet-etat ui-meta" aria-live="polite">Chargement de l’arbre…</p>' +
      '<div class="cg-complet-mini" aria-hidden="true"><svg class="cg-complet-mini-svg"></svg></div>' +
      '<section class="cg-complet-fiche" aria-live="polite" hidden></section>' +
      '</div></div>';

    var arbre = root.querySelector('.cg-complet');
    arbre.setAttribute('data-vue', 'complet');
    arbre.setAttribute('data-personnes', String(D.persons.length));
    var zone = root.querySelector('.cg-complet-zone');
    var cont = root.querySelector('.cg-complet-f3');
    var gensEl = root.querySelector('.cg-complet-gens');
    var etatEl = root.querySelector('.cg-complet-etat');
    var mini = root.querySelector('.cg-complet-mini-svg');
    var fiche = root.querySelector('.cg-complet-fiche');
    var monRendu = etat;

    if (!racine) { etatEl.textContent = 'L’arbre est vide.'; return; }

    chargerFamilyChart().then(function () {
      if (etat !== monRendu || !cont.isConnected) return;
      etatEl.hidden = true;
      dessiner();
    }, function () {
      etatEl.innerHTML = 'L’arbre complet n’a pas pu se charger. <a href="#/arbre">Revenir à la vue d’ensemble</a>';
    });

    function dessiner() {
      var X = CG.jetonNum('--cg-cc-x'), Y = CG.jetonNum('--cg-cc-y');
      var chart = window.f3.createChart(cont, donneesF3())
        .setTransitionTime(0)
        .setCardXSpacing(X).setCardYSpacing(Y)
        .setAncestryDepth(0)
        .setShowSiblingsOfMain(false)
        .setSingleParentEmptyCard(false)   /* pas de case vide inventée pour un parent inconnu */
        .setSortChildrenFunction(function (a, b) { return parAge(CG.personne(a.id), CG.personne(b.id)); });
      chart.setCardHtml()
        .setCardInnerHtmlCreator(function (d) {
          var p = CG.personne(d.data.id);
          if (!p) return '<div></div>';
          return '<button type="button" class="cg-cc' + (p.placeholder ? ' cg-cc--vide' : '') + (COMPLET.choisi === p.id ? ' est-choisi' : '') + '" data-cc-id="' + CG.esc(p.id) + '" title="' + CG.esc(CG.nom(p)) + '" aria-label="' +
            CG.esc(CG.nom(p) + ', ' + CG.vieTexte(p) + ', génération ' + CG.romain(p.generation || 1)) + '">' +
            '<span class="cg-cc-prenom">' + CG.esc(CG.prenom(p)) + '</span>' +
            (p.nom && !p.placeholder ? '<span class="cg-cc-nom">' + CG.esc(p.nom) + '</span>' : '') +
            '<span class="cg-cc-dates">' + datesNoeud(p) + '</span></button>';
        })
        .setOnCardClick(function (e, d) { choisir(d.data.id); });
      chart.setAfterUpdate(function () { formes(); });
      chart.updateMainId(racine.p.id);
      chart.updateTree({ initial: true, tree_position: 'inherit' });

      var canvas = cont.querySelector('#f3Canvas');
      var zoom = canvas.__zoomObj;
      var cible = d3.select(canvas);
      var dur = CG.reduit() ? 0 : CG.jetonMs('--cg-d-panneau');

      /* les liens : la forme dit le statut, comme partout ailleurs */
      function formes() {
        d3.select(cont).selectAll('path.link').each(function (l) {
          if (!l) return;
          var st = 'fait';
          if (Array.isArray(l.source) && l.target && l.target.data) st = statutLien(CG.personne(l.target.data.id) || {});
          else if (!Array.isArray(l.source) && Array.isArray(l.target) && l.source && l.source.data) st = statutLien(CG.personne(l.source.data.id) || {});
          this.setAttribute('data-statut', st);
          this.setAttribute('data-lien', Array.isArray(l.source) || Array.isArray(l.target) ? 'filiation' : 'couple');
        });
      }
      formes();

      /* les positions de chaque case (une personne peut figurer deux fois : conjoint de deux branches) */
      var cases = [];
      d3.select(cont).selectAll('.card_cont').each(function (d) { if (d && d.data) cases.push({ id: d.data.id, x: d.x, y: d.y, depth: d.depth }); });
      var hors = D.persons.length - new Set(cases.map(function (c) { return c.id; })).size;
      if (hors > 0) {
        etatEl.hidden = false;
        etatEl.classList.add('cg-complet-note');
        etatEl.innerHTML = hors + (hors > 1 ? ' personnes pas encore reliées' : ' personne pas encore reliée') + ' à ' + CG.esc(CG.prenom(racine.p)) + ' : dans la <a href="#/arbre">vue d’ensemble</a>.';
      }
      var bx = d3.extent(cases, function (c) { return c.x; }), by = d3.extent(cases, function (c) { return c.y; });
      var CW = CG.jetonNum('--cg-cc-l'), CH = CG.jetonNum('--cg-cc-h'), GOUT = parseFloat(getComputedStyle(arbre).getPropertyValue('--cg-cc-gouttiere')) || 0;   /* lu sur la vue : plus étroit au téléphone */
      var gmin = racine.gen;

      var t = d3.zoomIdentity;
      zoom.scaleExtent([Math.min(cadreTout().k, 0.05), 2.5]).clickDistance(6)
        .filter(function (e) { return (e.type !== 'wheel' || e.ctrlKey) && !e.button; });
      zoom.on('zoom.cg', function (e) { t = e.transform; COMPLET.t = t; demander(); });
      /* molette et pavé tactile : on parcourt ; pincer ou Ctrl + molette zoome (pris en charge par d3-zoom) */
      canvas.addEventListener('wheel', function (e) {
        if (e.ctrlKey) return;
        e.preventDefault();
        cible.call(zoom.translateBy, -e.deltaX / t.k, -e.deltaY / t.k);
      }, { passive: false });

      function cadreTout() {
        var W = zone.clientWidth - GOUT, H = zone.clientHeight, m = CG.jetonNum('--s5');
        var w = bx[1] - bx[0] + CW, h = by[1] - by[0] + CH;
        var k = Math.min((W - m * 2) / w, (H - m * 2) / h, 1);
        return { k: k, x: GOUT + m + (W - m * 2 - k * w) / 2 - k * (bx[0] - CW / 2), y: m + (H - m * 2 - k * h) / 2 - k * (by[0] - CH / 2) };
      }
      function aller(tr, anime) { (anime && dur ? cible.transition().duration(dur).ease(d3.easeCubicOut) : cible).call(zoom.transform, tr); }
      function toutVoir(anime) { var c = cadreTout(); aller(d3.zoomIdentity.translate(c.x, c.y).scale(c.k), anime); }
      /* au départ : l'ancêtre en haut, à une taille où on lit, et la descendance qui s'ouvre dessous */
      function depart(anime) {
        var W = zone.clientWidth, k = CG.jetonNum('--cg-cc-zoom-depart');
        var c = cases.find(function (x) { return x.id === racine.p.id; });
        aller(d3.zoomIdentity.translate(GOUT + (W - GOUT) / 2 - k * c.x, CG.jetonNum('--s6') + k * CH / 2 - k * c.y).scale(k), anime);
      }
      function viser(id, anime) {
        var c = cases.find(function (x) { return x.id === id; });
        if (!c) return;
        var W = zone.clientWidth, H = zone.clientHeight, k = Math.max(t.k, 1);
        aller(d3.zoomIdentity.translate(GOUT + (W - GOUT) / 2 - k * c.x, H / 2 - k * c.y).scale(k), anime);
      }

      /* repères de génération à gauche, mini-carte en bas : redessinés à chaque mouvement, une fois par image */
      var prevu = false;
      var rangs = [];
      cases.forEach(function (c) { if (rangs.indexOf(c.depth) < 0) rangs.push(c.depth); });
      rangs.sort(function (a, b) { return a - b; });
      var miniK = 1, miniDim = null;
      function preparerMini() {
        var r = mini.getBoundingClientRect();
        if (!r.width) return;
        var w = bx[1] - bx[0] + CW, h = by[1] - by[0] + CH;
        miniK = Math.min(r.width / w, r.height / h);
        miniDim = { w: r.width, h: r.height, ox: (r.width - w * miniK) / 2 - miniK * (bx[0] - CW / 2), oy: (r.height - h * miniK) / 2 - miniK * (by[0] - CH / 2) };
        mini.innerHTML = cases.map(function (c) {
          return '<rect class="cg-mini-case" x="' + (miniDim.ox + miniK * (c.x - CW / 2)).toFixed(1) + '" y="' + (miniDim.oy + miniK * (c.y - CH / 2)).toFixed(1) +
            '" width="' + Math.max(1, miniK * CW).toFixed(1) + '" height="' + Math.max(1, miniK * CH).toFixed(1) + '"/>';
        }).join('') + '<rect class="cg-mini-vue" x="0" y="0" width="0" height="0"/>';
      }
      function poser() {
        prevu = false;
        var H = zone.clientHeight, sDer = null, fin = -Infinity;
        gensEl.textContent = '';
        rangs.forEach(function (dp) {
          var y = t.y + t.k * dp * Y;
          if (y < -20 || y > H) return;
          var g = gmin + dp, s = libelleGen(g).replace(' siècle', '');
          var el = document.createElement('span');
          el.className = 'cg-cc-gen';
          el.innerHTML = '<span class="ui-label">' + CG.romain(g) + '</span>' + (s !== sDer ? '<span class="cg-ens-siecle">' + CG.esc(s) + '</span>' : '');
          gensEl.appendChild(el);
          var top = y - el.offsetHeight / 2;
          if (top < fin) { el.remove(); return; }
          el.style.transform = 'translateY(' + Math.round(top) + 'px)';
          fin = top + el.offsetHeight; sDer = s;
        });
        if (miniDim) {
          var v = mini.querySelector('.cg-mini-vue');
          var x0 = (GOUT - t.x) / t.k, y0 = -t.y / t.k, x1 = (zone.clientWidth - t.x) / t.k, y1 = (H - t.y) / t.k;
          v.setAttribute('x', (miniDim.ox + miniK * x0).toFixed(1)); v.setAttribute('y', (miniDim.oy + miniK * y0).toFixed(1));
          v.setAttribute('width', Math.max(2, miniK * (x1 - x0)).toFixed(1)); v.setAttribute('height', Math.max(2, miniK * (y1 - y0)).toFixed(1));
        }
      }
      function demander() { if (!prevu) { prevu = true; requestAnimationFrame(poser); } }
      /* la mini-carte se touche : on y va */
      function versMini(e) {
        if (!miniDim) return;
        var r = mini.getBoundingClientRect();
        var wx = (e.clientX - r.left - miniDim.ox) / miniK, wy = (e.clientY - r.top - miniDim.oy) / miniK;
        aller(d3.zoomIdentity.translate(GOUT + (zone.clientWidth - GOUT) / 2 - t.k * wx, zone.clientHeight / 2 - t.k * wy).scale(t.k), false);
      }
      var tireMini = false;
      mini.addEventListener('pointerdown', function (e) { tireMini = true; mini.setPointerCapture(e.pointerId); versMini(e); });
      mini.addEventListener('pointermove', function (e) { if (tireMini) versMini(e); });
      mini.addEventListener('pointerup', function () { tireMini = false; });

      function choisir(id, opts) {
        opts = opts || {};
        var p = CG.personne(id);
        if (!p) return;
        COMPLET.choisi = id;
        CG.$$('.cg-cc', cont).forEach(function (b) { b.classList.toggle('est-choisi', b.getAttribute('data-cc-id') === id); });
        var cj = CG.conjoints(p), ks = CG.enfants(p.id);
        fiche.innerHTML = '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-fiche-fermer" aria-label="Fermer"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>' +
          '<p class="ui-label">Génération ' + CG.romain(p.generation || 1) + '</p>' +
          '<h2 class="cg-fiche-nom">' + CG.esc(CG.nom(p)) + '</h2>' +
          '<p class="cg-fiche-vie">' + CG.vie(p) + ' ' + CG.marque(p.statut, p.sources) + '</p>' +
          (cj.length ? '<p class="cg-fiche-fonction">= ' + cj.map(function (c) { return CG.esc(CG.nom(c)); }).join(', ') + '</p>' : '') +
          (ks.length ? '<p class="cg-fiche-fonction">' + nbEnfants(ks.length) + '</p>' : '') +
          '<div class="ui-actions"><a class="ui-btn" href="#/arbre/' + CG.esc(p.id) + '">Voir sa famille</a>' +
          '<a class="ui-btn ui-btn--2" href="#/personne/' + CG.esc(p.id) + '">Ouvrir la fiche</a></div>';
        fiche.hidden = false;
        if (opts.viser) viser(id, true);
        if (opts.focus) { var a = fiche.querySelector('.ui-btn:not(.cg-fiche-fermer)'); if (a) a.focus({ preventScroll: true }); }
      }
      function fermer() { fiche.hidden = true; COMPLET.choisi = null; CG.$$('.cg-cc.est-choisi', cont).forEach(function (b) { b.classList.remove('est-choisi'); }); }
      fiche.addEventListener('click', function (e) { if (e.target.closest('.cg-fiche-fermer')) fermer(); });
      function echap(e) { if (e.key === 'Escape' && !fiche.hidden && !document.querySelector('#bulle:not([hidden])')) fermer(); }
      document.addEventListener('keydown', echap);
      etat.nettoyer.push(function () { document.removeEventListener('keydown', echap); });

      root.querySelector('[data-cc="tout"]').addEventListener('click', function () { toutVoir(true); });
      root.querySelector('[data-cc="recentrer"]').addEventListener('click', function () { if (COMPLET.choisi) viser(COMPLET.choisi, true); else depart(true); });
      root.querySelector('[data-cc="plus"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1.4); });
      root.querySelector('[data-cc="moins"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1 / 1.4); });
      brancherRecherche(root, etat.nettoyer, function (id) {
        var cible2 = cases.some(function (c) { return c.id === id; }) ? id : null;
        if (!cible2) { etatEl.hidden = false; etatEl.innerHTML = CG.esc(CG.nom(CG.personne(id))) + ' n’est pas encore relié à l’arbre : <a href="#/arbre/' + CG.esc(id) + '">voir sa fiche de famille</a>.'; return; }
        choisir(id, { viser: true, focus: true });
      });
      function surTaille() { preparerMini(); demander(); }
      window.addEventListener('resize', surTaille);
      etat.nettoyer.push(function () { window.removeEventListener('resize', surTaille); });

      preparerMini();
      if (COMPLET.t) aller(COMPLET.t, false); else depart(false);
      if (COMPLET.choisi) choisir(COMPLET.choisi);
      demander();
    }
  }

  /* ================= détail : une personne au centre ================= */
  function vueDetail(root, id) {
    hauteurs = {};
    var reprise = etat.reprise;
    root.innerHTML = '<div class="ui-page cg-arbre">' +
      '<nav class="cg-fil" aria-label="Retour"><a href="#/arbre">← Toute la famille</a></nav>' +
      '<header class="cg-arbre-tete">' +
      '<div class="cg-arbre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' +
      '<p class="ui-meta">Touchez une personne pour la mettre au centre, touchez-la encore pour ouvrir sa fiche.</p></div>' +
      rechercheHTML() + '</header>' +
      '<div class="cg-arbre-corps">' +
      '<aside class="cg-arbre-cote">' +
      '<details class="cg-lignee"></details>' +
      '<div class="cg-arbre-legende"><p class="ui-label">Lire les traits</p>' + CG.legende() + '</div>' +
      '</aside>' +
      '<section class="cg-foyer" aria-label="Famille de la personne au centre"></section>' +
      '</div></div>';

    var arbre = root.querySelector('.cg-arbre');
    arbre.setAttribute('data-vue', 'detail');
    var foyer = root.querySelector('.cg-foyer');
    var ligneeEl = root.querySelector('.cg-lignee');
    var large = window.matchMedia('(min-width: 960px)');
    etat.centre = null;
    etat.ouverts = (reprise && reprise.ouverts) || {};
    etat.ligneeOuverte = reprise ? reprise.ligneeOuverte : null;

    function dessiner(id, opts) {
      opts = opts || {};
      var p = CG.personne(id);
      etat.centre = p.id;
      arbre.setAttribute('data-centre', p.id);
      arbre.setAttribute('data-personnes', String(D.persons.length));

      var par = CG.parents(p);
      var fratrie = par.length ? D.persons.filter(function (o) {
        return o.id === p.id || (o.parents || []).some(function (x) { return p.parents.indexOf(x) >= 0; });
      }).sort(parAge) : [p];
      foyer.innerHTML = blocParents(p) +
        '<div class="cg-fratrie' + (par.length ? '' : ' cg-fratrie--seul') + '">' +
        (par.length ? '<p class="ui-label cg-fratrie-titre">' + nbEnfants(fratrie.length) + '</p>' : '') +
        branche(replierFratrie(fratrie, p, etat.ouverts), etat.ouverts, 0, p) + '</div>';

      ligneeEl.innerHTML = blocLignee(p);
      ligneeEl.open = large.matches || !!etat.ligneeOuverte;

      if (opts.anime && !CG.reduit()) {
        foyer.classList.remove('est-arrive');
        void foyer.offsetWidth;
        foyer.classList.add('est-arrive');
      }
      if (opts.montrer) {
        /* la personne touchée reste à l'écran : on montre ses parents au-dessus si la place le permet */
        var haut = CG.jetonNum('--hdr') + CG.jetonNum('--rail-h') + CG.jetonNum('--s3');
        var r = foyer.getBoundingClientRect();
        var c = foyer.querySelector('.cg-centre').getBoundingClientRect();
        var cible = r.top;
        if (c.top - r.top + Math.min(c.height, window.innerHeight / 2) > window.innerHeight - haut) cible = c.top - CG.jetonNum('--s8');
        if (cible < haut || c.top > window.innerHeight - CG.jetonNum('--s8')) {
          window.scrollTo({ top: window.scrollY + cible - haut, behavior: CG.reduit() ? 'auto' : 'smooth' });
        }
        var t = foyer.querySelector('#cg-centre-nom');
        if (t) t.focus({ preventScroll: true });
      }
    }

    function centrer(id) {
      if (!CG.personne(id)) return;
      if (id === etat.centre) { location.hash = '#/personne/' + id; return; }
      dessiner(id, { anime: true, montrer: true });
      history.pushState(null, '', '#/arbre/' + id);
      ENS.dernier = id;
    }

    /* toucher : une personne la met au centre, la personne au centre ouvre sa fiche, « N enfants » déplie */
    root.addEventListener('click', function (e) {
      var dep = e.target.closest('[data-deplier]');
      if (dep) {
        var k = dep.getAttribute('data-deplier');
        if (etat.ouverts[k]) delete etat.ouverts[k]; else etat.ouverts[k] = 1;
        var y = dep.getBoundingClientRect().top;
        dessiner(etat.centre);
        var neuf = foyer.querySelector('[data-deplier="' + CSS.escape(k) + '"]');
        if (neuf) {
          window.scrollBy(0, neuf.getBoundingClientRect().top - y);
          neuf.focus({ preventScroll: true });
          var sous = neuf.closest('li') && neuf.closest('li').querySelector(':scope > .cg-branche');
          if (sous && !CG.reduit()) sous.classList.add('est-deplie');
        } else {
          var t0 = foyer.querySelector('#cg-centre-nom');
          if (t0) t0.focus({ preventScroll: true });
        }
        return;
      }
      var b = e.target.closest('[data-id]');
      if (b && root.contains(b) && !b.closest('.cg-chercher-liste')) { centrer(b.getAttribute('data-id')); return; }
      /* deuxième toucher : la carte de la personne au centre ouvre sa fiche (hors liens et boutons qu'elle porte) */
      var f = e.target.closest('[data-fiche]');
      if (f && !e.target.closest('a, button')) location.hash = '#/personne/' + f.getAttribute('data-fiche');
    });

    ligneeEl.addEventListener('toggle', function () { if (!large.matches) etat.ligneeOuverte = ligneeEl.open; });
    function surLarge() { ligneeEl.open = large.matches || !!etat.ligneeOuverte; }
    large.addEventListener('change', surLarge);
    etat.nettoyer.push(function () { large.removeEventListener('change', surLarge); });
    brancherRecherche(root, etat.nettoyer, centrer);

    dessiner((reprise && reprise.centre && CG.personne(reprise.centre) ? reprise.centre : id));
    ENS.dernier = etat.centre;
  }

  /* ---------- la vue ---------- */
  CG.views.arbre = {
    titre: 'L’arbre',
    render: function (root, args) {
      var reprise = this.reprise;
      etat = { nettoyer: [], reprise: reprise };
      if (args[0] === 'complet') { etat.mode = 'complet'; vueComplet(root); return; }
      var id = args[0] && CG.personne(args[0]) ? args[0] : (reprise && reprise.mode === 'detail' ? reprise.centre : null);
      if (id) { etat.mode = 'detail'; vueDetail(root, id); return; }
      etat.mode = 'ensemble';
      /* une donnée qui change (le chat écrit) redessine la page : pas de retour à la dernière personne touchée */
      if (reprise) etat.vu = true;
      vueEnsemble(root);
    },
    memoire: function () {
      if (!etat) return null;
      if (etat.mode === 'detail') return { mode: 'detail', centre: etat.centre, ouverts: etat.ouverts, ligneeOuverte: etat.ligneeOuverte };
      return { mode: etat.mode };
    },
    destroy: function () { if (etat) etat.nettoyer.forEach(function (f) { f(); }); etat = null; }
  };
})();
