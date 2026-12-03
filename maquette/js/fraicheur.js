/* Un onglet resté ouvert garde l'ancienne version du site (la navigation par # ne recharge jamais la page).
   Au retour sur l'onglet, on compare la page servie à celle chargée ; si le site a changé, on recharge. */
(function () {
  var empreinte = null;
  function lire() {
    return fetch('index.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
  }
  lire().then(function (t) { empreinte = t; });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || empreinte === null) return;
    lire().then(function (t) { if (t && t !== empreinte) location.reload(); });
  });
})();
