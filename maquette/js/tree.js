/* Arbre. Deux échelles, toujours dans cet ordre : la famille entière d'abord, une personne ensuite.
   Vue d'ensemble (#/arbre) : toute la descendance depuis l'ancêtre le plus ancien.
     Bureau et tablette couchée : arbre dessiné de haut en bas, une rangée par génération, repères dans la marge ;
     la lignée descend en colonne, les branches s'ouvrent vers la droite, la dernière génération en « +N » qu'on déplie ;
     on parcourt et on zoome (glisser, pincer, Ctrl + molette) ; les ancêtres qui ont une suite sont toujours nommés.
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
      '<button type="button" class="ui-btn ui-btn--2" data-ens-tout></button>' +
      '<details class="cg-ens-legende"><summary class="ui-btn ui-btn--2">Lire les traits</summary><div class="cg-ens-legende-corps">' + CG.legende() + '</div></details>' +
      '</div></div>' +
      '<div class="cg-ens">' +
      '<svg class="cg-arbre-svg" role="img" aria-label="Arbre de la famille, une rangée par génération"><g class="cg-arbre-monde"></g></svg>' +
      '<div class="cg-ens-noms"></div>' +
      '<div class="cg-ens-gens" aria-hidden="true"></div>' +
      '<section class="cg-ens-fiche" aria-live="polite" hidden></section>' +
      '</div></div>';

    var zone = root.querySelector('.cg-ens');
    var svgEl = root.querySelector('.cg-arbre-svg');
    var monde = d3.select(svgEl).select('.cg-arbre-monde');
    var nomsEl = root.querySelector('.cg-ens-noms');
    var gensEl = root.querySelector('.cg-ens-gens');
    var fiche = root.querySelector('.cg-ens-fiche');
    var toutBtn = root.querySelector('[data-ens-tout]');
    var arbre = root.querySelector('.cg-arbre-plein');
    arbre.setAttribute('data-vue', 'ensemble');
    arbre.setAttribute('data-personnes', String(D.persons.length));

    var SLOT = CG.jetonNum('--cg-ens-col'), ROW = CG.jetonNum('--cg-ens-rang'), PAS = CG.jetonNum('--cg-ens-ligne');
    var RETRAIT = CG.jetonNum('--cg-ens-retrait'), POINT = CG.jetonNum('--cg-ens-point'), GOUT = CG.jetonNum('--cg-ens-gouttiere');
    var MARGE = CG.jetonNum('--s5'), ECART = CG.jetonNum('--s2'), ETIQ = CG.jetonNum('--cg-ens-etiquette-max');
    var gmin = Infinity, gmax = -Infinity;
    Object.keys(F.noeuds).forEach(function (id) { var g = F.noeuds[id].gen; gmin = Math.min(gmin, g); gmax = Math.max(gmax, g); });
    ENS.ouverts = ENS.ouverts || {}; ENS.groupes = ENS.groupes || {};

    /* ce qui se voit d'emblée : tout jusqu'à l'avant-dernière génération ; la dernière, la plus nombreuse, en « +N » qu'on déplie */
    function ouvert(n) { if (ENS.tout) return true; if (ENS.ouverts[n.p.id] != null) return ENS.ouverts[n.p.id]; return n.gen <= gmax - 2; }
    function visibles(n) { return n.kids.length && ouvert(n) ? n.kids : []; }
    function groupeOuvert(n) { return ENS.tout || !!ENS.groupes[n.p.id]; }
    function rangY(g) { return (g - gmin) * ROW; }

    /* mise en page : une rangée par génération ; la lignée descend dans sa colonne, les enfants qui ont une suite s'ouvrent
       vers la droite, une fratrie sans suite pend en liste sous son parent. Quand une fratrie a des branches, ses membres
       sans suite se resserrent en « +N frères et sœurs » à côté du dernier qui en a une. */
    var liste = [];
    function disposer() {
      liste = [];
      Object.keys(F.noeuds).forEach(function (id) { var n = F.noeuds[id]; n.pile = null; n.note = null; n.vu = false; n.lien = null; });
      function place(n, s) {
        n.X = s * SLOT; n.Y = rangY(n.gen); n.vu = true; liste.push(n);
        var ks = visibles(n);
        var lignes = ks.filter(function (k) { return visibles(k).length; });
        var feuilles = ks.filter(function (k) { return !visibles(k).length; });
        var next = s;
        /* la mention se pose sur le dernier enfant qui a une suite : à sa droite, la rangée est libre */
        if (feuilles.length && lignes.length && !groupeOuvert(n)) lignes[lignes.length - 1].note = { parent: n, feuilles: feuilles };
        else if (feuilles.length) {
          feuilles.forEach(function (k, i) { k.X = n.X + RETRAIT; k.Y = rangY(k.gen) + i * PAS; k.pile = n; k.vu = true; liste.push(k); });
          if (lignes.length) next = s + 1;
        }
        lignes.forEach(function (k) { next = place(k, next); });
        return Math.max(next, s + 1);
      }
      var s = 0;
      F.racines.forEach(function (r) { s = place(r, s); });
    }

    function etiquette(n) {
      var p = n.p, cache = n.kids.length && !visibles(n).length;
      var h = '<div class="cg-ens-n' + (p.placeholder ? ' cg-ens-n--vide' : '') + '" data-ens="' + CG.esc(p.id) + '" hidden>' +
        '<span class="cg-ens-l1"><button type="button" class="cg-ens-nom" aria-label="' + CG.esc(CG.nom(p) + ', ' + CG.vieTexte(p) + ', génération ' + CG.romain(n.gen)) + '">' +
        '<span class="cg-ens-prenom">' + CG.esc(CG.prenom(p)) + '</span>' +
        (n.conj.length ? '<span class="cg-ens-cj">= ' + CG.esc(n.conj.map(CG.prenom).join(', ')) + '</span>' : '') +
        '<span class="cg-ens-dates">' + datesNoeud(p) + '</span></button>' +
        (cache ? '<button type="button" class="cg-ens-plus" data-plus="' + CG.esc(p.id) + '" aria-label="' + CG.esc('Afficher les ' + nbEnfants(n.kids.length) + ' de ' + CG.prenom(p)) + '">+' + n.kids.length + '</button>' : '');
      /* les frères et sœurs sans descendance, resserrés sur la même ligne : un ou deux par leur prénom, au-delà leur nombre */
      if (n.note) {
        var f = n.note.feuilles;
        h += '<button type="button" class="cg-ens-note" data-groupe="' + CG.esc(n.note.parent.p.id) + '" aria-label="' + CG.esc('Afficher ' + (f.length > 1 ? 'les ' + f.length + ' frères et sœurs' : 'le frère ou la sœur') + ' de ' + CG.prenom(p) + ' : ' + f.map(function (k) { return CG.prenom(k.p); }).join(', ')) + '">' +
          (f.length <= 2 ? '+ ' + CG.esc(f.map(function (k) { return CG.prenom(k.p); }).join(', ')) : '+' + f.length + ' frères et sœurs') + '</button>';
      }
      return h + '</span></div>';
    }

    var boutons = {}, ordre = [], points;
    function construire() {
      disposer();
      monde.selectAll('*').remove();
      /* liens : la forme dit le statut */
      var liensG = monde.append('g').attr('class', 'cg-ens-liens');
      var R = CG.jetonNum('--s2');
      function coude(x1, y1, x2, y2, ym) {
        if (Math.abs(x1 - x2) < 1) return 'M' + x1 + ' ' + y1 + 'V' + y2;
        var sx = x2 > x1 ? 1 : -1;
        if (ym == null) return 'M' + x1 + ' ' + y1 + 'V' + (y2 - R) + 'Q' + x1 + ' ' + y2 + ' ' + (x1 + sx * R) + ' ' + y2 + 'H' + x2;
        return 'M' + x1 + ' ' + y1 + 'V' + (ym - R) + 'Q' + x1 + ' ' + ym + ' ' + (x1 + sx * R) + ' ' + ym + 'H' + (x2 - sx * R) + 'Q' + x2 + ' ' + ym + ' ' + x2 + ' ' + (ym + R) + 'V' + y2;
      }
      liste.forEach(function (n) {
        if (!n.haut || !n.haut.vu) return;
        var a = n.haut;
        var d = n.pile ? coude(a.X, a.Y, n.X, n.Y) : coude(a.X, a.Y, n.X, n.Y, n.Y - ROW / 2);
        var st = statutLien(n.p);
        n.lien = liensG.append('path').attr('class', 'cg-ens-lien').attr('data-statut', st).attr('d', d);
        if (st === 'legende') liensG.append('path').attr('class', 'cg-ens-lien-creux').attr('d', d);
      });
      points = monde.append('g').attr('class', 'cg-ens-points').selectAll('circle').data(liste).enter().append('circle')
        .attr('class', function (n) { return 'cg-ens-point' + (n.p.placeholder ? ' est-vide' : ''); })
        .attr('data-id', function (n) { return n.p.id; })
        .attr('cx', function (n) { return n.X; }).attr('cy', function (n) { return n.Y; });
      points.on('click', function (e, n) { choisir(n.p.id); });

      /* noms : deux mesures, complet (prénom, conjoint, dates) et court (prénom seul) */
      /* place libre à droite de chaque personne : jusqu'à la prochaine personne de sa rangée */
      liste.forEach(function (n) {
        n.libre = Infinity;
        liste.forEach(function (m) { if (m !== n && m.X > n.X && Math.abs(m.Y - n.Y) < PAS * 0.9) n.libre = Math.min(n.libre, m.X - n.X); });
      });
      nomsEl.innerHTML = liste.map(etiquette).join('');
      boutons = {};
      CG.$$('.cg-ens-n', nomsEl).forEach(function (b) { boutons[b.getAttribute('data-ens')] = b; });
      nomsEl.classList.add('est-mesure');
      liste.forEach(function (n) { boutons[n.p.id].hidden = false; });
      liste.forEach(function (n) { var b = boutons[n.p.id]; n.wl = b.offsetWidth; n.h = b.offsetHeight; });
      liste.forEach(function (n) { boutons[n.p.id].classList.add('est-court'); });
      liste.forEach(function (n) { n.wc = boutons[n.p.id].offsetWidth; });
      liste.forEach(function (n) { boutons[n.p.id].classList.add('est-mini'); });
      liste.forEach(function (n) { var b = boutons[n.p.id]; n.wp = b.offsetWidth; b.classList.remove('est-court', 'est-mini'); b.hidden = true; n.mode = null; });
      nomsEl.classList.remove('est-mesure');
      /* ordre de pose : la personne choisie et ses ancêtres, puis toute personne qui a une suite (de la plus ancienne génération
         à la plus récente), puis celles qui ont des enfants repliés, puis les autres */
      function rang(n) { return visibles(n).length ? 0 : (n.kids.length ? 1 : 2); }
      ordre = liste.slice().sort(function (a, b) { return rang(a) - rang(b) || a.gen - b.gen || a.X - b.X || a.Y - b.Y; });
      choisirClasses();
      toutBtn.textContent = ENS.tout ? 'Replier' : 'Tout déplier';
      zoom.scaleExtent([Math.min(cadre().k * 0.7, 0.4), 3]);
    }

    var t = d3.zoomIdentity, prevu = false;
    function prioritaires() { var n = ENS.choisi && F.noeuds[ENS.choisi]; return n && n.vu ? cheminVers(n).reverse() : []; }
    function poser() {
      prevu = false;
      var W = zone.clientWidth, H = zone.clientHeight, k = t.k;
      svgEl.style.setProperty('--k', k);
      if (points) points.attr('r', Math.min(POINT, PAS * k / 4) / k);
      var places = [], vus = {}, tol = CG.jetonNum('--bw-focus');
      var bas = H;
      function essayer(n) {
        if (vus[n.p.id]) return;
        vus[n.p.id] = 1;
        var b = boutons[n.p.id];
        /* place jusqu'à la colonne suivante : un nom ne déborde jamais sur la colonne d'à côté */
        var x = t.x + k * n.X + POINT + ECART / 2;
        var lmax = Math.min(n.libre * k - POINT - ECART * 2, ETIQ, W - x - ECART);
        /* un ancêtre qui a une suite est toujours nommé : au moins son prénom */
        if (visibles(n).length) lmax = Math.max(lmax, n.wp);
        /* trois longueurs : complet (conjoint, dates), court (prénom et mentions), prénom seul */
        var mode = n.wl <= lmax ? 'long' : (n.wc <= lmax ? 'court' : 'mini');
        if (mode !== n.mode) { n.mode = mode; b.classList.toggle('est-court', mode !== 'long'); b.classList.toggle('est-mini', mode === 'mini'); }
        var w = Math.min(mode === 'long' ? n.wl : (mode === 'court' ? n.wc : n.wp), lmax);
        b.style.maxWidth = Math.max(lmax, 0) + 'px';
        var y = t.y + k * n.Y - CG.jetonNum('--cg-ens-cible') / 2;
        var ok = lmax > 0 && x < W && x + w > GOUT && y < bas && y + n.h > 0;
        if (ok) for (var i = 0; i < places.length; i++) {
          var o = places[i];
          if (x < o.x + o.w && x + w > o.x && y + tol < o.y + o.h && y + n.h > o.y + tol) { ok = false; break; }
        }
        if (!ok) { if (!b.hidden) b.hidden = true; return; }
        places.push({ x: x, y: y, w: w, h: n.h });
        b.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
        if (b.hidden) b.hidden = false;
      }
      prioritaires().forEach(essayer);
      ordre.forEach(essayer);
      /* repères de génération, dans la marge de gauche, exactement sur leur rangée */
      gensEl.textContent = '';
      var fin = -Infinity, sDer = null;
      var gens = [];
      liste.forEach(function (n) { if (gens.indexOf(n.gen) < 0 && !n.pile) gens.push(n.gen); });
      liste.forEach(function (n) { if (n.pile && gens.indexOf(n.gen) < 0) gens.push(n.gen); });
      gens.sort(function (a, b) { return a - b; });
      gens.forEach(function (g) {
        var y = t.y + k * rangY(g);
        if (y < 0 || y > H) return;
        var s = libelleGen(g).replace(' siècle', '');
        var el = document.createElement('span');
        el.className = 'cg-ens-gen';
        el.innerHTML = '<span class="ui-label">' + CG.romain(g) + '</span>' + (s !== sDer ? '<span class="cg-ens-siecle">' + CG.esc(s) + '</span>' : '');
        if (s !== sDer) el.setAttribute('title', libelleGen(g));
        gensEl.appendChild(el);
        var hh = el.offsetHeight, top = y - CG.jetonNum('--cg-ens-cible') / 2;
        if (top < fin) { el.remove(); return; }
        el.style.transform = 'translateY(' + Math.round(top) + 'px)';
        fin = top + hh;
        sDer = s;
      });
    }
    function demander() { if (!prevu) { prevu = true; requestAnimationFrame(poser); } }

    var dur = CG.reduit() ? 0 : CG.jetonMs('--cg-d-panneau');
    /* le geste se prend sur toute la zone, noms compris ; pas depuis les panneaux */
    var cible = d3.select(zone);
    var zoom = d3.zoom().clickDistance(6)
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

    /* « Tout voir » : cadrage serré sur ce qui est dessiné, à droite de la marge des générations */
    function cadre() {
      var W = zone.clientWidth, H = zone.clientHeight;
      var maxX = d3.max(liste, function (n) { return n.X; }) + SLOT, minY = -ROW / 2;
      var maxY = d3.max(liste, function (n) { return n.Y; }) + PAS;
      var k = Math.min((W - GOUT - MARGE * 2) / maxX, (H - MARGE * 2) / (maxY - minY), CG.jetonNum('--cg-ens-zoom-max'));
      /* jamais sous un zoom où les noms se lisent : si tout ne tient pas, on part d'en haut à gauche, de l'ancêtre */
      k = Math.max(k, CG.jetonNum('--cg-ens-zoom-lisible'));
      return { k: k, x: GOUT + MARGE + Math.max(0, (W - GOUT - MARGE * 2 - k * maxX) / 2), y: MARGE - k * minY + Math.max(0, (H - MARGE * 2 - k * (maxY - minY)) / 2) };
    }
    function toutVoir(anime) {
      var c = cadre(), tr = d3.zoomIdentity.translate(c.x, c.y).scale(c.k);
      (anime ? cible.transition().duration(dur).ease(d3.easeCubicOut) : cible).call(zoom.transform, tr);
    }
    function viser(n) {
      var W = zone.clientWidth, H = zone.clientHeight, k = Math.max(t.k, 1);
      var tr = d3.zoomIdentity.translate(GOUT + (W - GOUT) * 0.3 - k * n.X, H * 0.4 - k * n.Y).scale(k);
      cible.transition().duration(dur).ease(d3.easeCubicOut).call(zoom.transform, tr);
    }
    /* déplier ou replier sans perdre sa place : la personne touchée reste sous le doigt */
    function rebatir(ancre, fn) {
      var a = F.noeuds[ancre], ax = a && a.vu ? a.X : null, ay = a && a.vu ? a.Y : null;
      fn();
      construire();
      if (ax != null && a.vu) cible.call(zoom.translateBy, ax - a.X, ay - a.Y); else demander();
    }

    function noeudDe(id) {
      return F.noeuds[id] || (CG.personne(id) && CG.conjoints(CG.personne(id)).map(function (c) { return F.noeuds[c.id]; }).filter(Boolean)[0]);
    }
    /* rendre visible : ouvrir les ancêtres repliés et la fratrie resserrée qui la contient */
    function reveler(n) {
      cheminVers(n).forEach(function (m) {
        if (m === n) return;
        if (!ouvert(m)) ENS.ouverts[m.p.id] = true;
      });
      if (n.haut) {
        var a = n.haut, lignes = visibles(a).filter(function (k) { return visibles(k).length; });
        if (lignes.length && lignes.indexOf(n) < 0) ENS.groupes[a.p.id] = true;
      }
    }
    function choisirClasses() {
      var n = ENS.choisi && F.noeuds[ENS.choisi];
      var chemin = n && n.vu ? cheminVers(n) : [];
      liste.forEach(function (m) {
        var dans = chemin.indexOf(m) >= 0;
        if (m.lien) m.lien.classed('est-chemin', dans);
        boutons[m.p.id].classList.toggle('est-choisi', m === n);
        boutons[m.p.id].classList.toggle('est-chemin', dans && m !== n);
      });
    }
    function choisir(id, opts) {
      opts = opts || {};
      var n = noeudDe(id);
      if (!n) return;
      if (!n.vu) { rebatir(null, function () { reveler(n); }); }
      var p = CG.personne(id) || n.p;
      ENS.choisi = n.p.id;
      choisirClasses();
      var cj = CG.conjoints(p), ks = CG.enfants(p.id);
      var nn = F.noeuds[p.id];
      var bascule = nn && nn.kids.length ? '<button type="button" class="ui-btn ui-btn--2" data-fiche-plier="' + CG.esc(p.id) + '">' +
        (visibles(nn).length ? 'Masquer ses enfants' : 'Afficher ses ' + nbEnfants(nn.kids.length)) + '</button>' : '';
      fiche.innerHTML = '<button type="button" class="ui-btn ui-btn--2 cg-icone-btn cg-fiche-fermer" aria-label="Fermer"><svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>' +
        '<p class="ui-label">Génération ' + CG.romain(p.generation || n.gen) + '</p>' +
        '<h2 class="cg-fiche-nom">' + CG.esc(CG.nom(p)) + '</h2>' +
        '<p class="cg-fiche-vie">' + CG.vie(p) + ' ' + CG.marque(p.statut, p.sources) + '</p>' +
        (cj.length ? '<p class="cg-fiche-fonction">= ' + cj.map(function (c) { return CG.esc(CG.nom(c)); }).join(', ') + '</p>' : '') +
        (ks.length ? '<p class="cg-fiche-fonction">' + nbEnfants(ks.length) + '</p>' : '') +
        '<div class="ui-actions"><a class="ui-btn" href="#/arbre/' + CG.esc(p.id) + '">Voir sa famille</a>' +
        '<a class="ui-btn ui-btn--2" href="#/personne/' + CG.esc(p.id) + '">Ouvrir la fiche</a>' + bascule + '</div>';
      fiche.hidden = false;
      demander();
      if (opts.viser) viser(n);
      if (opts.focus) { var a = fiche.querySelector('.ui-btn'); if (a) a.focus({ preventScroll: true }); }
    }
    function fermerFiche() { fiche.hidden = true; ENS.choisi = null; choisirClasses(); demander(); }

    fiche.addEventListener('click', function (e) {
      if (e.target.closest('.cg-fiche-fermer')) { fermerFiche(); return; }
      var b = e.target.closest('[data-fiche-plier]');
      if (b) {
        var id = b.getAttribute('data-fiche-plier'), n = F.noeuds[id];
        rebatir(id, function () { ENS.ouverts[id] = !visibles(n).length; });
        choisir(id);
      }
    });
    nomsEl.addEventListener('click', function (e) {
      var plus = e.target.closest('[data-plus]');
      if (plus) { var id = plus.getAttribute('data-plus'); rebatir(id, function () { ENS.ouverts[id] = true; }); return; }
      var g = e.target.closest('[data-groupe]');
      if (g) { var c = g.closest('[data-ens]').getAttribute('data-ens'); rebatir(c, function () { ENS.groupes[g.getAttribute('data-groupe')] = true; }); return; }
      var b = e.target.closest('.cg-ens-nom');
      if (b) choisir(b.closest('[data-ens]').getAttribute('data-ens'));
    });
    function echap(e) { if (e.key === 'Escape' && !fiche.hidden && !document.querySelector('#bulle:not([hidden])')) fermerFiche(); }
    document.addEventListener('keydown', echap);
    etat.nettoyer.push(function () { document.removeEventListener('keydown', echap); });

    root.querySelector('[data-z="plus"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1.4); });
    root.querySelector('[data-z="moins"]').addEventListener('click', function () { cible.transition().duration(dur / 2).call(zoom.scaleBy, 1 / 1.4); });
    root.querySelector('[data-z="tout"]').addEventListener('click', function () { toutVoir(true); });
    toutBtn.addEventListener('click', function () {
      ENS.tout = !ENS.tout; ENS.ouverts = {}; ENS.groupes = {};
      construire(); toutVoir(true);
    });
    brancherRecherche(root, etat.nettoyer, function (id) { choisir(id, { viser: true, focus: true }); });

    function surTaille() { demander(); }
    window.addEventListener('resize', surTaille);
    etat.nettoyer.push(function () { window.removeEventListener('resize', surTaille); });
    etat.svgEl = svgEl;

    construire();
    if (ENS.t) cible.call(zoom.transform, ENS.t); else toutVoir(false);
    if (ENS.choisi && F.noeuds[ENS.choisi] && F.noeuds[ENS.choisi].vu) choisir(ENS.choisi); else ENS.choisi = null;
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
