
/*  Visit my other projects on github  */
/* https://github.com/josipdrazin/html-slideshow-builder */
/* https://github.com/josipdrazin/npp-edge-dock */
/* https://github.com/josipdrazin/jn-npp-ui */
/* https://github.com/josipdrazin/npui-json-inspector */
/* https://github.com/josipdrazin/npui-outliner-ext */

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
          if (sel && sel.length > 0) sendJump(sel[0].line);
        }
      }
    }
  );


  panel.grid._filterBox = panel.searchBox;

  // Menus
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
  prefsMenu.addItem("Clear Pins for This URL", function() {
    delete customPinsByUrl[currentUrl];
    savePins();
    scanActiveTab();
  });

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
  prefsMenu.addItem("Support / Donate (Revolut)", function() {
    chrome.tabs.create({ url: "https://revolut.me/josipdrazin" });
  });



  // Right-click context menu on GridView to Pin/Unpin lines
  var ctxMenu = new NPUI.PopupMenu(panel);
  var ctxRow = null;

  ctxMenu.addItem("Pin Line to Top", function() {
    if (!ctxRow) return;
    if (!customPinsByUrl[currentUrl]) customPinsByUrl[currentUrl] = [];
    var exists = customPinsByUrl[currentUrl].some(function(p) { return p.line === ctxRow.line; });
    if (!exists) {
      customPinsByUrl[currentUrl].push({
        line: ctxRow.line,
        displayLine: String(ctxRow.line + 1),
        tag: "PIN",
        desc: ctxRow.desc,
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

  // --- Chrome Storage & Tab Messaging ---
  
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

  function getFakeViewForLangs(url, lines) {
    var cleanPath = (url || "").split("?")[0].split("#")[0];
    var ext = (cleanPath.indexOf(".") !== -1) ? cleanPath.split(".").pop().toLowerCase() : "";
    return {
      ext: ext,
      file: 0,
      files: ["file." + ext],
      lines: {
        count: lines.length,
        get: function(i) { return { text: lines[i] || "" }; }
      }
    };
  }


  function parseLines(url, lines) {
    lastTotalLines = lines.length;
    bookmarksList = [];
    var fakeView = getFakeViewForLangs(url, lines);
    var declRegex = null;
    if (showDecls) {
      if (typeof NPLangs !== "undefined") {
        declRegex = NPLangs.getDeclRegex(fakeView);
      }
      if (!declRegex && fakeView.ext) {
        declRegex = FALLBACK_DECL_BY_EXT[fakeView.ext] || null;
      }
    }

    var activeCommentRegex = buildCommentRegex();
    for (var i = 0; i < lines.length; i++) {
      var lineText = lines[i];
      var match = activeCommentRegex.exec(lineText);
      if (match) {
        bookmarksList.push({
          line: i,
          displayLine: String(i + 1),
          tag: match[1].toUpperCase(),
          desc: (match[2] || "").trim()
        });
      } else if (declRegex && typeof NPLangs !== "undefined") {
        var decl = NPLangs.matchDeclaration(lineText, declRegex);
        if (decl && typeof decl === "object" && decl.kind) {
          bookmarksList.push({
            line: i,
            displayLine: String(i + 1),
            tag: decl.kind,
            desc: decl.name || ""
          });
        }
      }
    }

    // Prepend persistent pinned lines for this URL
    var pins = customPinsByUrl[url] || [];
    var combined = pins.concat(bookmarksList);
    NPUI.sortBy(combined, "line", true);
    if (combined.length === 0) {
      panel.grid.setData([{ line: 0, displayLine: "-", desc: "No symbols or comments found.", tag: "-" }]);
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
        scanViaContentScript(tab.id);
      }
    });
  }

  function sendJump(lineIdx) {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (tabs && tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "JUMP_LINE",
          line: lineIdx,
          totalLines: lastTotalLines
        });
      }
    });
  }

  chrome.tabs.onActivated.addListener(scanActiveTab);
  chrome.tabs.onUpdated.addListener(function(tabId, changeInfo) {
    if (changeInfo.url || changeInfo.status === "complete") {
      setTimeout(scanActiveTab, 300);
    }
  });

  loadSettings(scanActiveTab);

})();
