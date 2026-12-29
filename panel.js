(function() {

  var panel = new NPUI.DockPanel({
    dockable: { name: "NPUI Code Outliner" },
    donateUrl: "https://revolut.me/josipdrazin"
  });

  var bookmarksList = [];
  var customPinsByUrl = {};
  var currentUrl = "";
  var showDecls = true;
  
  var DEFAULT_KEYWORDS = ["TODO", "FIXME", "NOTE", "HACK", "BUG", "OPTIMIZE", "REVIEW", "BOOKMARK", "SECTION"];
  var customKeywords = [];
  var lastTotalLines = 0;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildCommentRegex() {
    var allKeys = DEFAULT_KEYWORDS.concat(customKeywords);
    var pattern = "(?:\\/\\/|<#|#|\\/\\*|--)\\s*(" + allKeys.map(escapeRegex).join("|") + "):\\s*((?:[^\\r\\n*#]|\\*(?!\\/)|#(?!>))*)";
    return new RegExp(pattern, "i");
  }

  // Build NPUI Layout
  panel.Layout(
    "toolbar( searchBox@NPUI.TextBox, btnSearch@NPUI.IconButton, btnSort@NPUI.IconButton, btnRefresh@NPUI.IconButton, btnPrefs@NPUI.IconButton )@NPUI.HBox / " +
    "kwDrawer( kwRow( kwInput@NPUI.TextBox, btnKwAdd@NPUI.IconButton )@NPUI.HBox, kwStatus@NPUI.Label )@NPUI.VBox / " +
    "grid@NPUI.GridView",
    {
      searchBox: {
        placeholder: "Search symbols & comments...",
        onkeyup: function() { panel.grid._applyFilter(); }
      },
      btnSearch: {
        icon: "icons/search-24x24.png",
        title: "Filter",
        onclick: function() { panel.grid._applyFilter(); }
      },
      btnSort: {
        icon: "icons/sort-24x24.png",
        title: "Sort",
        onclick: function(btn) { sortMenu.showBelow(btn); }
      },
      btnRefresh: {
        icon: "icons/refresh-24x24.png",
        title: "Rescan Page",
        onclick: function() {
          panel.grid.sortBy(null);
          scanActiveTab();
        }
      },
      btnPrefs: {
        icon: "icons/prefs-24x24.png",
        title: "Preferences",
        onclick: function(btn) { prefsMenu.showBelow(btn); }
      },
      kwDrawer: {
        hidden: true
      },
      kwInput: {
        placeholder: "Add keyword (e.g. BOOKMARK, PERF)...",
        onkeydown: function(w, e) {
          if (e.key === "Enter") addNewKeyword();
        }
      },
      btnKwAdd: {
        icon: "icons/add-24x24.png", // or any 24x24 icon in your icons/ folder
        title: "Add Keyword",
        onclick: function() { addNewKeyword(); }
      },
      kwStatus: {
        text: "No custom keywords added."
      },
      grid: {
        columns: [
          { label: "Line",        key: "displayLine", sortKey: "line" },
          { label: "Description", key: "desc" },
          { label: "Tag",         key: "tag" }
        ],
        multiSelect: false,
        onSelect: function(sel) {
          if (sel && sel.length > 0) sendJump(sel[0].line);
        },
        onSubmit: function(sel) {
          if (sel && sel.length > 0) sendToggleFold(sel[0]);
        }
      }
    }
  );

/* SECTION: --- Sort setup --- */

  panel.grid._filterBox = panel.searchBox;

  function syncSortMenu(mode) {
    var idx = ["line", "tag", "desc"].indexOf(mode);
    if (idx !== -1) {
      sortMenu.setRadio("bmSortKey", idx);
    }
  }

  // Apply tag-based color classes to GridView rows after every render/filter/sort
  function styleGridRows() {
    var rows = panel.grid._node.querySelectorAll("tbody tr");
    var data = panel.grid._filtered || panel.grid._data || [];

    for (var i = 0; i < rows.length; i++) {
      var item = data[i];
      var tr = rows[i];
      if (!item || !tr) continue;

      var tag = (item.tag || "").toUpperCase();
      if (item.isCustom || tag === "PIN") {
        tr.classList.add("npui-pin-row");
      } else if (tag === "BUG" || tag === "FIXME") {
        tr.classList.add("npui-tag-bug");
      } else if (tag === "TODO") {
        tr.classList.add("npui-tag-todo");
      } else if (tag === "HACK" || tag === "REVIEW") {
        tr.classList.add("npui-tag-hack");
      } else if (tag === "NOTE" || tag === "OPTIMIZE") {
        tr.classList.add("npui-tag-note");
      } else if (tag === "BOOKMARK" || tag === "SECTION") {
        tr.classList.add("npui-tag-bookmark");
      } else if (tag === "H1" || tag === "H2" || tag === "H3") {
        tr.classList.add("npui-tag-md-major");
      } else if (tag === "H4" || tag === "H5" || tag === "H6") {
        tr.classList.add("npui-tag-md-minor");
      } else if (tag !== "-" && tag !== "INFO") {
        tr.classList.add("npui-tag-decl");
      }
    }
  }

  // Hook into GridView's table render & sort so colors and radio selection stay in sync
  var origRenderTable = panel.grid._renderTable.bind(panel.grid);
  panel.grid._renderTable = function() {
    origRenderTable();
    styleGridRows();
  };

  panel.grid.onSort(function(key) {
    if (key) syncSortMenu(key);
  });

  /* :SECTION --- Sort setup --- */

  /* SECTION: --- Menus --- */
  var sortMenu = new NPUI.PopupMenu(panel);
  sortMenu.addRadioItem("Sort by Line Number", "bmSortKey", true, function() {
    panel.grid.sortBy("line", true);
  });
  sortMenu.addRadioItem("Sort by Tag", "bmSortKey", false, function() {
    panel.grid.sortBy("tag", true);
  });
  sortMenu.addRadioItem("Sort Alphabetically", "bmSortKey", false, function() {
    panel.grid.sortBy("desc", true);
  });

  var prefsMenu = new NPUI.PopupMenu(panel);
  prefsMenu.addCheckboxItem("Show Code Declarations", true, function(checked) {
    showDecls = checked;
    scanActiveTab();
  });

  prefsMenu.addSeparator();

  prefsMenu.addItem("Manage Custom Keywords...", function() {
    renderKeywordStatus();
    panel.kwDrawer.toggle();
    if (!panel.kwDrawer._node.classList.contains("ui-hidden")) {
      panel.kwInput._node.focus();
    }
  });
  prefsMenu.addItem("Reset Custom Keywords", function() {
    customKeywords = [];
    chrome.storage.local.set({ npuiCustomKeywords: [] });
    renderKeywordStatus();
    scanActiveTab();
  });

  prefsMenu.addSeparator();

  prefsMenu.addItem("Clear Pins for This URL", function() {
    delete customPinsByUrl[currentUrl];
    savePins();
    scanActiveTab();
  });
  
  prefsMenu.addSeparator();

  prefsMenu.addItem("Fold All Blocks", function() {
    sendSetAllFolds(true);
  });
  prefsMenu.addItem("Unfold All Blocks", function() {
    sendSetAllFolds(false);
  });

  prefsMenu.addSeparator();

  prefsMenu.addItem("Support / Donate (Revolut)", function() {
    chrome.tabs.create({ url: "https://revolut.me" });
  });


  // Right-click context menu on GridView to Pin/Unpin lines
  var ctxMenu = new NPUI.PopupMenu(panel);
  var ctxRow = null;

  ctxMenu.addItem("Toggle Fold Block", function() {
    if (ctxRow) sendToggleFold(ctxRow);
  });

  ctxMenu.addSeparator();

  ctxMenu.addItem("Pin Line to Top", function() {
    if (!ctxRow) return;
    if (!customPinsByUrl[currentUrl]) customPinsByUrl[currentUrl] = [];
    var exists = customPinsByUrl[currentUrl].some(function(p) { return p.line === ctxRow.line; });
    if (!exists) {
      customPinsByUrl[currentUrl].push({
        line: ctxRow.line,
        displayLine: String(ctxRow.line + 1),
        tag: "PIN",
        rawDesc: ctxRow.rawDesc || ctxRow.desc,
        indentLevel: 0,
        desc: ctxRow.rawDesc || ctxRow.desc,
        isCustom: true
      });
      savePins();
      scanActiveTab();
    }
  });

  ctxMenu.addItem("Remove Pin", function() {
    if (!ctxRow || !customPinsByUrl[currentUrl]) return;
    customPinsByUrl[currentUrl] = customPinsByUrl[currentUrl].filter(function(p) {
      return p.line !== ctxRow.line;
    });
    savePins();
    scanActiveTab();
  });

  panel.grid._node.oncontextmenu = function(e) {
    e.preventDefault();
    ctxRow = null;
    var el = e.target;
    while (el && el !== panel.grid._node) {
      if (el.tagName === "TR" && el.parentNode && el.parentNode.tagName === "TBODY") {
        var idx = el.rowIndex - 1;
        ctxRow = (panel.grid._filtered || bookmarksList)[idx] || null;
        break;
      }
      el = el.parentNode;
    }
    if (ctxRow) ctxMenu.showAt(e.clientX, e.clientY);
  };
  /* :SECTION Menus */
  /* SECTION: --- Chrome Storage & Tab Messaging --- */

  function renderKeywordStatus() {
    panel.kwStatus._node.textContent = customKeywords.length
      ? ("Custom: " + customKeywords.join(", "))
      : "No custom keywords added.";
  }

  function addNewKeyword() {
    var clean = panel.kwInput.getValue().trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!clean) return;
    if (DEFAULT_KEYWORDS.indexOf(clean) === -1 && customKeywords.indexOf(clean) === -1) {
      customKeywords.push(clean);
      chrome.storage.local.set({ npuiCustomKeywords: customKeywords });
      renderKeywordStatus();
      panel.kwDrawer.toggle();
      scanActiveTab();
    }
    panel.kwInput.setValue("");
  }

  function savePins() {
    if (chrome && chrome.storage) {
      chrome.storage.local.set({ npuiPins: customPinsByUrl });
    }
  }

  function loadSettings(cb) {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(["npuiPins", "npuiCustomKeywords"], function(res) {
        customPinsByUrl = (res && res.npuiPins) ? res.npuiPins : {};
        customKeywords = (res && Array.isArray(res.npuiCustomKeywords)) ? res.npuiCustomKeywords : [];
        if (cb) cb();
      });
    } else if (cb) {
      cb();
    }
  }
  
  /* :SECTION --- Chrome Storage & Tab Messaging --- */

  var FALLBACK_DECL_BY_EXT = {
    js:   /^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:(function\*?|class)\s+([A-Za-z_$][\w$]*)|(?:(?:var|let|const)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(?:async\s+)?(function)\b)/,
    mjs:  /^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:(function\*?|class)\s+([A-Za-z_$][\w$]*)|(?:(?:var|let|const)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(?:async\s+)?(function)\b)/,
    jsx:  /^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:(function\*?|class)\s+([A-Za-z_$][\w$]*)|(?:(?:var|let|const)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(?:async\s+)?(function)\b)/,
    ts:   /^\s*(?:export\s+)?(?:abstract\s+)?(function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/,
    tsx:  /^\s*(?:export\s+)?(?:abstract\s+)?(function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/,
    py:   /^\s*(?:async\s+)?(def|class)\s+([A-Za-z_]\w*)/,
    php:  /^\s*(?:abstract\s+|final\s+|public\s+|private\s+|protected\s+|static\s+)*(function|class|interface|trait|namespace)\s+([A-Za-z_]\w*)/,
    java: /^\s*(?:public|private|protected|static|abstract|final|\s)*(class|interface|enum|@interface)\s+([A-Za-z_]\w*)/,
    cs:   /^\s*(?:public|private|protected|internal|static|abstract|sealed|partial|\s)*(class|struct|interface|enum|namespace|record)\s+([A-Za-z_]\w*)/,
    cpp:  /^\s*(?:template\s*<[^>]+>\s*)?(class|struct|namespace|enum(?:\s+class)?)\s+([A-Za-z_]\w*)/,
    go:   /^\s*(func|type)\s+(?:\([^)]+\)\s*)?([A-Za-z_]\w*)/,
    rs:   /^\s*(?:pub(?:\([^)]+\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|impl|mod)\s+([A-Za-z_]\w*)/,
    rb:   /^\s*(def|class|module)\s+([A-Za-z_][\w:!?=]*)/,
    lua:  /^\s*(?:local\s+)?(function)\s+([A-Za-z_][\w.:]*)/,
    sh:   /^\s*(?:(function)\s+)?([A-Za-z_]\w*)\s*\(\s*\)\s*\{/,
    sql:  /^\s*CREATE\s+(?:OR\s+REPLACE\s+)?(TABLE|VIEW|PROCEDURE|FUNCTION|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z0-9_.\[\]"`]+)/i
  };

  var KNOWN_EXTS = /^(php|phtml|c|h|cpp|cc|cxx|hpp|hh|cs|java|html|htm|xml|svg|bat|cmd|ini|cfg|conf|asp|sql|vb|vbs|css|js|mjs|cjs|jsx|ts|tsx|pl|pm|py|pyw|lua|sh|bash|zsh|lisp|el|scm|asm|s|properties|rb|au3|hs|cmake|yaml|yml|md|markdown)$/i;

  function sniffExtensionFromContent(lines) {
    var sample = lines.slice(0, 80).join("\n");
    if (/^\s*<!DOCTYPE\s+html|<html\b|<head\b|<body\b|<script\b|<style\b/i.test(sample)) return "html";
    if (/^\s*<\?xml\b|<svg\b/i.test(sample)) return "xml";
    if (/^\s*<\?php\b/i.test(sample)) return "php";
    if (/^\s*#!.*\bpython/i.test(sample) || /^\s*(?:from\s+\S+\s+import|def\s+\w+\s*\(|class\s+\w+\s*[:(])/m.test(sample)) return "py";
    if (/^\s*#!.*\b(?:bash|sh|zsh)\b/i.test(sample)) return "sh";
    if (/^\s*(?:import\s+.*from\s+['"]|export\s+(?:default\s+)?(?:function|class|const)|(?:async\s+)?function\s*[*(A-Za-z_$]|(?:var|let|const)\s+[A-Za-z_$][\w$]*\s*=|[A-Za-z_$][\w$]*\s*:\s*(?:async\s+)?function\s*\(|=>\s*\{)/m.test(sample)) return "js";
    if (/^\s*(?:[.#][A-Za-z_-][\w-]*|@(?:media|keyframes|supports))\s*\{/m.test(sample)) return "css";
    if (/^\s*#{1,6}\s+\S/m.test(sample)) return "md";
    return "";
  }


  function getFakeViewForLangs(url, lines) {
    var cleanPath = (url || "").split("?")[0].split("#")[0];
    var fileName = cleanPath.split("/").pop() || "";
    var ext = (fileName.indexOf(".") !== -1) ? fileName.split(".").pop().toLowerCase() : "";

    if (!KNOWN_EXTS.test(ext)) {
      if (lines.length > 0 && (/^```/.test(lines[0]) || /^#{1,6}\s+\S/.test(lines[0]))) {
        ext = "md";
      } else {
        ext = sniffExtensionFromContent(lines);
      }
    }

    return {
      ext: ext,
      file: 0,
      files: [ext ? ("file." + ext) : "file"],
      lines: {
        count: lines.length,
        get: function(i) { return { text: lines[i] || "" }; }
      }
    };
  }

  function formatDisplayLine(startIdx, endIdx) {
    return (endIdx > startIdx)
      ? ((startIdx + 1) + "-" + (endIdx + 1))
      : String(startIdx + 1);
  }

  function parseLines(url, lines) {
    lastTotalLines = lines.length;
    bookmarksList = [];
    var fakeView = getFakeViewForLangs(url, lines);
    var activeCommentRegex = buildCommentRegex();
    var hasNPLangs = (typeof NPLangs !== "undefined");

    // 1. Collect comment keyword bookmarks across all lines
    var commentLines = {};
    for (var i = 0; i < lines.length; i++) {
      var match = activeCommentRegex.exec(lines[i]);
      if (match) {
        var endIdx = hasNPLangs ? NPLangs.findBlockEnd(fakeView, i) : i;
        var commentText = (match[2] || "").trim();
        commentLines[i] = true;
        bookmarksList.push({
          line: i,
          endLine: endIdx,
          displayLine: formatDisplayLine(i, endIdx),
          tag: match[1].toUpperCase(),
          rawDesc: commentText,
          indentLevel: 0,
          desc: commentText
        });
      }
    }

    // 2. Collect code declarations, HTML (<script>/<style>), CSS, and Markdown headings
    if (showDecls) {
      if (hasNPLangs && typeof NPLangs.scanDocument === "function") {
        var scanned = NPLangs.scanDocument(fakeView);
        for (var s = 0; s < scanned.length; s++) {
          var item = scanned[s];
          if (commentLines[item.startLine]) continue;

          var rawLabel = item.name || "";
          var indent = /^H[1-6]$/.test(item.kind) ? (parseInt(item.kind.charAt(1), 10) - 1) : 0;

          bookmarksList.push({
            line: item.startLine,
            endLine: item.endLine,
            displayLine: item.line || formatDisplayLine(item.startLine, item.endLine),
            tag: item.kind,
            rawDesc: rawLabel,
            indentLevel: indent,
            desc: rawLabel
          });
        }
      } else {
        // Fallback when NPLangs.scanDocument is unavailable
        var declRegex = hasNPLangs ? NPLangs.getDeclRegex(fakeView) : null;
        if (!declRegex && fakeView.ext) {
          declRegex = FALLBACK_DECL_BY_EXT[fakeView.ext] || null;
        }
        if (declRegex && hasNPLangs) {
          for (var j = 0; j < lines.length; j++) {
            if (commentLines[j]) continue;
            var decl = NPLangs.matchDeclaration(lines[j], declRegex);
            if (decl && typeof decl === "object" && decl.kind) {
              var declEnd = NPLangs.findBlockEnd(fakeView, j);
              var declName = decl.name || "";
              bookmarksList.push({
                line: j,
                endLine: declEnd,
                displayLine: formatDisplayLine(j, declEnd),
                tag: decl.kind,
                rawDesc: declName,
                indentLevel: 0,
                desc: declName
              });
            }
          }
        }
      }
    }

    // 3. Prepend persistent pinned lines for this URL
    var pins = customPinsByUrl[url] || [];
    var combined = pins.concat(bookmarksList);
    NPUI.sortBy(combined, "line", true);

    if (combined.length === 0) {
      var isMinified = lines.some(function(l) { return l.length > 1500; });
      panel.grid.setData([{
        line: 0,
        displayLine: "-",
        desc: isMinified ? "Minified file (cannot outline single-line bundles)." : "No symbols or comments found.",
        tag: isMinified ? "INFO" : "-"
      }]);
    } else {
      panel.grid.setData(combined);
    }
  }
  
  function tryFetchGitHubRaw(url, cb) {
    var m = /^https:\/\/github\.com\/([^\/]+)\/([^\/]+)\/blob\/(.+)$/.exec(url);
    if (!m) return false;

    var rawUrl = "https://raw.githubusercontent.com/" + m[1] + "/" + m[2] + "/" + m[3];
    fetch(rawUrl)
      .then(function(res) { return res.ok ? res.text() : null; })
      .then(function(text) {
        cb(text !== null ? text.replace(/\r\n/g, "\n").split("\n") : null);
      })
      .catch(function() { cb(null); });
    return true;
  }

  function tryFetchLocalFile(url, cb) {
    if (!/^file:\/\//i.test(url)) return false;

    fetch(url)
      .then(function(res) { return res.ok ? res.text() : null; })
      .then(function(text) {
        cb(text !== null ? text.replace(/\r\n/g, "\n").split("\n") : null);
      })
      .catch(function() { cb(null); });
    return true;
  }

  function scanViaContentScript(tabId) {
    chrome.tabs.sendMessage(tabId, { action: "GET_LINES" }, function(resp) {
      if (chrome.runtime.lastError || !resp) {
        panel.grid.setData([{ line: 0, displayLine: "-", desc: "Reload page to scan code.", tag: "INFO" }]);
        return;
      }
      var pageUrl = (resp.url || currentUrl || "").split("#")[0];
      currentUrl = pageUrl;
      parseLines(pageUrl, resp.lines || []);
    });
  }

  function scanActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs || !tabs[0]) return;
      var tab = tabs[0];
      currentUrl = (tab.url || "").split("#")[0];

      var handled = tryFetchGitHubRaw(currentUrl, function(lines) {
        if (lines) {
          parseLines(currentUrl, lines);
        } else {
          scanViaContentScript(tab.id);
        }
      });

      if (!handled) {
        handled = tryFetchLocalFile(currentUrl, function(lines) {
          if (lines) {
            parseLines(currentUrl, lines);
          } else {
            scanViaContentScript(tab.id);
          }
        });
      }

      if (!handled) {
        scanViaContentScript(tab.id);
      }
    });
  }

  function sendJump(lineIdx) {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs || !tabs[0]) return;
      var tabId = tabs[0].id;

      chrome.tabs.sendMessage(tabId, {
        action: "JUMP_LINE",
        line: lineIdx,
        totalLines: lastTotalLines
      }, function() {
        // Fallback if content script isn't injected (e.g. local file:// tab)
        if (chrome.runtime.lastError && chrome.tabs.executeScript) {
          var ratio = lastTotalLines > 1 ? (lineIdx / (lastTotalLines - 1)) : 0;
          chrome.tabs.executeScript(tabId, {
            code: "window.scrollTo({ top: Math.max(0, (document.documentElement.scrollHeight - window.innerHeight) * " + ratio + "), behavior: 'smooth' });"
          });
        }
      });
    });
  }

  /* SECTION: --- Foldable content --- */

  var collapsedLines = {};

  function sendToggleFold(item) {
    if (!item || !(item.endLine > item.line)) return;
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs || !tabs[0]) return;
      chrome.tabs.sendMessage(tabs[0].id, {
        action: "TOGGLE_FOLD",
        startLine: item.line,
        endLine: item.endLine
      }, function(resp) {
        if (!chrome.runtime.lastError && resp && resp.ok) {
          if (resp.collapsed) {
            collapsedLines[item.line] = true;
            sendJump(item.line);
          } else {
            delete collapsedLines[item.line];
          }
          panel.grid._renderTable();
        }
      });
    });
  }

  function sendSetAllFolds(collapse) {
    var ranges = [];
    for (var i = 0; i < bookmarksList.length; i++) {
      var b = bookmarksList[i];
      if (b && b.endLine > b.line) {
        ranges.push({ startLine: b.line, endLine: b.endLine });
      }
    }
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs || !tabs[0]) return;
      chrome.tabs.sendMessage(tabs[0].id, {
        action: "SET_ALL_FOLDS",
        ranges: ranges,
        collapse: !!collapse
      }, function(resp) {
        if (!chrome.runtime.lastError && resp && resp.ok) {
          if (collapse) {
            for (var j = 0; j < resp.lines.length; j++) {
              collapsedLines[resp.lines[j]] = true;
            }
          } else {
            collapsedLines = {};
          }
          panel.grid._renderTable();
        }
      });
    });
  }

  /* :SECTION --- Foldable content --- */

  chrome.tabs.onActivated.addListener(scanActiveTab);
  chrome.tabs.onUpdated.addListener(function(tabId, changeInfo) {
    if (changeInfo.url || changeInfo.status === "complete") {
      setTimeout(scanActiveTab, 300);
    }
  });
  chrome.runtime.onMessage.addListener(function(msg) {
    if (msg && msg.action === "FOLD_CHANGED") {
      if (msg.collapsed) collapsedLines[msg.line] = true;
      else delete collapsedLines[msg.line];
      panel.grid._renderTable();
    }
  });

  loadSettings(scanActiveTab);

})();
