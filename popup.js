const DEFAULTS = { enabled: true, source: "chrome", position: "below", scale: 0.9, color: "#ffe066" };

chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const [key, value] of Object.entries(s)) {
    const el = document.getElementById(key);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = value;
    else el.value = value;
  }
});

for (const key of Object.keys(DEFAULTS)) {
  const el = document.getElementById(key);
  el.addEventListener("input", () => {
    const value = el.type === "checkbox" ? el.checked : el.type === "range" ? parseFloat(el.value) : el.value;
    chrome.storage.sync.set({ [key]: value });
  });
}
