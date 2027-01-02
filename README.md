# NPUI Code Outliner

A lightweight, zero-dependency browser sidebar extension for **Firefox** and **Chrome/Edge** that extracts code declarations, comment bookmarks, Markdown headings, and custom line pins from source files on the web.

## Full Feature Gallery (14 Screenshots)

[![Open Interactive Gallery](preview.webp)](https://josipdrazin.github.io/?npui-code-outliner-gallery=1&slide=1&img=1)

| 1 | 2 | 3 | 4 |
| :---: | :---: | :---: | :---: |
| [<img src="https://josipdrazin.github.io/galleries/npui-code-outliner/images/002.webp" width="180"/>](https://josipdrazin.github.io/?slide=1&img=2&npui-code-outliner-gallery=1) | [<img src="https://josipdrazin.github.io/galleries/npui-code-outliner/images/003.webp" width="180"/>](https://josipdrazin.github.io/?slide=1&img=3&npui-code-outliner-gallery=1) | [<img src="https://josipdrazin.github.io/galleries/npui-code-outliner/images/004.webp" width="180"/>](https://josipdrazin.github.io/?slide=1&img=4&npui-code-outliner-gallery=1) | [<img src="https://josipdrazin.github.io/galleries/npui-code-outliner/images/005.webp" width="180"/>](https://josipdrazin.github.io/?slide=1&img=5&npui-code-outliner-gallery=1) |

*Click the preview or any thumbnail above to open the interactive 14-screenshot viewer on [josipdrazin.github.io](https://josipdrazin.github.io/?npui-code-outliner-gallery=1).*

*[Available on Firefox Addons](https://addons.mozilla.org/en-US/firefox/addon/npui-code-outliner).*

## Features
* **Symbol & Comment Outlining:** Automatically detects functions, classes, structs, CSS rules, embedded `<script>`/`<style>` blocks, Markdown headings (`H1`–`H6`), and comment tags (`TODO`, `FIXME`, `NOTE`, `HACK`, `BUG`, `OPTIMIZE`, `REVIEW`, `BOOKMARK`, `SECTION`) across 20+ languages via `NPLangs.js`, including nested `<TAG>:` / `:<TAG>` block ranges.
* **Virtual DOM Folding:** Double-click any foldable block (or right-click -> **Toggle Fold Block**) to collapse or expand code regions directly on the page with clickable `...` placeholders, plus **Fold All Blocks** and **Unfold All Blocks** in Preferences.
* **Custom Comment Keywords:** Add or reset custom tag keywords inline via **Preferences -> Manage Custom Keywords...** (persisted in `storage.local`).
* **Instant Search & Column Sorting:** Filter symbols and comments in real time, and sort by **Line**, **Description**, or **Tag** via column headers or the sort menu.
* **Top-Aligned Smooth Jump:** Single-click any row to scroll the target line to the top of the viewport with a highlight flash (supports GitHub React virtualized code views, classic blob tables, `https://githubusercontent.com`, local `file://` files, `<textarea>`, and `<pre>`).
* **Persistent URL Pins:** Right-click any item to pin it to the top of the outline for that specific URL.

## Shared Core Files & Privacy
`NPUI.js` and `NPLangs.js` are bundled locally so the extension runs self-contained with zero external dependencies, network requests, or data collection.

---

---
## Support This Project

[![Donate via Revolut](https://img.shields.io)](https://revolut.me/josipdrazin)

If **NPUI Code Outliner** helps you in any way and you'd like to support further development, you can **[support the project via Revolut](https://revolut.me/josipdrazin)** (supports cards, Apple Pay, Google Pay, and Revolut transfers).

Other ways to help:
- ⭐ **Star the repository** so more Notepad++ users can discover it
- 🐛 **Report bugs or suggest features** by opening an issue
---

## License

MIT License
