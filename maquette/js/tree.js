/* Arbre. Deux échelles, toujours dans cet ordre : la famille entière d'abord, une personne ensuite.
   Vue d'ensemble (#/arbre) : toute la descendance depuis l'ancêtre le plus ancien.
     Bureau et tablette : arbre dessiné de gauche à droite, une colonne par génération, siècles en bandes ;
     on parcourt et on zoome (glisser, pincer, Ctrl + molette) ; les noms se posent selon la place, grandes branches d'abord.
     Téléphone et tablette debout (sous 960 px) : la même famille en arborescence verticale, générations I à IX ouvertes, chaque branche se replie.
   Détail (#/arbre/<id>) : la personne au centre, ses parents, sa fratrie, ses enfants, sa lignée ; retour à toute la famille.
   La forme du trait dit le statut du lien (plein, tirets, pointillés, double), jamais une couleur.
   Composants inventés (absents du kit ui-) : cg-ens (dessin d'ensemble), cg-plan (arborescence), cg-pers, cg-branche,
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
  var ENS = { t: null, choisi: null };
  var PLAN = { ouverts: {}, trouve: null, dernier: null, tout: null };
  var etat = null;
  var PLAN_OUVERT_JUSQUA = 9;   /* au téléphone, les générations I à IX ouvertes : on lit jusqu'à la Xe sans rien toucher */

  /* ================= vue d'ensemble, bureau et tablette : l'arbre de descendance dessiné ================= */
  function vueDessin(root) {
    var F = foret();
    document.body.classList.add('vue-pleine');
    root.innerHTML = '<div class="cg-plein cg-arbre-plein">' +
      '<div class="cg-barre">' +
      '<div class="cg-barre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' +
      '<p class="ui-meta">' + resumeFamille(F) + '</p></div>' +
      '<div class="ui-actions cg-barre-outils">' + rechercheHTML() +
      '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn" data-z="plus" aria-label="Rapprocher"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg></button>' +
      '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn" data-z="moins" aria-label="Éloigner"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg></button>' +
      '<button type="button" class="ui-btn ui-btn--2" data-z="tout">Tout voir</button>' +
      '</div></div>' +
      '<div class="cg-ens">' +
      '<svg class="cg-arbre-svg" role="img" aria-label="Arbre de descendance de la famille, une colonne par génération"><g class="cg-arbre-monde"></g></svg>' +
      '<div class="cg-ens-gens" aria-hidden="true"></div>' +
      '<div class="cg-ens-noms"></div>' +
      '<details class="cg-ens-legende"><summary class="ui-label">Lire les traits</summary>' + CG.legende() + '</details>' +
      '<section class="cg-ens-fiche" aria-live="polite" hidden></section>' +
      '</div></div>';

    var zone = root.querySelector('.cg-ens');
    var svgEl = root.querySelector('.cg-arbre-svg');
    var svg = d3.select(svgEl);
    var monde = svg.select('.cg-arbre-monde');
    var nomsEl = root.querySelector('.cg-ens-noms');
    var gensEl = root.querySelector('.cg-ens-gens');
    var fiche = root.querySelector('.cg-ens-fiche');
    var arbre = root.querySelector('.cg-arbre-plein');
    arbre.setAttribute('data-vue', 'ensemble');
    arbre.setAttribute('data-personnes', String(D.persons.length));

    var COL = CG.jetonNum('--cg-ens-col'), L1 = CG.jetonNum('--cg-ens-ligne');
    var EF = CG.jetonNum('--cg-ens-ecart'), EC = CG.jetonNum('--cg-ens-ecart-cousins'), COUDE = CG.jetonNum('--cg-ens-coude');
    var POINT = CG.jetonNum('--cg-ens-point'), GEN_ECART = CG.jetonNum('--cg-ens-gen-ecart');

    /* mise en page : d3.tree range les branches sans chevauchement, la colonne vient de la génération */
    /* la dernière génération, la plus nombreuse : une fratrie de trois enfants ou plus se range en colonnes côte à côte,
       au-delà de la dernière colonne ; l'arbre perd en hauteur ce qu'il prend en largeur, et aucune génération ne se mélange à une autre */
    var SOUS = CG.jetonNum('--cg-ens-sous-col');
    var gmax = d3.max(Object.keys(F.noeuds), function (id) { return F.noeuds[id].gen; });
    Object.keys(F.noeuds).forEach(function (id) {
      var n = F.noeuds[id];
      n.paquet = null;
      /* seulement si tous les liens sont des faits : un lien incertain garde son propre trait */
      if (n.kids.length >= 3 && n.kids.every(function (k) { return !k.kids.length && k.gen === gmax && statutLien(k.p) === 'fait'; })) {
        var c = Math.min(4, Math.ceil(n.kids.length / 2));
        n.paquet = { c: c, r: Math.ceil(n.kids.length / c) };
      }
    });
    function hautN(n) { return n.paquet ? Math.max(L1, n.paquet.r * L1 + (n.paquet.r - 1) * EF) : L1; }
    var h = d3.hierarchy({ kids: F.racines }, function (d) { return d.paquet ? null : d.kids; });
    d3.tree().nodeSize([1, COL]).separation(function (a, b) { return (hautN(a.data) + hautN(b.data)) / 2 + (a.parent === b.parent ? EF : EC); })(h);
    var gmin = Infinity, liste = [];
    h.descendants().forEach(function (d) { if (d.depth) { gmin = Math.min(gmin, d.data.gen); liste.push(d.data); } });
    h.descendants().forEach(function (d) {
      if (!d.depth) return;
      var n = d.data;
      n.X = (n.gen - gmin) * COL; n.Y = d.x;
      if (n.paquet) {
        var haut0 = n.Y - hautN(n) / 2 + L1 / 2;
        /* rangés par colonnes, de haut en bas puis de gauche à droite : chaque colonne pend à une barre posée au-dessus */
        n.paquet.haut = haut0 - L1 / 2;
        n.kids.forEach(function (k, i) {
          k.col = Math.floor(i / n.paquet.r);
          k.X = (k.gen - gmin) * COL + k.col * SOUS;
          k.Y = haut0 + (i % n.paquet.r) * (L1 + EF);
          liste.push(k);
        });
      }
    });
    var minY = d3.min(liste, function (n) { return n.Y - L1 / 2; }), maxY = d3.max(liste, function (n) { return n.Y + L1 / 2; });
    var maxX = d3.max(liste, function (n) { return n.X; }) + CG.jetonNum('--cg-ens-etiquette-l');

    /* siècles : une bande par siècle, une sur deux légèrement teintée */
    var gens = [];
    liste.forEach(function (n) { if (gens.indexOf(n.gen) < 0) gens.push(n.gen); });
    gens.sort(function (a, b) { return a - b; });
    var bandes = [];
    gens.forEach(function (g) {
      var s = libelleGen(g);
      var b = bandes[bandes.length - 1];
      if (b && b.s === s) b.fin = g; else bandes.push({ s: s, debut: g, fin: g });
    });
    var bandesG = monde.append('g').attr('class', 'cg-ens-bandes');
    bandes.forEach(function (b, i) {
      if (i % 2 === 0) return;
      bandesG.append('rect').attr('class', 'cg-ens-bande')
        .attr('x', (b.debut - gmin) * COL - COUDE * 1.5).attr('width', (b.fin - b.debut + 1) * COL)
        .attr('y', minY - COL).attr('height', maxY - minY + COL * 2);
    });

    /* liens : du point du parent, un coude avant la colonne de l'enfant ; la forme dit le statut */
    var liensG = monde.append('g').attr('class', 'cg-ens-liens');
    var R = CG.jetonNum('--s2');
    liste.forEach(function (n) {
      if (!n.haut) return;
      var a = n.haut, xm = n.X - COUDE, d;
      if (a.paquet) return;   /* fratrie groupée : un seul filet vers son cadre, tracé plus bas */
      if (Math.abs(n.Y - a.Y) < 1) d = 'M' + a.X + ' ' + a.Y + 'H' + n.X;
      else {
        var s = n.Y > a.Y ? 1 : -1, r = Math.min(R, Math.abs(n.Y - a.Y) / 2);
        d = 'M' + a.X + ' ' + a.Y + 'H' + (xm - r) + 'Q' + xm + ' ' + a.Y + ' ' + xm + ' ' + (a.Y + s * r) +
          'V' + (n.Y - s * r) + 'Q' + xm + ' ' + n.Y + ' ' + (xm + r) + ' ' + n.Y + 'H' + n.X;
      }
      var st = statutLien(n.p);
      n.lien = liensG.append('path').attr('class', 'cg-ens-lien').attr('data-statut', st).attr('d', d);
      if (st === 'legende') n.creux = liensG.append('path').attr('class', 'cg-ens-lien-creux').attr('d', d);
    });
    /* fratries groupées : le filet du parent entre dans un cadre fin qui tient les enfants ensemble */
    liste.forEach(function (n) {
      if (!n.paquet) return;
      var x0 = n.kids[0].X - COUDE / 2, pq = n.paquet;
      var hBloc = pq.r * L1 + (pq.r - 1) * EF;
      n.lien = liensG.append('path').attr('class', 'cg-ens-lien').attr('data-statut', 'fait').attr('d', 'M' + n.X + ' ' + n.Y + 'H' + x0);
      liensG.append('rect').attr('class', 'cg-ens-fratrie')
        .attr('x', x0).attr('y', pq.haut - EF).attr('width', pq.c * SOUS - COUDE).attr('height', hBloc + EF * 2);
    });
    var points = monde.append('g').attr('class', 'cg-ens-points').selectAll('circle').data(liste).enter().append('circle')
      .attr('class', function (n) { return 'cg-ens-point' + (n.p.placeholder ? ' est-vide' : ''); })
      .attr('data-id', function (n) { return n.p.id; })
      .attr('cx', function (n) { return n.X; }).attr('cy', function (n) { return n.Y; });

    /* noms : à taille fixe, posés par ordre d'importance (la personne choisie et ses ancêtres, puis les grandes branches) tant qu'ils ne se chevauchent pas */
    nomsEl.innerHTML = liste.map(function (n) {
      return '<button type="button" class="cg-ens-n' + (n.p.placeholder ? ' cg-ens-n--vide' : '') + '" data-ens="' + CG.esc(n.p.id) + '" hidden aria-label="' +
        CG.esc(CG.nom(n.p) + ', ' + CG.vieTexte(n.p) + ', génération ' + CG.romain(n.gen)) + '">' +
        '<span class="cg-ens-prenom">' + CG.esc(CG.prenom(n.p)) + '</span>' +
        (n.conj.length ? '<span class="cg-ens-cj">= ' + CG.esc(n.conj.map(CG.prenom).join(', ')) + '</span>' : '') +
        '<span class="cg-ens-dates">' + datesNoeud(n.p) + '</span>' +
        '</button>';
    }).join('');
    var boutons = {};
    CG.$$('.cg-ens-n', nomsEl).forEach(function (b) { boutons[b.getAttribute('data-ens')] = b; });
    /* mesure une fois, tous visibles mais transparents */
    /* deux mesures : le nom complet (prénom, conjoint, dates) et, de loin, le prénom seul */
    nomsEl.classList.add('est-mesure');
    CG.$$('.cg-ens-n', nomsEl).forEach(function (b) { b.hidden = false; });
    liste.forEach(function (n) { var b = boutons[n.p.id]; n.wl = b.offsetWidth; n.h = b.offsetHeight; });
    nomsEl.classList.add('est-loin');
    liste.forEach(function (n) { var b = boutons[n.p.id]; n.wc = b.offsetWidth; b.hidden = true; });
    nomsEl.classList.toggle('est-mesure', false);
    nomsEl.classList.toggle('est-loin', false);
    var LOIN = CG.jetonNum('--cg-ens-loin'), loin = null;

    var ordre = liste.slice().sort(function (a, b) { return b.desc - a.desc || a.gen - b.gen || a.Y - b.Y; });
    function prioritaires() {
      var n = ENS.choisi && F.noeuds[ENS.choisi];
      return n ? cheminVers(n).reverse() : [];
    }

    var t = d3.zoomIdentity, prevu = false;
    function poser() {
      prevu = false;
      var W = zone.clientWidth, H = zone.clientHeight, k = t.k;
      svgEl.style.setProperty('--k', k);
      if (loin !== (k < LOIN)) { loin = k < LOIN; nomsEl.classList.toggle('est-loin', loin); }
      liste.forEach(function (n) { n.w = loin ? n.wc : n.wl; });
      points.attr('r', Math.min(POINT, L1 * k / 4) / k);
      var places = [], marge = CG.jetonNum('--s1'), vus = {};
      var bas = H - CG.jetonNum('--s8');
      function essayer(n) {
        if (vus[n.p.id]) return;
        vus[n.p.id] = 1;
        var b = boutons[n.p.id];
        var x = t.x + k * n.X + POINT + marge, y = t.y + k * n.Y - n.h / 2;
        var ok = x < W && x + n.w > 0 && y < bas && y > GEN_ECART;
        if (ok) for (var i = 0; i < places.length; i++) {
          var o = places[i];
          if (x < o.x + o.w + marge && x + n.w + marge > o.x && y < o.y + o.h && y + n.h > o.y) { ok = false; break; }
        }
        if (!ok) { if (!b.hidden) b.hidden = true; return; }
        places.push({ x: x, y: y, w: n.w, h: n.h });
        b.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
        if (b.hidden) b.hidden = false;
      }
      prioritaires().forEach(essayer);
      ordre.forEach(essayer);
      /* bandeau des générations : numéro et siècle au-dessus de chaque colonne, tant qu'ils ont la place */
      gensEl.textContent = '';
      var fin = -Infinity, sDer = null, ecart = CG.jetonNum('--s4');
      gens.forEach(function (g) {
        var x = t.x + k * (g - gmin) * COL;
        var s = libelleGen(g);
        if (x < -GEN_ECART || x > W || x < fin + ecart) return;
        var el = document.createElement('span');
        el.className = 'cg-ens-gen';
        el.style.transform = 'translateX(' + Math.round(x) + 'px)';
        el.innerHTML = '<span class="ui-label">' + CG.romain(g) + '</span>' + (s !== sDer ? '<span class="cg-ens-siecle">' + CG.esc(s) + '</span>' : '');
        gensEl.appendChild(el);
        fin = x + el.offsetWidth;
        if (s !== sDer) sDer = s;
      });
    }
    function demander() { if (!prevu) { prevu = true; requestAnimationFrame(poser); } }

    var dur = CG.reduit() ? 0 : CG.jetonMs('--cg-d-panneau');
    /* les noms gardent leur taille à l'écran : le cadrage leur réserve la place à droite */
    var maxXp = d3.max(liste, function (n) { return n.X; });
    var bord = d3.max(liste.filter(function (n) { return n.X === maxXp; }), function (n) { return n.wc; }) || 0;
    function borneMin() {
      var W = zone.clientWidth, H = zone.clientHeight, m = CG.jetonNum('--s6');
      return Math.min((W - m * 2 - bord) / (maxXp + COUDE * 2), (H - GEN_ECART - m) / (maxY - minY));
    }
    /* le geste se prend sur toute la zone, noms compris : on peut glisser en partant d'un nom ; pas depuis les panneaux */
    var cible = d3.select(zone);
    var zoom = d3.zoom().scaleExtent([Math.min(borneMin() * 0.8, 0.5), 2.5]).clickDistance(6)
      .filter(function (e) { return e.type !== 'wheel' && !e.button && !e.target.closest('.cg-ens-fiche, .cg-ens-legende'); })
      .on('zoom', function (e) { t = e.transform; ENS.t = t; monde.attr('transform', t); demander(); });
    cible.call(zoom).on('dblclick.zoom', null);
    /* molette et pavé tactile : on parcourt ; pincer (ou Ctrl + molette) zoome, en douceur, sous le pointeur */
    zone.addEventListener('wheel', function (e) {
      if (e.target.closest('.cg-ens-fiche, .cg-ens-legende')) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        var r = zone.getBoundingClientRect();
        cible.call(zoom.scaleBy, Math.pow(2, -e.deltaY * (e.deltaMode ? 0.05 : 0.002) * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? 5 : 1)), [e.clientX - r.left, e.clientY - r.top]);
      } else cible.call(zoom.translateBy, -e.deltaX / t.k, -e.deltaY / t.k);
    }, { passive: false });

    function toutVoir(anime) {
      var W = zone.clientWidth, H = zone.clientHeight;
      var k = borneMin();
      var tr = d3.zoomIdentity.translate((W - bord - k * (maxXp + COUDE * 2)) / 2 + k * COUDE * 2, GEN_ECART + (H - GEN_ECART - k * (maxY - minY)) / 2 - k * minY).scale(k);
      (anime ? cible.transition().duration(dur).ease(d3.easeCubicOut) : cible).call(zoom.transform, tr);
    }
    function viser(n, k) {
      var W = zone.clientWidth, H = zone.clientHeight;
      k = k || Math.max(t.k, 1);
      var tr = d3.zoomIdentity.translate(W * 0.38 - k * n.X, (H + GEN_ECART) / 2 - k * n.Y).scale(k);
      cible.transition().duration(dur).ease(d3.easeCubicOut).call(zoom.transform, tr);
    }

    function choisir(id, opts) {
      opts = opts || {};
      var n = F.noeuds[id] || (CG.personne(id) && CG.conjoints(CG.personne(id)).map(function (c) { return F.noeuds[c.id]; }).filter(Boolean)[0]);
      if (!n) return;
      var p = CG.personne(id);
      ENS.choisi = n.p.id;
      var chemin = cheminVers(n);
      liste.forEach(function (m) {
        var dans = chemin.indexOf(m) >= 0;
        if (m.lien) m.lien.classed('est-chemin', dans);
        boutons[m.p.id].classList.toggle('est-choisi', m === n);
        boutons[m.p.id].classList.toggle('est-chemin', dans && m !== n);
      });
      var cj = CG.conjoints(p), ks = CG.enfants(p.id);
      fiche.innerHTML = '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-fiche-fermer" aria-label="Fermer"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>' +
        '<p class="ui-label">Génération ' + CG.romain(p.generation || n.gen) + '</p>' +
        '<h2 class="cg-fiche-nom">' + CG.esc(CG.nom(p)) + '</h2>' +
        '<p class="cg-fiche-vie">' + CG.vie(p) + ' ' + CG.marque(p.statut, p.sources) + '</p>' +
        (cj.length ? '<p class="cg-fiche-fonction">= ' + cj.map(function (c) { return CG.esc(CG.nom(c)); }).join(', ') + '</p>' : '') +
        (ks.length ? '<p class="cg-fiche-fonction">' + nbEnfants(ks.length) + '</p>' : '') +
        '<div class="ui-actions"><a class="ui-btn" href="#/arbre/' + CG.esc(p.id) + '">Voir sa famille</a>' +
        '<a class="ui-btn ui-btn--2" href="#/personne/' + CG.esc(p.id) + '">Ouvrir la fiche</a></div>';
      fiche.hidden = false;
      demander();
      if (opts.viser) viser(n);
      if (opts.focus) { var a = fiche.querySelector('.ui-btn'); if (a) a.focus({ preventScroll: true }); }
    }
    function fermerFiche() {
      fiche.hidden = true; ENS.choisi = null;
      liste.forEach(function (m) { if (m.lien) m.lien.classed('est-chemin', false); boutons[m.p.id].classList.remove('est-choisi', 'est-chemin'); });
      demander();
    }
    fiche.addEventListener('click', function (e) { if (e.target.closest('.cg-fiche-fermer')) fermerFiche(); });
    nomsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-ens]'); if (b) choisir(b.getAttribute('data-ens'), { focus: false }); });
    points.on('click', function (e, n) { choisir(n.p.id, { viser: t.k < 0.6 }); });
    function echap(e) { if (e.key === 'Escape' && !fiche.hidden && !document.querySelector('#bulle:not([hidden])')) fermerFiche(); }
    document.addEventListener('keydown', echap);
    etat.nettoyer.push(function () { document.removeEventListener('keydown', echap); });

    root.querySelector('[data-z="plus"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1.4); });
    root.querySelector('[data-z="moins"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1 / 1.4); });
    root.querySelector('[data-z="tout"]').addEventListener('click', function () { toutVoir(true); });
    brancherRecherche(root, etat.nettoyer, function (id) { choisir(id, { viser: true, focus: true }); });

    function surTaille() { demander(); }
    window.addEventListener('resize', surTaille);
    etat.nettoyer.push(function () { window.removeEventListener('resize', surTaille); });
    etat.svgEl = svgEl;

    if (ENS.t) cible.call(zoom.transform, ENS.t); else toutVoir(false);
    if (ENS.choisi && (F.noeuds[ENS.choisi])) choisir(ENS.choisi); else ENS.choisi = null;
    poser();
  }

  /* ================= vue d'ensemble, téléphone : toute la famille en arborescence verticale ================= */
  function vuePlan(root) {
    var F = foret();
    document.body.classList.remove('vue-pleine');
    root.innerHTML = '<div class="ui-page cg-arbre cg-arbre--plan">' +
      '<header class="cg-arbre-tete">' +
      '<div class="cg-arbre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' +
      '<p class="ui-meta">' + resumeFamille(F) + ' Touchez un nom pour voir la personne.</p></div>' +
      rechercheHTML() +
      '<button type="button" class="ui-btn ui-btn--2 cg-plan-tout" data-plan-tout></button>' +
      '</header>' +
      '<nav class="cg-plan-zone" aria-label="Toute la famille, génération par génération"></nav>' +
      '<div class="cg-arbre-legende"><p class="ui-label">Lire les traits</p>' + CG.legende() + '</div>' +
      '</div>';
    var arbre = root.querySelector('.cg-arbre');
    arbre.setAttribute('data-vue', 'ensemble');
    arbre.setAttribute('data-personnes', String(D.persons.length));
    var zoneEl = root.querySelector('.cg-plan-zone');
    var toutBtn = root.querySelector('[data-plan-tout]');

    function ouvert(n) {
      if (PLAN.ouverts[n.p.id] != null) return PLAN.ouverts[n.p.id];
      if (PLAN.tout != null) return PLAN.tout;
      return n.gen <= PLAN_OUVERT_JUSQUA;
    }
    function ligne(n) {
      var ks = n.kids, ouv = ks.length && ouvert(n);
      var h = '<div class="cg-plan-rang' + (PLAN.trouve === n.p.id ? ' est-trouve' : '') + (n.p.placeholder ? ' cg-plan-rang--vide' : '') + '"' +
        (ouv ? ' data-vers="' + statutLien(ks[0].p) + '"' : '') + '>';
      h += ks.length ? '<button type="button" class="cg-plan-plier" data-plier="' + CG.esc(n.p.id) + '" aria-expanded="' + (ouv ? 'true' : 'false') + '" aria-label="' +
        CG.esc((ouv ? 'Replier' : 'Déplier') + ' les ' + nbEnfants(ks.length) + ' de ' + CG.prenom(n.p)) + '"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 6l4 4-4 4"/></svg></button>' :
        '<span class="cg-plan-feuille" aria-hidden="true"></span>';
      h += '<a class="cg-plan-n" href="#/arbre/' + CG.esc(n.p.id) + '" data-plan="' + CG.esc(n.p.id) + '">' +
        '<span class="cg-plan-l1"><span class="cg-plan-prenom">' + CG.esc(CG.prenom(n.p)) + '</span><span class="cg-plan-gen">' + CG.romain(n.gen) + '</span></span>' +
        '<span class="cg-plan-l2"><span class="cg-plan-dates">' + datesNoeud(n.p) + '</span>' + (ks.length && !ouv ? '<span class="cg-plan-nb">' + nbEnfants(ks.length) + '</span>' : '') + '</span>' +
        (n.conj.length ? '<span class="cg-plan-cj">= ' + CG.esc(n.conj.map(CG.nom).join(', ')) + '</span>' : '') +
        '</a></div>';
      if (ouv) h += liste(ks, ks.length === 1);
      return h;
    }
    /* un enfant unique continue la ligne sans retrait : la lignée ne s'enfonce pas pour rien */
    function liste(ns, suite) {
      return '<ul class="cg-branche cg-plan' + (suite ? ' cg-plan--suite' : '') + '" role="list">' + ns.map(function (n, i) {
        var s = ns[i + 1] ? ' data-suite="' + statutLien(ns[i + 1].p) + '"' : '';
        return '<li data-statut="' + (n.haut ? statutLien(n.p) : 'fait') + '"' + s + (n.haut ? '' : ' class="est-racine"') + '>' + ligne(n) + '</li>';
      }).join('') + '</ul>';
    }
    function dessiner() {
      zoneEl.innerHTML = liste(F.racines, false);
      var tous = Object.keys(F.noeuds).every(function (id) { var n = F.noeuds[id]; return !n.kids.length || ouvert(n); });
      toutBtn.textContent = tous ? 'Replier' : 'Tout déplier';
      toutBtn.setAttribute('data-plan-tout', tous ? 'replier' : 'deplier');
    }
    dessiner();

    zoneEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plier]');
      if (b) {
        var id = b.getAttribute('data-plier'), n = F.noeuds[id];
        PLAN.ouverts[id] = !ouvert(n);
        var y = b.getBoundingClientRect().top;
        dessiner();
        var nb = zoneEl.querySelector('[data-plier="' + CSS.escape(id) + '"]');
        if (nb) {
          window.scrollBy(0, nb.getBoundingClientRect().top - y);
          nb.focus({ preventScroll: true });
          var sous = nb.closest('li').querySelector(':scope > .cg-plan');
          if (sous && !CG.reduit()) sous.classList.add('est-deplie');
        }
        return;
      }
      var a = e.target.closest('[data-plan]');
      if (a) PLAN.dernier = a.getAttribute('data-plan');
    });
    toutBtn.addEventListener('click', function () {
      PLAN.tout = toutBtn.getAttribute('data-plan-tout') === 'deplier';
      PLAN.ouverts = {};
      dessiner();
    });
    function montrer(id, rang) {
      var a = zoneEl.querySelector('[data-plan="' + CSS.escape(id) + '"]');
      if (!a) return;
      var haut = CG.jetonNum('--hdr') + CG.jetonNum('--rail-h');
      window.scrollTo({ top: window.scrollY + a.getBoundingClientRect().top - haut - (rang ? CG.jetonNum('--s8') : window.innerHeight / 3), behavior: 'auto' });
      if (rang) a.focus({ preventScroll: true });
    }
    brancherRecherche(root, etat.nettoyer, function (id) {
      var n = F.noeuds[id] || CG.conjoints(CG.personne(id)).map(function (c) { return F.noeuds[c.id]; }).filter(Boolean)[0];
      if (!n) return;
      cheminVers(n).forEach(function (m) { if (m !== n) PLAN.ouverts[m.p.id] = true; });
      PLAN.trouve = n.p.id;
      dessiner();
      montrer(n.p.id, true);
    });
    /* retour d'une fiche : on retrouve la personne qu'on venait de toucher */
    if (PLAN.dernier) requestAnimationFrame(function () { if (zoneEl.isConnected) montrer(PLAN.dernier, false); });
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
      ENS.choisi = id; PLAN.dernier = id;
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
    ENS.choisi = etat.centre; PLAN.dernier = etat.centre;
  }

  /* ---------- la vue ---------- */
  var tablette = window.matchMedia('(min-width: 960px)');   /* dessin dès la tablette couchée ; debout et au téléphone, l'arborescence */

  CG.views.arbre = {
    titre: 'L’arbre',
    render: function (root, args) {
      var reprise = this.reprise;
      var vue = this;
      etat = { nettoyer: [], reprise: reprise };
      var id = args[0] && CG.personne(args[0]) ? args[0] : (reprise && reprise.mode === 'detail' ? reprise.centre : null);
      if (id) { etat.mode = 'detail'; vueDetail(root, id); return; }
      etat.mode = tablette.matches ? 'dessin' : 'plan';
      if (etat.mode === 'dessin') vueDessin(root); else vuePlan(root);
      /* on passe de la tablette au téléphone (ou l'inverse) : la vue d'ensemble change de forme */
      function bascule() { vue.destroy(); window.scrollTo(0, 0); vue.render(root, []); }
      tablette.addEventListener('change', bascule);
      etat.nettoyer.push(function () { tablette.removeEventListener('change', bascule); });
    },
    memoire: function () {
      if (!etat) return null;
      if (etat.mode === 'detail') return { mode: 'detail', centre: etat.centre, ouverts: etat.ouverts, ligneeOuverte: etat.ligneeOuverte };
      return { mode: etat.mode };
    },
    destroy: function () { if (etat) etat.nettoyer.forEach(function (f) { f(); }); etat = null; }
  };
})();
