/*  Visit my other projects on github  */
/* https://github.com/josipdrazin/html-slideshow-builder */
/* https://github.com/josipdrazin/npp-edge-dock */
/* https://github.com/josipdrazin/jn-npp-ui */
/* https://github.com/josipdrazin/npui-json-inspector */
/* https://github.com/josipdrazin/npui-outliner-ext */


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
		js: 58, mjs: 58, cjs: 58, jsx: 58,
		pl: 21, pm: 21,
		py: 22, pyw: 22,
		lua: 23,
		sh: 26, bash: 26, zsh: 26,
		lisp: 30, el: 30,
		scm: 31,
		asm: 32, s: 32,
		properties: 34,
		rb: 36,
		au3: 40,
		hs: 45,
		cmake: 48,
		yaml: 49, yml: 49
	};

	// Declaration regexes keyed by Notepad++ LangType ID (0-59)
	var DECL_BY_ID = {
		1:  /^\s*(?:abstract\s+|final\s+|public\s+|private\s+|protected\s+|static\s+)*(function|class|interface|trait|namespace)\s+([A-Za-z_]\w*)/, // PHP
		2:  /^\s*(?:typedef\s+)?(struct|enum|union)\s+([A-Za-z_]\w*)/, // C
		3:  /^\s*(?:template\s*<[^>]+>\s*)?(class|struct|namespace|enum(?:\s+class)?)\s+([A-Za-z_]\w*)/, // CPP
		4:  /^\s*(?:public|private|protected|internal|static|abstract|sealed|partial|\s)*(class|struct|interface|enum|namespace|record)\s+([A-Za-z_]\w*)/, // CS
		6:  /^\s*(?:public|private|protected|static|abstract|final|\s)*(class|interface|enum|@interface)\s+([A-Za-z_]\w*)/, // JAVA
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
		58: /^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:(function\*?|class)\s+([A-Za-z_$][\w$]*)|(?:(?:var|let|const)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(?:async\s+)?(function)\b|(?:var|let|const)\s+([A-Z][\w$]*)\s*=\s*\{)/ // JS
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

	var exported = {
		ID: LANG_ID,

		getName: function(langId) {
			var id = (langId !== undefined) ? langId : (typeof Editor !== "undefined" && Editor.currentView ? Editor.currentView.lang : 0);
			return (typeof Editor !== "undefined" && Editor.langs && Editor.langs[id]) ? Editor.langs[id] : "UNKNOWN";
		},

		getDeclRegex: function(view) {
			view = view || (typeof Editor !== "undefined" ? Editor.currentView : null);
			if (!view) return null;
			var id = resolveLangId(view);
			if (DECL_BY_ID[id]) return DECL_BY_ID[id];
			var file = (view.files && view.files[view.file]) ? view.files[view.file] : "";
			return DECL_BY_EXT[getExt(file)] || null;
		},

		matchDeclaration: function(lineText, regex) {
			if (!regex || !lineText) return null;
			var m = regex.exec(lineText);
			if (!m) return null;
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

				// Step A: Find where the multi-line signature/header finishes (parenDepth === 0)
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

				// Step B: Scan indented body lines after headerEndLine
				var lastNonEmpty = headerEndLine;
				for (var i = headerEndLine + 1; i < count; i++) {
					var raw = view.lines.get(i).text;
					if (/^\s*(?:#.*)?$/.test(raw)) continue; // skip blank or comment-only lines
					var curIndent = (/^\s*/.exec(raw) || [""])[0].replace(/\t/g, "    ").length;
					if (curIndent <= baseIndent) break;
					lastNonEmpty = i;
				}
				return lastNonEmpty;
			}

			// 2. Brace-based languages ({ ... })
			var depth = 0;
			var opened = false;
			for (var j = startLine; j < count; j++) {
				var line = view.lines.get(j).text;
				var stripped = line
					.replace(/\/\/.*$/, "")
					.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");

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
		}
	};

	if (typeof window !== "undefined") window.NPLangs = exported;
	NPLangs = exported;
})();
