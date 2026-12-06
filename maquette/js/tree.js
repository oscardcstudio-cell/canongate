/* Arbre : une personne au centre, jamais tout d'un coup.
   Au-dessus, ses parents ; dessous, la fratrie rangée sous les parents comme dans un registre de famille,
   la personne au centre dépliée (conjoint, enfants), les autres branches repliées en « N enfants » qu'on déplie.
   À côté (dessus au téléphone), la lignée directe de l'ancêtre le plus ancien à la personne au centre.
   Toucher une personne la met au centre ; toucher la personne au centre ouvre sa fiche.
   La forme du trait dit le statut du lien (plein, tirets, pointillés, double), jamais une couleur.
   Composants inventés (absents du kit ui-) : cg-pers (personne dans l'arbre), cg-branche (liste indentée à filets),
   cg-lignee (colonne de la lignée), cg-chercher (recherche à liste de choix). */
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

  /* par défaut : Oscar ; sinon la personne la plus récente au bout de la plus longue lignée */
  function centreParDefaut() {
    var o = CG.personne('oscar') || D.persons.find(function (p) { return p.prenom === 'Oscar'; });
    if (o) return o.id;
    var best = null;
    D.persons.forEach(function (p) {
      if (p.placeholder) return;
      if (!best || hauteur(p.id) > hauteur(best.id) || (hauteur(p.id) === hauteur(best.id) && annee(p) !== 99999 && annee(p) > annee(best))) best = p;
    });
    return best ? best.id : (D.persons[0] && D.persons[0].id);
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

  /* ---------- vue ---------- */
  var etat = null;

  CG.views.arbre = {
    titre: 'L’arbre',
    render: function (root, args) {
      hauteurs = {};
      var reprise = this.reprise;
      root.innerHTML = '<div class="ui-page cg-arbre">' +
        '<header class="cg-arbre-tete">' +
        '<div class="cg-arbre-titre"><h1 class="cg-titre-vue">L’arbre</h1>' +
        '<p class="ui-meta">Touchez une personne pour la mettre au centre, touchez-la encore pour ouvrir sa fiche.</p></div>' +
        '<div class="cg-chercher" role="search">' +
        '<label class="ui-sr" for="cg-chercher-champ">Chercher une personne</label>' +
        '<svg class="cg-ico cg-chercher-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.5 12.5L17 17"/></svg>' +
        '<input class="ui-input cg-chercher-champ" id="cg-chercher-champ" type="search" autocomplete="off" spellcheck="false" placeholder="Chercher un prénom, un nom" ' +
        'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cg-chercher-liste">' +
        '<ul class="cg-chercher-liste" id="cg-chercher-liste" role="listbox" aria-label="Personnes trouvées" hidden></ul>' +
        '</div></header>' +
        '<div class="cg-arbre-corps">' +
        '<aside class="cg-arbre-cote">' +
        '<details class="cg-lignee"></details>' +
        '<div class="cg-arbre-legende"><p class="ui-label">Lire les traits</p>' + CG.legende() + '</div>' +
        '</aside>' +
        '<section class="cg-foyer" aria-label="Famille de la personne au centre"></section>' +
        '</div></div>';

      var arbre = root.querySelector('.cg-arbre');
      var foyer = root.querySelector('.cg-foyer');
      var ligneeEl = root.querySelector('.cg-lignee');
      var large = window.matchMedia('(min-width: 960px)');

      etat = { centre: null, ouverts: (reprise && reprise.ouverts) || {}, ligneeOuverte: reprise ? reprise.ligneeOuverte : null, nettoyer: [] };

      function dessiner(id, opts) {
        opts = opts || {};
        var p = CG.personne(id) || CG.personne(centreParDefaut());
        if (!p) { foyer.innerHTML = '<div class="ui-vide"><span class="ui-vide-titre">L’arbre est vide</span><a class="ui-btn" href="/deposer">Déposer un document</a></div>'; return; }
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

        var ouvrirLignee = etat.ligneeOuverte != null ? etat.ligneeOuverte : false;
        ligneeEl.innerHTML = blocLignee(p);
        ligneeEl.open = large.matches || ouvrirLignee;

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

      /* ---------- recherche ---------- */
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
      function choisir(id) { champ.value = ''; fermer(); centrer(id); }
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
      etat.nettoyer.push(function () { document.removeEventListener('click', dehors); });

      dessiner((reprise && reprise.centre) || args[0] || centreParDefaut());
    },
    memoire: function () {
      return etat ? { centre: etat.centre, ouverts: etat.ouverts, ligneeOuverte: etat.ligneeOuverte } : null;
    },
    destroy: function () { if (etat) etat.nettoyer.forEach(function (f) { f(); }); etat = null; }
  };
})();
