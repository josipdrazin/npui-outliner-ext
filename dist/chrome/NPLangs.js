var NPLangs;
(function() {
	var LANG_ID = {};
	if (typeof Editor !== "undefined" && Editor.langs) {
		for (var i = 0; i < Editor.langs.length; i++) {
			var key = String(Editor.langs[i]).toUpperCase().replace(/[^A-Z0-9]+/g, "_");
			LANG_ID[key] = i;
		}
	}

	// Map file extensions to Notepad++ LangType IDs (enables full support in browsers)
	var EXT_TO_ID = {
		php: 1, phtml: 1,
		c: 2, h: 2,
		cpp: 3, cc: 3, cxx: 3, hpp: 3, hh: 3,
		cs: 4,
		java: 6,
		html: 8, htm: 8,
		xml: 9, svg: 9,
		bat: 12, cmd: 12,
		ini: 13, cfg: 13, conf: 13,
		asp: 16,
		sql: 17,
		vb: 18, vbs: 18,
		css: 20,
		js: 58, javascript: 58, mjs: 58, cjs: 58, jsx: 58, ts: 58, typescript: 58, tsx: 58,
		pl: 21, pm: 21,
		py: 22, python: 22, pyw: 22,
		lua: 23,
		sh: 26, bash: 26, zsh: 26,
		lisp: 30, el: 30,
		scm: 31,
		asm: 32, s: 32,
		properties: 34,
		rb: 36, ruby: 36,
		au3: 40,
		hs: 45,
		cmake: 48,
		yaml: 49, yml: 49,
		md: 59, markdown: 59
	};

	// Declaration regexes keyed by Notepad++ LangType ID (0-59)
	var DECL_BY_ID = {
		1:  /^\s*(?:abstract\s+|final\s+|public\s+|private\s+|protected\s+|static\s+)*(function|class|interface|trait|namespace)\s+([A-Za-z_]\w*)/, // PHP
		2:  /^\s*(?:typedef\s+)?(struct|enum|union)\s+([A-Za-z_]\w*)/, // C
		3:  /^\s*(?:template\s*<[^>]+>\s*)?(class|struct|namespace|enum(?:\s+class)?)\s+([A-Za-z_]\w*)/, // CPP
		4:  /^\s*(?:public|private|protected|internal|static|abstract|sealed|partial|\s)*(class|struct|interface|enum|namespace|record)\s+([A-Za-z_]\w*)/, // CS
		6:  /^\s*(?:public|private|protected|static|abstract|final|\s)*(class|interface|enum|@interface)\s+([A-Za-z_]\w*)/, // JAVA
		8:  /^\s*<(section|article|header|footer|nav|main|aside|form|table|div|script(?![^>]*\bsrc\s*=)|style|h[1-6])\b(?:[^>]*?\b(?:id|name|class)\s*=\s*["']([^"']+)["'])?/i, // HTML
		20: /^\s*(?:@(keyframes|media|supports)\s+([^{]+?)|([.#*:[A-Za-z_-][^{;]*?))\s*(?:\{|,)\s*$/, // CSS
		59: /^\s*(#{1,6})\s+(.+?)\s*#*\s*$/, // MARKDOWN
		16: /^\s*(?:Public|Private)?\s*(Sub|Function|Class|Property\s+(?:Get|Let|Set))\s+([A-Za-z_]\w*)/i, // ASP
		17: /^\s*CREATE\s+(?:OR\s+REPLACE\s+)?(TABLE|VIEW|PROCEDURE|FUNCTION|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z0-9_.\[\]"`]+)/i, // SQL
		18: /^\s*(?:Public|Private|Friend|Protected)?\s*(Sub|Function|Class|Module|Namespace|Interface|Structure)\s+([A-Za-z_]\w*)/i, // VB
		19: /^\s*(?:(function|class)\s+([A-Za-z_$][\w$]*)|(?:var\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(function)\b|(?:var\s+)?([A-Z][\w$]*)\s*=\s*\{)/, // legacy JS
		21: /^\s*(sub|package)\s+([A-Za-z_][\w:]*)/, // PERL
		22: /^\s*(?:async\s+)?(def|class)\s+([A-Za-z_]\w*)/, // PYTHON
		23: /^\s*(?:local\s+)?(function)\s+([A-Za-z_][\w.:]*)/, // LUA
		26: /^\s*(?:(function)\s+)?([A-Za-z_]\w*)\s*\(\s*\)\s*\{/, // BASH
		36: /^\s*(def|class|module)\s+([A-Za-z_][\w:!?=]*)/, // RUBY
		40: /^\s*(Func)\s+([A-Za-z_]\w*)/i, // AU3
		58: /^\s*(?:export\s+(?:default\s+)?)?(?:abstract\s+)?(?:async\s+)?(?:(function\*?|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)|(?:(?:var|let|const)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(?:async\s+)?(function)\b|(?:var|let|const)\s+([A-Z][\w$]*)\s*=\s*\{)/ // JS / TS
	};

	// Fallback declaration regexes for newer languages (> 59) by file extension
	var DECL_BY_EXT = {
		ts:   /^\s*(?:export\s+)?(?:abstract\s+)?(function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/,
		tsx:  /^\s*(?:export\s+)?(?:abstract\s+)?(function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/,
		ps1:  /^\s*(function|filter|class|enum)\s+([A-Za-z_-][\w-]*)/i,
		psm1: /^\s*(function|filter|class|enum)\s+([A-Za-z_-][\w-]*)/i,
		go:   /^\s*(func|type)\s+(?:\([^)]+\)\s*)?([A-Za-z_]\w*)/,
		rs:   /^\s*(?:pub(?:\([^)]+\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|impl|mod)\s+([A-Za-z_]\w*)/
	};

	// Comment styles by LangType ID
	var COMMENT_BY_ID = {
		8:  { prefix: "<!-- ", suffix: " -->" }, // HTML
		9:  { prefix: "<!-- ", suffix: " -->" }, // XML
		12: { prefix: "REM ",  suffix: "" },     // BATCH
		13: { prefix: "; ",    suffix: "" },     // INI
		17: { prefix: "-- ",   suffix: "" },     // SQL
		21: { prefix: "# ",    suffix: "" },     // PERL
		22: { prefix: "# ",    suffix: "" },     // PYTHON
		23: { prefix: "-- ",   suffix: "" },     // LUA
		26: { prefix: "# ",    suffix: "" },     // BASH
		30: { prefix: "; ",    suffix: "" },     // LISP
		31: { prefix: "; ",    suffix: "" },     // SCHEME
		32: { prefix: "; ",    suffix: "" },     // ASM
		34: { prefix: "# ",    suffix: "" },     // PROPS
		36: { prefix: "# ",    suffix: "" },     // RUBY
		40: { prefix: "; ",    suffix: "" },     // AU3
		45: { prefix: "-- ",   suffix: "" },     // HASKELL
		48: { prefix: "# ",    suffix: "" },     // CMAKE
		49: { prefix: "# ",    suffix: "" }      // YAML
	};

	function getExt(filePath) {
		if (!filePath || filePath.indexOf(".") === -1) return "";
		return filePath.split("?")[0].split("#")[0].split(".").pop().toLowerCase();
	}

	function resolveLangId(view) {
		if (view && typeof view.lang === "number" && view.lang > 0) return view.lang;
		var file = (view && view.files && view.files[view.file]) ? view.files[view.file] : "";
		var ext = getExt(file);
		return EXT_TO_ID[ext] || 0;
	}

	function resolveFenceRegex(langTag) {
		if (!langTag) return null;
		var clean = langTag.toLowerCase().replace(/[^a-z0-9+#_-]/g, "");
		if (DECL_BY_EXT[clean]) return DECL_BY_EXT[clean];
		var fenceId = EXT_TO_ID[clean] || 0;
		return fenceId ? (DECL_BY_ID[fenceId] || null) : null;
	}
	
	function stripStringsAndRegex(line) {
		// Remove quoted strings and regex literals (including [...] character classes with escaped chars)
		return line
			.replace(/`(?:\\.|[^\\`])*`|"(?:\\.|[^\\"])*"|'(?:\\.|[^\\'])*'/g, " ")
			.replace(/\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^\/\\\r\n])+\/[gimsuy]*/g, " ");
	}


	var exported = {
		ID: LANG_ID,

		getName: function(langId) {
			var id = (langId !== undefined) ? langId : (typeof Editor !== "undefined" && Editor.currentView ? Editor.currentView.lang : 0);
			return (typeof Editor !== "undefined" && Editor.langs && Editor.langs[id]) ? Editor.langs[id] : "UNKNOWN";
		},

		getDeclRegex: function(view) {
			view = view || (typeof Editor !== "undefined" ? Editor.currentView : null);
			if (!view) return null;
			var file = (view.files && view.files[view.file]) ? view.files[view.file] : "";
			var ext = getExt(file);
			if (DECL_BY_EXT[ext]) return DECL_BY_EXT[ext];
			var id = resolveLangId(view);
			return DECL_BY_ID[id] || null;
		},

		matchDeclaration: function(lineText, regex) {
			if (!regex || !lineText) return null;
			var m = regex.exec(lineText);
			if (!m) return null;

			// Markdown headings (# -> H1..H6)
			if (m[1] && m[1].charAt(0) === "#") {
				var title = (m[2] || "").replace(/`/g, "").trim();
				return title ? { kind: "H" + m[1].length, name: title } : null;
			}

			// CSS selectors / at-rules
			if (regex === DECL_BY_ID[20]) {
				var cssKind = (m[1] || "CSS").toUpperCase();
				var cssName = (m[2] || m[3] || "").trim();
				return cssName ? { kind: cssKind, name: cssName } : null;
			}

			// HTML tags (allow tags like <script>, <style>, <main> without id/name/class)
			if (regex === DECL_BY_ID[8]) {
				var tagKind = m[1].toUpperCase();
				var tagName = m[2] || ("<" + m[1].toLowerCase() + ">");
				return { kind: tagKind, name: tagName };
			}

			var kind = m[1] || m[4] || (m[5] ? "OBJECT" : "DEF");
			var name = m[2] || m[3] || m[5] || "";
			if (!name) return null;
			return {
				kind: kind.toUpperCase(),
				name: name
			};
		},

		getCommentStyle: function(view) {
			view = view || (typeof Editor !== "undefined" ? Editor.currentView : null);
			if (!view) return { prefix: "// ", suffix: "" };
			var id = resolveLangId(view);
			if (COMMENT_BY_ID[id]) return COMMENT_BY_ID[id];

			var file = (view.files && view.files[view.file]) ? view.files[view.file] : "";
			var ext = getExt(file);
			if (ext === "ps1" || ext === "r" || ext === "toml") return { prefix: "# ", suffix: "" };
			if (ext === "ahk") return { prefix: "; ", suffix: "" };
			return { prefix: "// ", suffix: "" };
		},

		// Returns the 0-based closing line index of a function/class/section starting at startLine
		findBlockEnd: function(view, startLine) {
			view = view || (typeof Editor !== "undefined" ? Editor.currentView : null);
			if (!view || startLine < 0 || startLine >= view.lines.count) return startLine;

			var count = view.lines.count;
			var firstText = view.lines.get(startLine).text;
			var id = resolveLangId(view);
			var file = (view.files && view.files[view.file]) ? view.files[view.file] : "";
			var ext = getExt(file);
			var isIndentLang = (id === 22 || id === 49 || ext === "py" || ext === "pyw" || ext === "yaml" || ext === "yml");

			// 1. Indentation-based languages (handles multi-line Python signatures!)
			if (isIndentLang) {
				var baseIndent = (/^\s*/.exec(firstText) || [""])[0].replace(/\t/g, "    ").length;
				var parenDepth = 0;
				var headerEndLine = startLine;

				for (var h = startLine; h < count; h++) {
					var hLine = view.lines.get(h).text
						.replace(/#.*$/, "")
						.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, "")
						.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");

					for (var k = 0; k < hLine.length; k++) {
						var chH = hLine.charAt(k);
						if (chH === "(" || chH === "[" || chH === "{") parenDepth++;
						else if (chH === ")" || chH === "]" || chH === "}") parenDepth--;
					}
					headerEndLine = h;
					if (parenDepth <= 0) break;
				}

				var lastNonEmpty = headerEndLine;
				for (var i = headerEndLine + 1; i < count; i++) {
					var raw = view.lines.get(i).text;
					if (/^\s*(?:#.*)?$/.test(raw)) continue;
					var curIndent = (/^\s*/.exec(raw) || [""])[0].replace(/\t/g, "    ").length;
					if (curIndent <= baseIndent) break;
					lastNonEmpty = i;
				}
				return lastNonEmpty;
			}

			// 1b. Markdown headings (# -> section) OR code inside a fenced ```lang block
			if (id === 59 || ext === "md" || ext === "markdown") {
				var hMatch = /^\s*(#{1,6})\s+\S/.exec(firstText);
				if (!hMatch) {
					// Check if startLine is inside a ```lang code fence
					var fenceStart = -1, fenceLang = "", fenceEnd = count - 1;
					for (var up = startLine - 1; up >= 0; up--) {
						var uTrim = view.lines.get(up).text.replace(/^\s+/, "");
						if (uTrim.indexOf("```") === 0 || uTrim.indexOf("~~~") === 0) {
							fenceStart = up;
							fenceLang = uTrim.slice(3).trim().split(/\s+/)[0].toLowerCase();
							break;
						}
					}
					if (fenceStart !== -1 && fenceLang) {
						var fMarker = view.lines.get(fenceStart).text.replace(/^\s+/, "").slice(0, 3);
						for (var dn = startLine + 1; dn < count; dn++) {
							if (view.lines.get(dn).text.replace(/^\s+/, "").indexOf(fMarker) === 0) {
								fenceEnd = dn - 1;
								break;
							}
						}
						var subView = {
							file: 0,
							files: ["snippet." + fenceLang],
							lines: {
								count: (fenceEnd - fenceStart),
								get: function(idx) { return view.lines.get(fenceStart + 1 + idx); }
							}
						};
						return fenceStart + 1 + exported.findBlockEnd(subView, startLine - fenceStart - 1);
					}
					return startLine;
				}
				var baseLevel = hMatch[1].length;
				var inFence = false;
				var fenceChar = "";
				var lastContentLine = startLine;
				for (var mIdx = startLine + 1; mIdx < count; mIdx++) {
					var mRaw = view.lines.get(mIdx).text;
					var mTrim = mRaw.replace(/^\s+/, "");
					if (mTrim.indexOf("```") === 0 || mTrim.indexOf("~~~") === 0) {
						var fCh = mTrim.slice(0, 3);
						if (!inFence) { inFence = true; fenceChar = fCh; }
						else if (fCh === fenceChar) { inFence = false; }
						lastContentLine = mIdx;
						continue;
					}
					if (!inFence) {
						var nextH = /^\s*(#{1,6})\s+\S/.exec(mRaw);
						if (nextH && nextH[1].length <= baseLevel) {
							break;
						}
					}
					if (mTrim.length > 0) lastContentLine = mIdx;
				}
				return lastContentLine;
			}
			// 1c. Tag-based markup languages (HTML / XML)
			if (id === 8 || id === 9 || ext === "html" || ext === "htm" || ext === "xml" || ext === "svg") {
				var openTagMatch = /^\s*<([A-Za-z][\w:-]*)\b([^>]*)>/.exec(firstText);
				if (openTagMatch) {
					var tagName = openTagMatch[1].toLowerCase();
					var selfCloseRe = new RegExp("/\\s*>$");
					var isSelfClosing = selfCloseRe.test(openTagMatch[0]) ||
						/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(tagName);
					if (isSelfClosing) return startLine;

					var tagDepth = 0;
					var openRe = new RegExp("<" + tagName + "\\b[^>]*>", "gi");
					var closeRe = new RegExp("</" + tagName + "\\s*>", "gi");
					var htmlCommentRe = new RegExp("<!--[\\s\\S]*?-->", "g");

					for (var t = startLine; t < count; t++) {
						var tLine = view.lines.get(t).text.replace(htmlCommentRe, "");
						var opens = tLine.match(openRe);
						var closes = tLine.match(closeRe);

						if (opens) {
							for (var o = 0; o < opens.length; o++) {
								if (!selfCloseRe.test(opens[o])) tagDepth++;
							}
						}
						if (closes) {
							tagDepth -= closes.length;
						}
						if (tagDepth <= 0) return t;
					}
					return startLine;
				}
				// Fall through to brace-based matching for inline <script> / <style> blocks
			}

			// 2. Brace-based languages ({ ... })
			var depth = 0;
			var opened = false;
			var lineCommentRe = new RegExp("//.*$");
			var blockCommentRe = new RegExp("/\\*[\\s\\S]*?\\*/", "g");

			for (var j = startLine; j < count; j++) {
				var line = view.lines.get(j).text;
				var stripped = line
					.replace(blockCommentRe, "")
					.replace(/`(?:\\.|[^\\`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, " ")
					.replace(/\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^\/\\\r\n])+\/[gimsuy]*/g, " ")
					.replace(lineCommentRe, "");

				for (var c = 0; c < stripped.length; c++) {
					var ch = stripped.charAt(c);
					if (ch === "{") {
						depth++;
						opened = true;
					} else if (ch === "}") {
						depth--;
					}
				}
				if (opened && depth <= 0) {
					return j;
				}
			}
			return startLine;

		},
		// Scans an entire document, handling embedded HTML / and Markdown ```lang code blocks
		scanDocument: function(view) {
			view = view || (typeof Editor !== "undefined" ? Editor.currentView : null);
			if (!view) return [];

			var count = view.lines.count;
			var id = resolveLangId(view);
			var file = (view.files && view.files[view.file]) ? view.files[view.file] : "";
			var ext = getExt(file);
			var isHtml = (id === 8 || ext === "html" || ext === "htm");
			var isMd = (id === 59 || ext === "md" || ext === "markdown");

			var baseRegex = exported.getDeclRegex(view);
			var jsRegex = DECL_BY_ID[58];
			var cssRegex = DECL_BY_ID[20];

			var scriptOpenRe = new RegExp("<script\\b(?![^>]*\\bsrc\\s*=)[^>]*>", "i");
			var scriptCloseRe = new RegExp("</script\\s*>", "i");
			var styleOpenRe = new RegExp("<style\\b[^>]*>", "i");
			var styleCloseRe = new RegExp("</style\\s*>", "i");
			var cssCommentRe = new RegExp("/\\*[\\s\(\S\)]*?\\*/", "g");

			var inScript = false, inStyle = false;
			var inFence = false, fenceChar = "", fenceRegex = null;
			var skipUntil = -1;
			var results = [];

			function trackBlock(line, openRe, closeRe, state) {
				var om = openRe.exec(line);
				var cm = closeRe.exec(line);
				if (om && cm && om.index <= cm.index) {
					return { matched: true, nextState: false, slice: line.slice(om.index + om[0].length, cm.index) };
				}
				if (om) {
					return { matched: true, nextState: true, slice: line.slice(om.index + om[0].length) };
				}
				if (cm) {
					return { matched: true, nextState: false, slice: line.slice(0, cm.index) };
				}
				if (state) {
					return { matched: true, nextState: true, slice: line };
				}
				return { matched: false, nextState: false, slice: line };
			}

			for (var i = 0; i < count; i++) {
				var raw = view.lines.get(i).text;
				var scanText = raw;
				var activeRegex = baseRegex;

				if (isHtml) {
					var sc = trackBlock(raw, scriptOpenRe, scriptCloseRe, inScript);
					inScript = sc.nextState;
					if (sc.matched) {
						scanText = sc.slice;
						activeRegex = jsRegex;
					} else {
						var st = trackBlock(raw, styleOpenRe, styleCloseRe, inStyle);
						inStyle = st.nextState;
						if (st.matched) {
							scanText = st.slice;
							activeRegex = cssRegex;
						}
					}
				} else if (isMd) {
					var trim = raw.replace(/^\s+/, "");
					if (trim.indexOf("```") === 0 || trim.indexOf("~~~") === 0) {
						var fCh = trim.slice(0, 3);
						if (!inFence) {
							inFence = true;
							fenceChar = fCh;
							var langTag = trim.slice(3).trim().split(/\s+/)[0];
							fenceRegex = resolveFenceRegex(langTag);
						} else if (fCh === fenceChar) {
							inFence = false;
							fenceRegex = null;
						}
						continue;
					}
					if (inFence) {
						if (!fenceRegex) continue;
						activeRegex = fenceRegex;
					}
				}

				if (i <= skipUntil || !activeRegex) continue;

				var m = exported.matchDeclaration(scanText, activeRegex);
				if (!m) continue;

				// Join multi-line comma-separated CSS selectors
				if (activeRegex === cssRegex && m.kind === "CSS") {
					var parts = [];
					for (var c = i; c < count; c++) {
						var pLine = view.lines.get(c).text.replace(cssCommentRe, "").trim();
						if (pLine.indexOf("{") !== -1) {
							parts.push(pLine.split("{")[0].trim());
							skipUntil = c;
							break;
						}
						parts.push(pLine.replace(/,+$/, "").trim());
						if (pLine.slice(-1) !== ",") break;
					}
					m.name = parts.filter(Boolean).join(", ");
				}

				var endLine = exported.findBlockEnd(view, i);
				results.push({
					kind: m.kind,
					name: m.name,
					startLine: i,
					endLine: endLine,
					line: (i + 1) + (endLine > i ? "-" + (endLine + 1) : "")
				});
			}

			return results;
		}
	};
	if (typeof window !== "undefined") window.NPLangs = exported;
	if (typeof globalThis !== "undefined") globalThis.NPLangs = exported;
	NPLangs = exported;
})();