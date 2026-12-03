/* Armes actuelles, d'après data.blason : d'argent à trois pals de gueules ; au chef d'azur chargé
   d'une croix alaisée d'argent. Noir et blanc, en hachures héraldiques (convention de Petra Sancta) :
   gueules = traits verticaux, azur = traits horizontaux, argent = blanc. */
(function () {
  'use strict';
  var CG = window.CG;
  var n = 0;
  var ECU = 'M8 8 H192 V132 C192 186 150 214 100 228 C50 214 8 186 8 132 Z';
  var PAL = 184 / 7;

  CG.blasonSVG = function (mini) {
    var id = 'bl' + (++n);
    var pals = [1, 3, 5].map(function (i) {
      return '<rect x="' + (8 + PAL * i).toFixed(2) + '" y="76" width="' + PAL.toFixed(2) + '" height="160"/>';
    }).join('');
    var croix = '<path d="M93 18h14v17h23v14h-23v17h-14v-17h-23v-14h23z"/>';
    if (mini) {
      return '<svg viewBox="0 0 200 236" class="cg-blason-svg cg-blason-svg--mini" aria-hidden="true">' +
        '<defs><clipPath id="' + id + 'c"><path d="' + ECU + '"/></clipPath></defs>' +
        '<g clip-path="url(#' + id + 'c)"><rect class="cg-bl-argent" x="0" y="0" width="200" height="236"/>' +
        '<g class="cg-bl-plein">' + pals + '<rect x="0" y="0" width="200" height="76"/></g>' +
        '<g class="cg-bl-argent">' + croix + '</g></g>' +
        '<path class="cg-bl-contour" d="' + ECU + '"/></svg>';
    }
    return '<svg viewBox="0 0 200 236" class="cg-blason-svg" role="img" aria-labelledby="' + id + 't">' +
      '<title id="' + id + 't">Armes de la famille : d’argent à trois pals de gueules, au chef d’azur chargé d’une croix alaisée d’argent</title>' +
      '<defs>' +
      '<clipPath id="' + id + 'c"><path d="' + ECU + '"/></clipPath>' +
      '<pattern id="' + id + 'g" width="5" height="5" patternUnits="userSpaceOnUse"><path class="cg-bl-hachure" d="M2.5 0V5"/></pattern>' +
      '<pattern id="' + id + 'a" width="5" height="5" patternUnits="userSpaceOnUse"><path class="cg-bl-hachure" d="M0 2.5H5"/></pattern>' +
      '</defs>' +
      '<g clip-path="url(#' + id + 'c)">' +
      '<rect class="cg-bl-argent cg-bl-partie" data-partie="champ" x="0" y="0" width="200" height="236"/>' +
      '<g class="cg-bl-partie" data-partie="pals" fill="url(#' + id + 'g)">' + pals + '</g>' +
      '<g class="cg-bl-partie" data-partie="chef"><rect fill="url(#' + id + 'a)" x="0" y="0" width="200" height="76"/>' +
      '<path class="cg-bl-filet" d="M0 76H200"/></g>' +
      '<g class="cg-bl-argent cg-bl-partie cg-bl-trace" data-partie="croix">' + croix + '</g>' +
      '<g class="cg-bl-filets">' + [1, 3, 5].map(function (i) {
        var x = 8 + PAL * i;
        return '<path d="M' + x.toFixed(2) + ' 76V236M' + (x + PAL).toFixed(2) + ' 76V236"/>';
      }).join('') + '</g>' +
      '</g>' +
      '<path class="cg-bl-contour" d="' + ECU + '"/></svg>';
  };

  /* blasonnement découpé : chaque mot répond à sa partie de l'écu */
  CG.blasonTexte = function () {
    return '<p class="cg-blasonnement">' +
      '<span role="button" tabindex="0" class="cg-bl-mot" data-partie="champ">D’argent</span> ' +
      '<span role="button" tabindex="0" class="cg-bl-mot" data-partie="pals">à trois pals de gueules</span> ; ' +
      '<span role="button" tabindex="0" class="cg-bl-mot" data-partie="chef">au chef d’azur</span> ' +
      '<span role="button" tabindex="0" class="cg-bl-mot" data-partie="croix">chargé d’une croix alaisée d’argent</span>.</p>';
  };

  CG.BLASON_LECTURE = {
    champ: 'Le champ, le fond de l’écu : argent, laissé blanc.',
    pals: 'Trois bandes verticales, de gueules (rouge) : en gravure, des traits verticaux.',
    chef: 'Le chef, la bande du haut, d’azur (bleu) : en gravure, des traits horizontaux.',
    croix: 'Une croix alaisée, dont les bras ne touchent pas les bords, d’argent.'
  };

  /* relie l'écu et le texte : survol, focus ou clic éclairent la même partie des deux côtés */
  CG.lierBlason = function (root) {
    var lecture = root.querySelector('[data-blason-lecture]');
    var fixe = null;
    function eclaire(partie) {
      root.querySelectorAll('[data-partie]').forEach(function (el) {
        el.classList.toggle('est-eclaire', !!partie && el.getAttribute('data-partie') === partie);
      });
      root.classList.toggle('a-eclairage', !!partie);
      if (lecture) lecture.textContent = partie ? CG.BLASON_LECTURE[partie] : 'Touchez une partie de l’écu ou un mot pour la lire.';
    }
    root.addEventListener('pointerover', function (e) {
      var p = e.target.closest('[data-partie]');
      if (p && !fixe) eclaire(p.getAttribute('data-partie'));
    });
    root.addEventListener('pointerleave', function () { if (!fixe) eclaire(null); });
    root.addEventListener('focusin', function (e) {
      var p = e.target.closest('[data-partie]');
      if (p) eclaire(p.getAttribute('data-partie'));
    });
    root.addEventListener('keydown', function (e) {
      var p = e.target.closest('.cg-bl-mot');
      if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); }
    });
    root.addEventListener('click', function (e) {
      var p = e.target.closest('[data-partie]');
      if (!p) return;
      var k = p.getAttribute('data-partie');
      fixe = fixe === k ? null : k;
      eclaire(fixe);
    });
    eclaire(null);
  };

  document.addEventListener('DOMContentLoaded', function () {
    CG.$$('[data-blason="mini"]').forEach(function (el) { el.innerHTML = CG.blasonSVG(true); });
  });
})();
