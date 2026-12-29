/* « Pourquoi c'est bien lui » : ce qui relie une personne à ses parents, source à l'appui (`preuves` de data.js).
   « Même nom » : ceux qui portent le nom ou le titre sans qu'un lien soit établi (`homonymes`), hors de l'arbre. */
(function () {
  'use strict';
  var CG = window.CG, D = CG.D;

  /* seulement quand une source nomme les parents ; ce qui manque se lit déjà dans « Ce qu'on ne sait pas » */
  CG.blocPreuve = function (p) {
    var parents = CG.parents(p), k = (D.preuves || {})[p.id];
    if (!parents.length || !k || !CG.source(k.source)) return '';
    var st = CG.statutDe(p.parentStatut);
    return '<section class="ui-section cg-s-vie cg-s-preuve"><div class="ui-section-tete"><h2>Pourquoi c’est bien ' + (p.sexe === 'F' ? 'elle' : 'lui') + '</h2>' + CG.marque(st, [k.source]) + '</div>' +
      '<ul class="cg-parents" data-statut="' + st + '">' + parents.map(function (o) {
        return '<li><a href="#/personne/' + CG.esc(o.id) + '">' + CG.esc(CG.nom(o)) + '</a><small>' + (o.sexe === 'F' ? 'Mère' : 'Père') + '</small></li>';
      }).join('') + '</ul>' +
      '<p class="cg-lecture">' + CG.esc(k.texte) + '</p>' +
      '<p class="cg-piece">' + CG.lienSource(k.source) + '</p>' +
      '<a class="ui-btn ui-btn--2" href="' + CG.lienDepot('persons', p.id, 'Les parents de ' + CG.nom(p)) + '">' + (p.sexe === 'F' ? 'Ce n’est pas elle' : 'Ce n’est pas lui') + '</a></section>';
  };

  function combien() { return (D.homonymes || []).reduce(function (s, h) { return s + ((h.membres || []).length || 1); }, 0); }
  CG.ligneEcartes = function () {
    var n = combien();
    if (!n) return '';
    return '<section class="ui-section cg-meme-nom"><div class="ui-section-tete"><h2>Même nom, lien à trouver</h2></div><p class="cg-lecture">' + n + ' personne' + (n > 1 ? 's portent' : ' porte') +
      ' le nom ou le titre dans les sources, sans lien établi avec la famille.</p><a class="ui-btn ui-btn--2" href="#/homonymes">Voir ces noms</a></section>';
  };

  function comparaison(h) {
    if (!(h.comparaison || []).length) return '';
    return '<table class="cg-compare"><thead><tr><td></td><th scope="col">Dans la source</th><th scope="col">Dans la famille</th><td></td></tr></thead><tbody>' +
      h.comparaison.map(function (l) {
        return '<tr data-ok="' + (l.ok ? 'oui' : 'non') + '"><th scope="row">' + CG.esc(l.quoi) + '</th><td>' + CG.esc(l.trouve) + '</td><td>' + CG.esc(l.famille) + '</td>' +
          '<td class="cg-signe"><span aria-hidden="true">' + (l.ok ? '=' : '≠') + '</span><span class="ui-sr">' + (l.ok ? 'pareil' : 'différent') + '</span></td></tr>';
      }).join('') + '</tbody></table>';
  }
  function membres(h) {
    if (!(h.membres || []).length) return '';
    return '<ul class="ui-liste cg-chrono">' + h.membres.map(function (m) {
      return '<li class="ui-ligne"><span class="cg-chrono-an">' + CG.esc(m.annee) + '</span><span class="cg-chrono-txt"><b>' + CG.esc(m.nom) + '</b> · ' + CG.esc(m.quoi) + '</span>' + ((m.statut || 'fait') !== 'fait' ? CG.marque(m.statut, null, { seul: true }) : '') + '</li>';
    }).join('') + '</ul>';
  }

  CG.views.homonymes = {
    titre: 'Même nom, lien à trouver',
    render: function (root) {
      var hs = D.homonymes || [];
      root.innerHTML = '<article class="ui-page cg-homonymes">' +
        '<nav class="cg-fil" aria-label="Retour"><a href="#/documents">← Retour aux documents</a></nav>' +
        '<header class="cg-fiche-tete"><p class="ui-label">' + combien() + ' personnes</p>' +
        '<h1 class="cg-display cg-display--fiche">Même nom, lien à trouver</h1>' +
        '<p class="cg-lecture">Porter le même nom ne suffit pas pour entrer dans l’arbre : il faut une source qui relie la personne à la famille. Pour celles-ci, on la cherche encore.</p></header>' +
        '<ul class="cg-cartes-noms">' + hs.map(function (h) {
          return '<li class="ui-section" data-homonyme="' + CG.esc(h.id) + '"><div class="ui-section-tete"><h2>' + CG.esc(h.nom) + '</h2>' + (h.periode ? '<span class="ui-meta">' + CG.esc(h.periode) + '</span>' : '') + '</div>' +
            '<p class="cg-lecture">' + CG.esc(h.raison) + '</p>' + comparaison(h) + membres(h) +
            '<p class="cg-piece">' + (h.sources || []).map(CG.lienSource).filter(Boolean).join('<br>') + '</p>' +
            '<a class="ui-btn ui-btn--2" href="' + CG.lienDepotSujet(h.nom) + '">Je connais le lien</a></li>';
        }).join('') + '</ul></article>';
    }
  };
})();
