// Runs in the page's own JS world: spots the DASH manifest request so the
// content script can download the full subtitle tracks.
(() => {
  const isManifest = (url) => /\.mpd(\?|$)/i.test(url);
  const report = (url) => {
    try {
      const abs = new URL(url, location.href).href;
      document.documentElement.dataset.bisubMpd = abs;
      window.postMessage({ source: "bisub-hook", type: "mpd", url: abs }, "*");
    } catch (_) {}
  };

  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : input && input.url;
    if (url && isManifest(url)) report(url);
    return origFetch.apply(this, arguments);
  };

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (url && isManifest(String(url))) report(String(url));
    return origOpen.apply(this, arguments);
  };
})();
