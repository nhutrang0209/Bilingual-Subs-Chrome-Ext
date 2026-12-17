# Bilingual Subs (EN + VI)

Chrome extension: shows a Vietnamese line under the English subtitles on HBO Max.

## Install
1. Open `chrome://extensions`, turn on **Developer mode**.
2. **Load unpacked** → pick this folder.
3. Open a show on HBO Max with English subtitles on.
4. First time only: click the video once so Chrome downloads its EN→VI model (a few seconds).

After editing the code: press the reload icon on the extension card, then reload the HBO Max tab.

## How it works
- `src/hook.js` (page world) catches the DASH manifest (`.mpd`) request.
- `src/mpd.js` + `src/vtt.js` download and parse the full EN and VI subtitle tracks.
- `src/translator.js` wraps Chrome's built-in `Translator` API (on-device, free).
- `src/content.js` watches `[data-testid="cueBoxRowTextCue"]`, appends a `.bisub-vi` line under it,
  and pre-translates the next ~90 s of English cues so lines appear with no delay.

## Popup settings
- **Vietnamese source**: Chrome machine translation, or HBO Max's official Vietnamese track
  (falls back to machine translation when a title has none).
- **Vietnamese position**: below or above the English line.
- Font size, colour, on/off.

## Publish to the Chrome Web Store
- Build: `powershell -ExecutionPolicy Bypass -File tools/build.ps1` → `dist/bilingual-subs-<version>.zip`.
- Listing text, permission justifications, privacy answers: `docs/store-listing.md`.
- Privacy policy: `docs/privacy.html`, served by GitHub Pages (`main` / `/docs`).
- Icons: `tools/make-icons.ps1 -OutDir icons`.
- Bump `version` in `manifest.json` before every upload.

## If it breaks
HBO Max may change its player. The subtitle selector is `SITE.cueSelector` in `src/content.js`.
Check the Console for `[bisub]` messages.
