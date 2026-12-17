# Chrome Web Store submission

Copy these into the Developer Dashboard.

## Package
Run `powershell -ExecutionPolicy Bypass -File tools/build.ps1` and upload `dist/bilingual-subs-<version>.zip`.

## Store listing

**Name**: Bilingual Subs (EN + VI)

**Summary** (max 132 chars):
> See English and Vietnamese subtitles together on HBO Max. On-device translation, or the title's official Vietnamese subtitles.

**Category**: Education → Language learning (fallback: Entertainment)

**Language**: English

**Description**:
```
Watch with English subtitles and never miss a line: Bilingual Subs shows a Vietnamese translation right under (or above) each English subtitle.

FEATURES
• English + Vietnamese on screen at the same time
• Free, on-device translation with Chrome's built-in Translator — nothing is sent to a server
• Lines are translated ahead of time, so the Vietnamese appears with the English, no lag
• Use the title's official Vietnamese subtitles instead of machine translation when available
• Choose position (above / below), font size and colour

HOW TO USE
1. Open a title on HBO Max and turn on English subtitles.
2. The first time, click the video once so Chrome can download its English→Vietnamese language pack (a few seconds).
3. Open the extension popup to change the source, position, size or colour.

REQUIREMENTS
Chrome 138 or later on desktop (Windows, macOS, Linux, ChromeOS).

PRIVACY
No data collection, no analytics, no accounts. Only your settings are saved.

This extension is not affiliated with or endorsed by HBO or Warner Bros. Discovery.
```

**Graphics** (you provide):
- Icon: `icons/icon128.png` (already in the package)
- Screenshots: at least 1, 1280×800 or 640×400. Do not use real show frames; use a blurred or neutral background.
- Small promo tile: 440×280 (optional but recommended)

## Privacy tab

**Single purpose**:
> Shows a Vietnamese translation alongside the English subtitles while watching HBO Max.

**Permission justifications**:
- `storage`: Saves the user's settings (on/off, Vietnamese source, position, font size, colour).
- Host access (content scripts on `*.hbomax.com`, `*.max.com`): Needed to read the subtitle line shown by the HBO Max player and display the Vietnamese line next to it. A small script in the page's context watches for the video manifest request so the extension can load the full subtitle tracks and translate them ahead of time; it does not modify or read any other requests.

**Remote code**: No, I am not using remote code.

**Data usage**: tick nothing (no data collected). Then certify all three statements:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL**: `https://nhutrang0209.github.io/Bilingual-Subs-Chrome-Ext/privacy.html`
(enable GitHub Pages: repo Settings → Pages → Deploy from a branch → `main` / `/docs`)

## Distribution
- Visibility: Public (or Unlisted to test with a link first)
- Regions: all
