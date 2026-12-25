
/*  Visit my other projects on github  */
/* https://github.com/josipdrazin/html-slideshow-builder */
/* https://github.com/josipdrazin/npp-edge-dock */
/* https://github.com/josipdrazin/jn-npp-ui */
/* https://github.com/josipdrazin/npui-json-inspector */
/* https://github.com/josipdrazin/npui-outliner-ext */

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

    // 5. Fallback: Largest <pre> block on page
    var pres = document.querySelectorAll("pre");
    var bestPre = null;
    var maxLen = 0;
    for (var i = 0; i < pres.length; i++) {
      var len = (pres[i].textContent || "").length;
      if (len > maxLen) {
        maxLen = len;
        bestPre = pres[i];
      }
    }
    if (bestPre && maxLen > 0) {
      return {
        mode: "pre",
        element: bestPre,
        lines: bestPre.textContent.replace(/\r\n/g, "\n").split("\n")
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
      jumpToLine(msg.line);
      sendResponse({ ok: true });
      return true;
    }
  });
})();
