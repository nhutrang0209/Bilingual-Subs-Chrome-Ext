(() => {
  if (globalThis.__bisubLoaded) return;
  globalThis.__bisubLoaded = true;

  const { parseVtt, normalize } = globalThis.BisubVtt;
  const { parseMpd } = globalThis.BisubMpd;
  const T = globalThis.BisubTranslator;

  const SITE = {
    cueSelector: '[data-testid="cueBoxRowTextCue"]',
  };

  const DEFAULTS = { enabled: true, source: "chrome", position: "below", scale: 0.9, color: "#ffe066" };
  let settings = { ...DEFAULTS };

  const tracks = { mpdUrl: null, en: [], vi: [], token: 0 };
  let scheduled = false;
  let prefetching = false;

  const hasChromeStorage = typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync;
  if (hasChromeStorage) {
    chrome.storage.sync.get(DEFAULTS, (s) => {
      settings = { ...DEFAULTS, ...s };
      schedule();
    });
    chrome.storage.sync.onChanged.addListener((changes) => {
      for (const [k, v] of Object.entries(changes)) settings[k] = v.newValue;
      schedule(true);
    });
  }

  function mainVideo() {
    let best = null;
    for (const v of document.querySelectorAll("video")) {
      const d = isFinite(v.duration) ? v.duration : 0;
      if (!best || d > (isFinite(best.duration) ? best.duration : 0)) best = v;
    }
    return best;
  }

  async function fetchText(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status + " " + url.split("?")[0]);
    return r.text();
  }

  function pickTrack(list, langPrefix) {
    const matches = list.filter((t) => t.lang.toLowerCase().startsWith(langPrefix));
    return (
      matches.find((t) => t.roles.includes("subtitle") && !t.roles.includes("forced-subtitle")) ||
      matches[0] ||
      null
    );
  }

  async function loadTrack(track) {
    const parts = await Promise.all(track.urls.map((u) => fetchText(u).catch(() => "")));
    return parts
      .flatMap(parseVtt)
      .map((c) => ({ start: c.start + track.periodStart, end: c.end + track.periodStart, text: c.text }));
  }

  async function loadMpd(url) {
    if (!url || url === tracks.mpdUrl) return;
    tracks.mpdUrl = url;
    const token = ++tracks.token;
    try {
      const all = parseMpd(await fetchText(url), url);
      const byPeriod = new Map();
      for (const t of all) {
        if (!byPeriod.has(t.periodStart)) byPeriod.set(t.periodStart, []);
        byPeriod.get(t.periodStart).push(t);
      }
      const en = [];
      const vi = [];
      for (const list of byPeriod.values()) {
        const e = pickTrack(list, "en");
        const v = pickTrack(list, "vi");
        const [ec, vc] = await Promise.all([e ? loadTrack(e) : [], v ? loadTrack(v) : []]);
        en.push(...ec);
        vi.push(...vc);
      }
      if (token !== tracks.token) return;
      tracks.en = en.sort((a, b) => a.start - b.start);
      tracks.vi = vi.sort((a, b) => a.start - b.start);
      console.info(`[bisub] subtitle tracks loaded: en ${tracks.en.length} cues, vi ${tracks.vi.length} cues`);
      schedule(true);
    } catch (err) {
      console.warn("[bisub] could not read manifest", err);
    }
  }

  window.addEventListener("message", (e) => {
    if (e.source === window && e.data && e.data.source === "bisub-hook" && e.data.type === "mpd") loadMpd(e.data.url);
  });

  function findManifestFallback() {
    if (document.documentElement.dataset.bisubMpd) return loadMpd(document.documentElement.dataset.bisubMpd);
    const entries = performance.getEntriesByType("resource").filter((e) => /\.mpd(\?|$)/i.test(e.name));
    if (entries.length) loadMpd(entries[entries.length - 1].name);
  }

  function officialVi(time) {
    if (!tracks.vi.length) return null;
    const enCue = tracks.en.find((c) => c.start - 0.05 <= time && time <= c.end + 0.05);
    const from = enCue ? enCue.start : time;
    const to = enCue ? enCue.end : time;
    const picked = tracks.vi.filter((c) => {
      const overlap = Math.min(c.end, to) - Math.max(c.start, from);
      const own = Math.max(0.001, c.end - c.start);
      return enCue ? overlap / own >= 0.3 : c.start <= time && time <= c.end;
    });
    return picked.length ? picked.map((c) => c.text).join(" ") : "";
  }

  const STATUS_TEXT = {
    "need-gesture": "Click the video once to enable Chrome's EN→VI translator",
    downloading: (p) => `Downloading EN→VI translator… ${Math.round(p * 100)}%`,
    loading: "Starting translator…",
    unsupported: "This Chrome doesn't support EN→VI translation (Translator API)",
    error: "Translator error — check the Console (F12)",
  };

  function statusLine() {
    const s = STATUS_TEXT[T.state];
    if (!s) return null;
    return typeof s === "function" ? s(T.progress) : s;
  }

  function viFor(enText) {
    const video = mainVideo();
    if (settings.source === "official" && video) {
      const official = officialVi(video.currentTime);
      if (official !== null) return { text: official };
    }
    const hit = T.cached(enText);
    if (hit !== undefined) return { text: hit };
    T.translate(enText).then(() => schedule(true));
    const status = statusLine();
    return status ? { text: status, status: true } : { text: "" };
  }

  function styleFrom(node, cueEl) {
    const cs = getComputedStyle(cueEl);
    const size = parseFloat(cs.fontSize) || 24;
    node.style.fontFamily = cs.fontFamily;
    node.style.fontSize = `${size * settings.scale}px`;
    node.style.fontWeight = cs.fontWeight;
    node.style.textShadow = cs.textShadow;
    node.style.backgroundColor = cs.backgroundColor;
    node.style.padding = cs.padding;
    node.style.alignSelf = "center";
    node.style.textAlign = "center";
    node.style.color = settings.color;
  }

  function place(node, container) {
    const above = settings.position === "above";
    node.classList.toggle("bisub-above", above);
    node.style.order = above ? "-999" : "999";
    if (above) {
      if (container.firstElementChild !== node) container.insertBefore(node, container.firstChild);
    } else if (container.lastElementChild !== node) {
      container.appendChild(node);
    }
  }

  function removeAll(except) {
    document.querySelectorAll(".bisub-vi").forEach((n) => n !== except && n.remove());
  }

  function update(force) {
    if (!settings.enabled) return removeAll();
    const rows = [...document.querySelectorAll(SITE.cueSelector)].filter((r) => r.textContent.trim());
    if (!rows.length) return removeAll();

    const enText = normalize(rows.map((r) => r.textContent).join(" "));
    const lastRow = rows[rows.length - 1];
    const container = lastRow.parentElement;

    let node = container.querySelector(":scope > .bisub-vi");
    if (node) place(node, container);
    const { text, status } = viFor(enText);
    const key = `${enText}|${text}|${settings.scale}|${settings.color}|${settings.position}`;
    if (node && node.dataset.key === key && !force) return;

    removeAll(node);
    if (!text) {
      if (node) node.remove();
      return;
    }
    if (!node) {
      node = document.createElement("div");
      node.className = "bisub-vi";
      place(node, container);
    }
    node.dataset.key = key;
    node.classList.toggle("bisub-status", !!status);
    node.textContent = text;
    styleFrom(node, lastRow);
  }

  function schedule(force) {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      try {
        update(force);
      } catch (err) {
        console.warn("[bisub] update failed", err);
      }
    });
  }

  async function prefetch() {
    if (prefetching || !settings.enabled || T.state !== "ready" || !tracks.en.length) return;
    if (settings.source === "official" && tracks.vi.length) return;
    const video = mainVideo();
    if (!video) return;
    const t = video.currentTime;
    const upcoming = tracks.en.filter((c) => c.end >= t && c.start <= t + 90 && T.cached(c.text) === undefined);
    if (!upcoming.length) return;
    prefetching = true;
    try {
      for (const c of upcoming.slice(0, 8)) await T.translate(c.text);
    } finally {
      prefetching = false;
    }
  }

  function wakeTranslatorOnGesture() {
    if (T.state === "need-gesture" || T.state === "idle") T.ensure().then(() => schedule(true));
  }

  T.onState(() => schedule(true));
  window.addEventListener("pointerdown", wakeTranslatorOnGesture, true);
  window.addEventListener("keydown", wakeTranslatorOnGesture, true);

  function start() {
    new MutationObserver(() => schedule()).observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    T.ensure();
    findManifestFallback();
    setInterval(prefetch, 1500);
    setInterval(findManifestFallback, 5000);
    schedule(true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
