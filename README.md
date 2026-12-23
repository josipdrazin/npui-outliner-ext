# NPUI Code Outliner

![Preview Screenshot](preview.png)

A lightweight browser sidebar extension for Firefox and Chrome/Edge that extracts code declarations, comment bookmarks, and custom line pins from source files on the web.

## Features
* **Symbol & Comment Outlining:** Automatically detects functions, classes, structs, and comment tags (`TODO`, `FIXME`, `NOTE`, `HACK`, `BUG`, `OPTIMIZE`, `REVIEW`, `BOOKMARK`, `SECTION`) across 20+ languages via `NPLangs.js`.
* **Custom Comment Keywords:** Add or reset custom tag keywords inline via **Preferences -> Manage Custom Keywords...** (persisted in `chrome.storage.local`).
* **Top-Aligned Smooth Jump:** Click any row to scroll the target line to the top of the viewport with a highlight flash (supports GitHub React virtualized code views, classic blob tables, `<textarea>`, and `<pre>`).
* **Persistent URL Pins:** Right-click any item to pin it to the top of the outline for that specific URL.

## Installation (Developer / Unpacked Mode)

### Firefox
1. Open `about:debugging` and click **This Firefox**.
2. Click **Load Temporary Add-on...** and select `npui-outliner-ext/manifest.json`.
3. Click the toolbar icon (or `Ctrl+B`) to open the sidebar.

### Chrome / Edge
1. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select the `npui-outliner-ext/` folder.
3. Click the extension toolbar icon to open the Side Panel.

## Shared Core Files
`NPUI.js` and `NPLangs.js` are bundled locally so the extension runs self-contained with zero external dependencies.

---

## Support
If my works helped you in any way, you can [support the project via Revolut](https://revolut.me/josipdrazin).

---
