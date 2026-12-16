// Wrapper around Chrome's built-in Translator API (on-device, free).
(() => {
  const SRC = "en";
  const DST = "vi";
  const cache = new Map();
  const pending = new Map();
  let translator = null;
  let creating = null;
  let state = "idle";
  let progress = 0;
  const listeners = new Set();

  function setState(s, p) {
    state = s;
    if (p !== undefined) progress = p;
    listeners.forEach((fn) => fn(state, progress));
  }

  async function ensure() {
    if (translator) return translator;
    if (creating) return creating;
    if (!("Translator" in self)) {
      setState("unsupported");
      return null;
    }
    const availability = await Translator.availability({ sourceLanguage: SRC, targetLanguage: DST });
    if (availability === "unavailable") {
      setState("unsupported");
      return null;
    }
    if (availability !== "available" && !(navigator.userActivation && navigator.userActivation.isActive)) {
      setState("need-gesture");
      return null;
    }
    setState(availability === "available" ? "loading" : "downloading", 0);
    creating = Translator.create({
      sourceLanguage: SRC,
      targetLanguage: DST,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => setState("downloading", e.loaded));
      },
    })
      .then((t) => {
        translator = t;
        setState("ready", 1);
        return t;
      })
      .catch((err) => {
        console.warn("[bisub] Translator.create failed", err);
        setState("error");
        return null;
      })
      .finally(() => {
        creating = null;
      });
    return creating;
  }

  function cached(text) {
    return cache.get(text);
  }

  async function translate(text) {
    if (!text) return "";
    if (cache.has(text)) return cache.get(text);
    if (pending.has(text)) return pending.get(text);
    const job = (async () => {
      const t = await ensure();
      if (!t) return null;
      const out = await t.translate(text);
      cache.set(text, out);
      return out;
    })()
      .catch((err) => {
        console.warn("[bisub] translate failed", err);
        return null;
      })
      .finally(() => pending.delete(text));
    pending.set(text, job);
    return job;
  }

  globalThis.BisubTranslator = {
    ensure,
    translate,
    cached,
    get state() {
      return state;
    },
    get progress() {
      return progress;
    },
    onState(fn) {
      listeners.add(fn);
    },
  };
})();
