/* Playground: free-form editor with Run and shareable links (code stored in the URL hash). */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const KEY = "jz.draft.playground";
  const sample = $("pgSample").value;

  function fromHash() {
    const m = location.hash.match(/^#code=(.+)$/);
    if (!m) return null;
    try { return decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")))); } catch (e) { return null; }
  }
  function toHash(code) {
    return "#code=" + btoa(unescape(encodeURIComponent(code))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  let initial = fromHash();
  try {
    const handoff = sessionStorage.getItem("jz.playground.load");
    if (handoff) { initial = adaptToMain(handoff); sessionStorage.removeItem("jz.playground.load"); }
    if (!initial) initial = localStorage.getItem(KEY);
  } catch (e) { /* ignore */ }

  // Lesson listings use their own class names (Hello, Warmup...). Rename the public class with main to Main.
  function adaptToMain(code) {
    const m = code.match(/public\s+(?:final\s+)?class\s+([A-Za-z_]\w*)/) || code.match(/^\s*class\s+([A-Za-z_]\w*)[^{]*\{[\s\S]*static\s+void\s+main/m);
    if (!m || m[1] === "Main") return code;
    const name = m[1];
    const word = new RegExp("\\b" + name + "\\b", "g");
    // replace the class name only outside string literals and comments
    return code.replace(/("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|([^"'\/]+|\/)/g,
      (all, literal, other) => literal ? literal : other.replace(word, "Main"));
  }

  const editor = new CodeBox($("pgEditor"), {
    value: initial || sample,
    onRun: run,
    onChange: v => { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } }
  });
  $("pgEditor").addEventListener("focusin", () => JavaRunner.warmup(), { once: true });

  async function run() {
    const btn = $("pgRun");
    btn.disabled = true;
    $("output").textContent = "";
    const r = await JavaRunner.run(editor.getValue(), { onStatus: m => { $("runStatus").textContent = m; } });
    btn.disabled = false;
    $("runStatus").textContent = r.phase === "run" ? "finished in " + Math.round(r.millis) + " ms" + (r.exitCode ? " · exit code " + r.exitCode : "") : "";
    const out = $("output");
    if (r.phase !== "run") {
      out.innerHTML = '<span class="' + (r.phase === "compile" ? "err" : "sys") + '"></span>';
      out.firstChild.textContent = r.output;
    } else if (!r.output) {
      out.innerHTML = '<span class="sys">(the program printed nothing)</span>';
    } else {
      out.textContent = r.output;
    }
  }

  $("pgRun").addEventListener("click", run);
  $("pgReset").addEventListener("click", () => { if (confirm("Replace your code with the sample program?")) editor.setValue(sample); });
  $("pgShare").addEventListener("click", () => {
    const url = location.href.split("#")[0] + toHash(editor.getValue());
    navigator.clipboard.writeText(url).then(() => JZ.toast("Share link copied to the clipboard"));
  });
})();
