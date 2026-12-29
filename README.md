# NPUI Code Outliner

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
### Recent Updates
- **Multi-Language & Embedded Parsing (`NPLangs.scanDocument`):** Scans HTML landmarks alongside inline `<script>` (JS/TS) and `<style>` (multi-line CSS selectors), plus Markdown `H1`–`H6` headings and language-tagged fenced code blocks (` ```python `, ` ```js `, ` ```css `, etc.).
- **Local Files, CDNs & Conversations:** Directly fetches local `file:///` files from disk, sniffs languages on extensionless URLs, detects minified single-line bundles, and indexes multi-snippet web pages and AI conversations under their `<h2>`/`<h3>` topic headings.
- **Visual Hierarchy & Navigation:** Displays `start-end` block line ranges, color-codes rows by tag (`TODO`, `BUG`, `FIXME`, `PIN`, `SECTION`, and `H1`–`H6`), and indents Markdown headings when sorted by line number.
---

## Support This Project

If these tools save you time and you'd like to support further development, you can **[support the project via Revolut](https://revolut.me/josipdrazin)** (supports cards, Apple Pay, Google Pay, and Revolut transfers).

Other ways to help:
- ⭐ **Star the repository** so more Notepad++ users can discover it
- 🐛 **Report bugs or suggest features** by opening an issue

---

## License

MIT
