// Minimal WebVTT parser -> [{ start, end, text }] (seconds, plain text).
(() => {
  const TIME = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{3})/;

  function toSeconds(s) {
    const m = TIME.exec(s);
    if (!m) return NaN;
    return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000;
  }

  const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&lrm;": "", "&rlm;": "" };

  function cleanText(lines) {
    return lines
      .join(" ")
      .replace(/<[^>]*>/g, "")
      .replace(/&[a-z#0-9]+;/gi, (e) => (e in ENTITIES ? ENTITIES[e] : e))
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseVtt(text) {
    const cues = [];
    const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
    for (const block of blocks) {
      const lines = block.split("\n");
      const i = lines.findIndex((l) => l.includes("-->"));
      if (i < 0) continue;
      const [a, b] = lines[i].split("-->");
      const start = toSeconds(a);
      const end = toSeconds(b);
      const body = cleanText(lines.slice(i + 1));
      if (!isNaN(start) && !isNaN(end) && body) cues.push({ start, end, text: body });
    }
    return cues;
  }

  globalThis.BisubVtt = { parseVtt, normalize: (s) => cleanText([s]) };
})();
