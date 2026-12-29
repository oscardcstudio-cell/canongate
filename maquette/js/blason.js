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
      '<rect class="cg-bl-argent" x="0" y="0" width="200" height="236"/>' +
      '<g fill="url(#' + id + 'g)">' + pals + '</g>' +
      '<rect fill="url(#' + id + 'a)" x="0" y="0" width="200" height="76"/>' +
      '<path class="cg-bl-filet" d="M0 76H200"/>' +
      '<g class="cg-bl-argent cg-bl-trace">' + croix + '</g>' +
      '<g class="cg-bl-filets">' + [1, 3, 5].map(function (i) {
        var x = 8 + PAL * i;
        return '<path d="M' + x.toFixed(2) + ' 76V236M' + (x + PAL).toFixed(2) + ' 76V236"/>';
      }).join('') + '</g>' +
      '</g>' +
      '<path class="cg-bl-contour" d="' + ECU + '"/></svg>';
  };

  /* Dessins d'objets connus par leur seule description (`dessin` d'un objet, CONTRAT.md). Même convention de hachures. */
  CG.dessins = {
    /* d'azur à un croissant d'argent en abîme, surmonté de trois étoiles de même */
    cachet: function () {
      var id = 'ca' + (++n);
      function etoile(x, y) {
        var pts = [];
        for (var i = 0; i < 10; i++) {
          var r = i % 2 ? 6.4 : 16, t = -Math.PI / 2 + i * Math.PI / 5;
          pts.push((x + r * Math.cos(t)).toFixed(1) + ' ' + (y + r * Math.sin(t)).toFixed(1));
        }
        return '<path d="M' + pts.join('L') + 'Z"/>';
      }
      return '<svg viewBox="0 0 200 236" class="cg-blason-svg cg-cachet-svg" role="img" aria-labelledby="' + id + 't">' +
        '<title id="' + id + 't">Dessin du cachet : un croissant d’argent au centre d’un écu d’azur, trois étoiles au-dessus</title>' +
        '<defs><clipPath id="' + id + 'c"><path d="' + ECU + '"/></clipPath>' +
        '<pattern id="' + id + 'a" width="5" height="5" patternUnits="userSpaceOnUse"><path class="cg-bl-hachure" d="M0 2.5H5"/></pattern></defs>' +
        '<g clip-path="url(#' + id + 'c)"><rect class="cg-bl-argent" width="200" height="236"/><rect fill="url(#' + id + 'a)" width="200" height="236"/>' +
        '<g class="cg-bl-argent cg-bl-trace">' + etoile(50, 52) + etoile(100, 52) + etoile(150, 52) +
        '<path d="M72 92A44 44 0 1 0 128 92A33 33 0 1 1 72 92Z"/></g></g>' +
        '<path class="cg-bl-contour" d="' + ECU + '"/></svg>';
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    CG.$$('[data-blason="mini"]').forEach(function (el) { el.innerHTML = CG.blasonSVG(true); });
  });
})();
