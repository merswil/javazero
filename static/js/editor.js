/* CodeBox: a small dependency-free Java code editor (textarea + highlighted overlay). */
(function () {
  "use strict";

  const KEYWORDS = new Set(("abstract assert boolean break byte case catch char class const continue default do double else enum " +
    "extends final finally float for goto if implements import instanceof int interface long native new package private " +
    "protected public return short static strictfp super switch synchronized this throw throws transient try void volatile " +
    "while var record sealed permits non-sealed yield true false null when").split(" "));

  const TOKEN = new RegExp([
    '(\\/\\/[^\\n]*)',                          // 1 line comment
    '(\\/\\*[\\s\\S]*?(?:\\*\\/|$))',           // 2 block comment
    '("""[\\s\\S]*?(?:"""|$))',                 // 3 text block
    '("(?:[^"\\\\\\n]|\\\\.)*"?)',              // 4 string
    "('(?:[^'\\\\\\n]|\\\\.)*'?)",              // 5 char
    '(@[A-Za-z_][\\w.]*)',                      // 6 annotation
    '(\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?[lLfFdD]?\\b|\\b0[xX][0-9a-fA-F_]+[lL]?\\b)', // 7 number
    '([A-Za-z_$][\\w$]*)'                       // 8 identifier
  ].join("|"), "g");

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function highlightJava(src) {
    let out = "", last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(src))) {
      out += esc(src.slice(last, m.index));
      const t = m[0];
      let cls = null;
      if (m[1] || m[2]) cls = "tok-com";
      else if (m[3] || m[4] || m[5]) cls = "tok-str";
      else if (m[6]) cls = "tok-ann";
      else if (m[7]) cls = "tok-num";
      else if (m[8]) {
        if (KEYWORDS.has(t)) cls = "tok-kw";
        else if (/^[A-Z]/.test(t)) cls = "tok-type";
        else if (src[TOKEN.lastIndex] === "(") cls = "tok-fn";
      }
      out += cls ? '<span class="' + cls + '">' + esc(t) + "</span>" : esc(t);
      last = TOKEN.lastIndex;
      if (t.length === 0) TOKEN.lastIndex++;
    }
    return out + esc(src.slice(last));
  }

  const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"' };
  const CLOSERS = new Set([")", "]", "}", '"']);

  class CodeBox {
    constructor(host, opts) {
      this.opts = opts || {};
      host.innerHTML = "";
      this.gutter = document.createElement("div");
      this.gutter.className = "ed-gutter";
      const area = document.createElement("div");
      area.className = "ed-area";
      this.pre = document.createElement("pre");
      this.pre.setAttribute("aria-hidden", "true");
      this.ta = document.createElement("textarea");
      this.ta.className = "code-input";
      this.ta.spellcheck = false;
      this.ta.setAttribute("autocapitalize", "off");
      this.ta.setAttribute("autocomplete", "off");
      this.ta.setAttribute("autocorrect", "off");
      this.ta.setAttribute("aria-label", "Java code editor");
      area.append(this.pre, this.ta);
      host.append(this.gutter, area);
      this.lineCount = 0;
      this.ta.addEventListener("input", () => this.render(true));
      this.ta.addEventListener("scroll", () => this.syncScroll());
      this.ta.addEventListener("keydown", e => this.onKey(e));
      ["keyup", "click", "select"].forEach(ev => this.ta.addEventListener(ev, () => this.markCurrentLine()));
      this.setValue(this.opts.value || "");
    }

    getValue() { return this.ta.value; }
    setValue(v) { this.ta.value = v; this.render(false); this.ta.scrollTop = 0; }
    focus() { this.ta.focus(); }

    render(changed) {
      const v = this.ta.value;
      this.pre.innerHTML = highlightJava(v) + "\n";
      const n = v.split("\n").length;
      if (n !== this.lineCount) {
        let g = "";
        for (let i = 1; i <= n; i++) g += "<div>" + i + "</div>";
        this.gutter.innerHTML = g + "<div>&nbsp;</div>";
        this.lineCount = n;
      }
      this.syncScroll();
      this.markCurrentLine();
      if (changed && this.opts.onChange) this.opts.onChange(v);
    }

    syncScroll() {
      this.pre.scrollTop = this.ta.scrollTop;
      this.pre.scrollLeft = this.ta.scrollLeft;
      this.gutter.scrollTop = this.ta.scrollTop;
    }

    markCurrentLine() {
      const line = this.ta.value.slice(0, this.ta.selectionStart).split("\n").length;
      if (line === this.curLine) return;
      const kids = this.gutter.children;
      if (this.curLine && kids[this.curLine - 1]) kids[this.curLine - 1].classList.remove("cur");
      if (kids[line - 1]) kids[line - 1].classList.add("cur");
      this.curLine = line;
    }

    insert(text, selectFrom, selectTo) {
      // execCommand keeps the browser's native undo/redo history
      const ok = document.execCommand && document.execCommand("insertText", false, text);
      if (!ok) {
        this.ta.setRangeText(text, this.ta.selectionStart, this.ta.selectionEnd, "end");
        this.render(true);
      }
      if (selectFrom !== undefined) this.ta.setSelectionRange(selectFrom, selectTo === undefined ? selectFrom : selectTo);
    }

    lineStart(pos) { return this.ta.value.lastIndexOf("\n", pos - 1) + 1; }

    onKey(e) {
      const ta = this.ta, v = ta.value, s = ta.selectionStart, end = ta.selectionEnd;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey && this.opts.onCheck) this.opts.onCheck(); else if (this.opts.onRun) this.opts.onRun();
        return;
      }
      if (mod && e.key === "/") { e.preventDefault(); this.toggleComment(); return; }
      if (e.key === "Tab") {
        e.preventDefault();
        if (s !== end && v.slice(s, end).includes("\n") || e.shiftKey) this.indentLines(e.shiftKey ? -1 : 1);
        else this.insert("    ");
        return;
      }
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        const ls = this.lineStart(s);
        const indent = (v.slice(ls, s).match(/^[ \t]*/) || [""])[0];
        const before = v.slice(ls, s).trimEnd();
        const opener = /[{(\[]$/.test(before);
        const next = v[s];
        if (opener && (next === "}" || next === ")" || next === "]")) {
          this.insert("\n" + indent + "    " + "\n" + indent);
          const pos = s + 1 + indent.length + 4;
          ta.setSelectionRange(pos, pos);
        } else {
          this.insert("\n" + indent + (opener ? "    " : ""));
        }
        return;
      }
      if (e.key === "}" && s === end) {
        const ls = this.lineStart(s);
        const lineBefore = v.slice(ls, s);
        if (/^[ \t]+$/.test(lineBefore) && v[s] !== "}") {
          e.preventDefault();
          const newIndent = lineBefore.replace(/ {1,4}$|\t$/, "");
          ta.setSelectionRange(ls, s);
          this.insert(newIndent + "}");
          return;
        }
      }
      if (CLOSERS.has(e.key) && s === end && v[s] === e.key && !mod) {
        // type over an auto-inserted closer
        if (e.key !== '"' || v[s - 1] !== "\\") { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
      }
      if (PAIRS[e.key] && !mod && !e.altKey) {
        const next = v[s] || "";
        if (s !== end) { // wrap selection
          e.preventDefault();
          const sel = v.slice(s, end);
          this.insert(e.key + sel + PAIRS[e.key], s + 1, s + 1 + sel.length);
          return;
        }
        if (e.key === '"' && /\w/.test(v[s - 1] || "")) return;
        if (/^[\s)\]};,]?$/.test(next)) {
          e.preventDefault();
          this.insert(e.key + PAIRS[e.key], s + 1);
          return;
        }
      }
      if (e.key === "Backspace" && s === end && s > 0 && PAIRS[v[s - 1]] && PAIRS[v[s - 1]] === v[s]) {
        e.preventDefault();
        ta.setSelectionRange(s - 1, s + 1);
        this.insert("");
      }
    }

    indentLines(dir) {
      const ta = this.ta, v = ta.value;
      const s = this.lineStart(ta.selectionStart);
      let end = ta.selectionEnd;
      if (end > s && v[end - 1] === "\n") end--;
      const lineEnd = v.indexOf("\n", end) === -1 ? v.length : v.indexOf("\n", end);
      const block = v.slice(s, lineEnd);
      const changed = block.split("\n").map(l => dir > 0 ? "    " + l : l.replace(/^( {1,4}|\t)/, "")).join("\n");
      ta.setSelectionRange(s, lineEnd);
      this.insert(changed, s, s + changed.length);
    }

    toggleComment() {
      const ta = this.ta, v = ta.value;
      const s = this.lineStart(ta.selectionStart);
      const lineEnd = v.indexOf("\n", ta.selectionEnd) === -1 ? v.length : v.indexOf("\n", ta.selectionEnd);
      const lines = v.slice(s, lineEnd).split("\n");
      const allCommented = lines.every(l => /^\s*\/\//.test(l) || !l.trim());
      const changed = lines.map(l => allCommented ? l.replace(/^(\s*)\/\/ ?/, "$1") : (l.trim() ? l.replace(/^(\s*)/, "$1// ") : l)).join("\n");
      ta.setSelectionRange(s, lineEnd);
      this.insert(changed, s, s + changed.length);
    }
  }

  window.CodeBox = CodeBox;
  window.highlightJava = highlightJava;
})();
