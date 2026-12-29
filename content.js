(function() {
  if (window.__NPUI_OUTLINER_BOUND__) return;
  window.__NPUI_OUTLINER_BOUND__ = true;

  var highlightStyle = document.createElement("style");
  highlightStyle.textContent =
    ".npui-jump-flash { background-color: #fde047 !important; transition: background-color 1.2s ease-out; }";
  document.head.appendChild(highlightStyle);
  var style = document.createElement("style");
  style.textContent =
    ".npui-jump-flash { background-color: #fde047 !important; transition: background-color 1.2s ease-out; scroll-margin-top: 72px; }";
  document.head.appendChild(style);

  function extractCodeLines() {
    // 0. Raw non-HTML file opened directly in the browser (e.g. .md, .js, .py, .css, .txt)
    if (document.contentType && document.contentType !== "text/html" && document.contentType !== "application/xhtml+xml") {
      var rawText = (document.body ? document.body.textContent : document.documentElement.textContent) || "";
      return {
        mode: "pre",
        element: document.querySelector("pre") || document.body,
        lines: rawText.replace(/\r\n/g, "\n").split("\n")
      };
    }
    // 1. GitHub React Embedded Data (always has 100% of lines, never virtualized!)
    var ghDataEl = document.querySelector('script[data-target="react-app.embeddedData"]');
    if (ghDataEl && ghDataEl.textContent) {
      try {
        var parsed = JSON.parse(ghDataEl.textContent);
        var blob = parsed && parsed.payload && parsed.payload.blob;
        if (blob && Array.isArray(blob.rawLines)) {
          return { mode: "github-react", lines: blob.rawLines };
        }
      } catch (e) {}
    }

    // 2. GitHub Read-Only Textarea fallback
    var ghTextarea = document.getElementById("read-only-cursor-text-area");
    if (ghTextarea && ghTextarea.value) {
      return {
        mode: "github-react",
        lines: ghTextarea.value.replace(/\r\n/g, "\n").split("\n")
      };
    }

    // 2. GitHub Classic / Gist Table View (.blob-code-inner)
    var ghClassicLines = document.querySelectorAll("td.blob-code-inner");
    if (ghClassicLines.length > 0) {
      return {
        mode: "dom",
        elements: Array.prototype.slice.call(ghClassicLines),
        lines: Array.prototype.map.call(ghClassicLines, function(el) { return el.textContent || ""; })
      };
    }

    // 3. GitLab Code View (.line)
    var glLines = document.querySelectorAll(".file-content .line");
    if (glLines.length > 0) {
      return {
        mode: "dom",
        elements: Array.prototype.slice.call(glLines),
        lines: Array.prototype.map.call(glLines, function(el) { return el.textContent || ""; })
      };
    }

    // 4. Active or Largest <textarea>
    var activeEl = document.activeElement;
    var ta = (activeEl && activeEl.tagName === "TEXTAREA")
      ? activeEl
      : document.querySelector("textarea");
    if (ta && ta.value) {
      return {
        mode: "textarea",
        element: ta,
        lines: ta.value.replace(/\r\n/g, "\n").split("\n")
      };
    }

    // 5. Fallback: Collect headings (h2/h3) and substantial <pre> blocks in DOM order
    var root = document.querySelector("main, [role='main'], #rcnt, #center_col") || document.body;
    var nodes = root.querySelectorAll("h2, h3, pre");
    var validItems = [];
    var hasPre = false;

    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      // Skip hidden elements or elements inside nav/header/footer/aside
      if (!el.offsetParent && el.tagName !== "PRE") continue;
      if (el.closest("nav, header, footer, aside, [role='navigation']")) continue;

      if (el.tagName === "PRE") {
        var txt = (el.textContent || "").replace(/\r\n/g, "\n");
        if (txt.trim().length >= 30) {
          validItems.push({ type: "pre", el: el, text: txt });
          hasPre = true;
        }
      } else {
        var hText = (el.textContent || "").replace(/\s+/g, " ").trim();
        // Filter out UI boilerplate headings (e.g. "Accessibility links", "Search Results")
        if (hText.length >= 3 && hText.length <= 120 && !/^(Accessibility|Search|Filters|People also ask)/i.test(hText)) {
          var level = el.tagName === "H2" ? "## " : "### ";
          validItems.push({ type: "heading", el: el, text: level + hText });
        }
      }
    }

    if (hasPre) {
      var combinedLines = [];
      var lineElements = [];

      for (var p = 0; p < validItems.length; p++) {
        var item = validItems[p];

        if (item.type === "heading") {
          combinedLines.push(item.text);
          lineElements.push(item.el);
          combinedLines.push("");
          lineElements.push(item.el);
          continue;
        }

        var preEl = item.el;
        var codeEl = preEl.querySelector("code");
        var cls = ((codeEl && codeEl.className) || preEl.className || "");
        var langMatch = /(?:language-|lang-)([a-z0-9+#_-]+)/i.exec(cls);
        var lang = langMatch ? langMatch[1].toLowerCase() : "";

        if (!lang) {
          var snippet = item.text.slice(0, 1200);
          if (/^\s*(?:def\s+\w+|class\s+\w+\s*[:(]|from\s+\S+\s+import)/m.test(snippet)) lang = "py";
          else if (/^\s*<!DOCTYPE|<html|<div|<section|<script|<style/im.test(snippet)) lang = "html";
          else if (/^\s*(?:function\b|const\b|let\b|var\b|export\b|import\b|[A-Za-z_$]\w*\s*:\s*function)/m.test(snippet)) lang = "js";
          else if (/^\s*[.#][A-Za-z_-][\w-]*\s*\{/m.test(snippet)) lang = "css";
        }

        combinedLines.push("```" + lang);
        lineElements.push(preEl);

        var blockLines = item.text.split("\n");
        for (var b = 0; b < blockLines.length; b++) {
          combinedLines.push(blockLines[b]);
          lineElements.push(preEl);
        }

        combinedLines.push("```");
        lineElements.push(preEl);
      }

      return {
        mode: "multi-pre",
        lineElements: lineElements,
        lines: combinedLines
      };
    }
    return { mode: "none", lines: [] };
  }

  function flashRow(el) {
    if (!el) return;
    var row = el.closest(".react-code-line-container") || el.parentElement || el;
    row.classList.remove("npui-jump-flash");
    void row.offsetWidth;
    row.classList.add("npui-jump-flash");
    setTimeout(function() { row.classList.remove("npui-jump-flash"); }, 1500);
  }

  function jumpToLine(lineIdx, totalLines) {
    var lineNum = lineIdx + 1;

    // 1. Direct DOM lookup (GitHub React, GitHub Classic, Gist)
    var lineCell = document.querySelector('[data-line-number="' + lineNum + '"]') ||
                   document.getElementById("LC" + lineNum);
    if (lineCell) {
      flashRow(lineCell);
      lineCell.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    // 2. Virtualized GitHub React File Fallback
    var ghContainer = document.querySelector(".react-code-file-contents") ||
                      document.querySelector("[data-hpc]");
    if (ghContainer && totalLines > 0) {
      var rect = ghContainer.getBoundingClientRect();
      var absTop = window.scrollY + rect.top;
      var targetY = absTop + (ghContainer.offsetHeight * (lineIdx / totalLines)) - 72;
      window.scrollTo({ top: Math.max(0, targetY), behavior: "instant" });

      setTimeout(function() {
        var mountedCell = document.querySelector('[data-line-number="' + lineNum + '"]');
        if (mountedCell) {
          flashRow(mountedCell);
          mountedCell.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
      return;
    }

    // 3. Textarea & Raw <pre> Fallback (top-aligned with ~3 lines of context)
    var extracted = extractCodeLines();
    if (extracted.mode === "textarea" && extracted.element) {
      var ta = extracted.element;
      var lines = extracted.lines;
      var charStart = 0;
      for (var i = 0; i < lineIdx && i < lines.length; i++) charStart += lines[i].length + 1;
      ta.focus();
      ta.setSelectionRange(charStart, charStart + (lines[lineIdx] ? lines[lineIdx].length : 0));
      var lh = parseInt(getComputedStyle(ta).lineHeight, 10) || 18;
      ta.scrollTop = Math.max(0, (lineIdx - 3) * lh);
    } else if (extracted.mode === "pre" && extracted.element) {
      var pre = extracted.element;
      var count = Math.max(1, extracted.lines.length);
      var preTop = window.scrollY + pre.getBoundingClientRect().top;
      var y = preTop + (pre.scrollHeight * (lineIdx / count)) - 60;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    } else if (extracted.mode === "multi-pre" && extracted.lineElements && extracted.lineElements[lineIdx]) {
      var targetPre = extracted.lineElements[lineIdx];
      flashRow(targetPre);
      targetPre.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // 4. Rendered HTML Page Fallback (scroll by line ratio if no <pre>/<textarea> exists)
    if (extracted.mode === "none" && totalLines > 1) {
      var ratio = lineIdx / (totalLines - 1);
      var targetScroll = Math.max(0, (document.documentElement.scrollHeight - window.innerHeight) * ratio);
      window.scrollTo({ top: targetScroll, behavior: "smooth" });
    }
  }

  chrome.runtime.onMessage.addListener(function(msg, sender, sendResponse) {
    if (msg.action === "GET_LINES") {
      var extracted = extractCodeLines();
      sendResponse({
        url: location.href,
        title: document.title,
        lines: extracted.lines
      });
      return true;
    }

    if (msg.action === "JUMP_LINE") {
      jumpToLine(msg.line, msg.totalLines);
      sendResponse({ ok: true });
      return true;
    }
  });
})();
