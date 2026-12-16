// Reads a DASH manifest and returns the subtitle tracks per period:
// [{ periodStart, lang, urls: [segment urls] }]
(() => {
  function parseDuration(iso) {
    if (!iso) return 0;
    const m = /P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?/.exec(iso);
    if (!m) return 0;
    return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0));
  }

  const kids = (el, tag) => [...el.children].filter((c) => c.localName === tag);
  const first = (el, tag) => kids(el, tag)[0] || null;

  function resolveBase(el, base) {
    const b = first(el, "BaseURL");
    return b ? new URL(b.textContent.trim(), base).href : base;
  }

  function isText(as, rep) {
    const ct = (as.getAttribute("contentType") || "") + (as.getAttribute("mimeType") || "") +
      (rep ? rep.getAttribute("mimeType") || "" : "");
    return /text|vtt|ttml/i.test(ct);
  }

  function fill(template, rep, number) {
    return template
      .replace(/\$RepresentationID\$/g, rep ? rep.getAttribute("id") || "" : "")
      .replace(/\$Bandwidth\$/g, rep ? rep.getAttribute("bandwidth") || "" : "")
      .replace(/\$Number(?:%0(\d+)d)?\$/g, (_, w) => (w ? String(number).padStart(+w, "0") : String(number)));
  }

  function segmentUrls(as, rep, base, periodDuration) {
    const tmpl = (rep && first(rep, "SegmentTemplate")) || first(as, "SegmentTemplate");
    if (!tmpl) return [base];
    const media = tmpl.getAttribute("media");
    if (!media) return [base];
    const startNumber = +(tmpl.getAttribute("startNumber") || 1);
    const timeline = first(tmpl, "SegmentTimeline");
    let count;
    if (timeline) {
      count = kids(timeline, "S").reduce((n, s) => n + 1 + Math.max(0, +(s.getAttribute("r") || 0)), 0);
    } else {
      const timescale = +(tmpl.getAttribute("timescale") || 1);
      const dur = +(tmpl.getAttribute("duration") || 0) / timescale;
      count = dur > 0 ? Math.ceil(periodDuration / dur) : 1;
    }
    const urls = [];
    for (let i = 0; i < count; i++) urls.push(new URL(fill(media, rep, startNumber + i), base).href);
    return urls;
  }

  function parseMpd(xml, mpdUrl) {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const root = doc.documentElement;
    const rootBase = resolveBase(root, mpdUrl);
    const total = parseDuration(root.getAttribute("mediaPresentationDuration"));
    const periods = kids(root, "Period");
    const tracks = [];
    let cursor = 0;
    periods.forEach((p, idx) => {
      const start = p.hasAttribute("start") ? parseDuration(p.getAttribute("start")) : cursor;
      const next = periods[idx + 1];
      const duration = p.hasAttribute("duration")
        ? parseDuration(p.getAttribute("duration"))
        : (next && next.hasAttribute("start") ? parseDuration(next.getAttribute("start")) : total) - start;
      cursor = start + duration;
      const pBase = resolveBase(p, rootBase);
      for (const as of kids(p, "AdaptationSet")) {
        const rep = first(as, "Representation");
        if (!isText(as, rep)) continue;
        const lang = as.getAttribute("lang") || (rep && rep.getAttribute("lang")) || "";
        const roles = kids(as, "Role").map((r) => r.getAttribute("value"));
        const aBase = resolveBase(as, pBase);
        const rBase = rep ? resolveBase(rep, aBase) : aBase;
        tracks.push({ periodStart: start, lang, roles, urls: segmentUrls(as, rep, rBase, duration) });
      }
    });
    return tracks;
  }

  globalThis.BisubMpd = { parseMpd };
})();
