/* Practice page: exercise list, editor, Run/Check, hints, solutions, drafts and progress. */
(function () {
  "use strict";
  const data = JSON.parse(document.getElementById("exerciseData").textContent);
  const mod = "m" + String(data.module).padStart(2, "0");
  const all = data.exercises;
  const $ = id => document.getElementById(id);
  const LABEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", challenge: "Challenge" };
  if (!all.length) { $("exMain").innerHTML = '<div class="callout">Exercises for this module are coming soon.</div>'; return; }

  let filter = "all";
  let idx = 0;
  let saveTimer = null;
  const gid = ex => mod + "-" + ex.id;
  const draftKey = ex => "jz.draft." + gid(ex);

  const editor = new CodeBox($("editor"), {
    onRun: () => doRun(false),
    onCheck: () => doRun(true),
    onChange: v => {
      clearTimeout(saveTimer);
      const ex = all[idx];
      saveTimer = setTimeout(() => { try { localStorage.setItem(draftKey(ex), v); } catch (e) { /* ignore */ } }, 400);
    }
  });
  $("editor").addEventListener("focusin", () => JavaRunner.warmup(), { once: true });

  function normalize(s) {
    return (s || "").replace(/\r\n/g, "\n").split("\n").map(l => l.replace(/\s+$/, "")).join("\n").replace(/^\n+|\n+$/g, "");
  }

  function renderList() {
    const p = JZ.progress.get();
    const ol = $("exList");
    ol.innerHTML = "";
    all.forEach((ex, i) => {
      if (filter !== "all" && ex.level !== filter) return;
      const li = document.createElement("li");
      li.dataset.i = i;
      if (i === idx) li.classList.add("active");
      if (p.passed[gid(ex)]) li.classList.add("passed"); else if (p.tried[gid(ex)]) li.classList.add("tried");
      li.innerHTML = '<span class="st">✓</span><span><span class="t"></span><span class="lv ' + ex.level + '">' +
        String(i + 1).padStart(2, "0") + " · " + LABEL[ex.level] + "</span></span>";
      li.querySelector(".t").textContent = ex.title;
      li.addEventListener("click", () => select(i, true));
      ol.appendChild(li);
    });
  }

  function select(i, scroll) {
    idx = Math.max(0, Math.min(all.length - 1, i));
    const ex = all[idx];
    $("exTitle").textContent = ex.title;
    $("exLevel").textContent = LABEL[ex.level];
    $("exLevel").className = "level-badge " + ex.level;
    $("exNum").textContent = "Exercise " + (idx + 1) + " of " + all.length;
    $("exTask").innerHTML = ex.task;
    let draft = null;
    try { draft = localStorage.getItem(draftKey(ex)); } catch (e) { /* ignore */ }
    editor.setValue(draft || ex.starter);
    $("expected").textContent = ex.expected == null ? "(expected output not generated: run the build with a JDK)" : ex.expected;
    $("output").textContent = "";
    $("runStatus").textContent = "";
    $("resultBanner").hidden = true;
    $("hintBox").hidden = true;
    $("solutionBox").hidden = true;
    $("btnHint").disabled = !ex.hint;
    $("btnPrev").disabled = idx === 0;
    $("btnNext").disabled = idx === all.length - 1;
    history.replaceState(null, "", "#" + ex.id);
    renderList();
    if (scroll) $("exMain").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function banner(kind, title, detail) {
    const b = $("resultBanner");
    b.className = "result-banner " + kind;
    b.innerHTML = "";
    b.append(document.createTextNode(title));
    if (detail) { const s = document.createElement("small"); s.textContent = detail; b.append(s); }
    b.hidden = false;
  }

  function firstDifference(got, want) {
    const g = got.split("\n"), w = want.split("\n");
    for (let i = 0; i < Math.max(g.length, w.length); i++) {
      if (g[i] !== w[i]) {
        if (g[i] === undefined) return "Line " + (i + 1) + " is missing. Expected: " + w[i];
        if (w[i] === undefined) return "Extra line " + (i + 1) + ": " + g[i];
        return "Line " + (i + 1) + ":\n  expected: " + w[i] + "\n  got:      " + g[i];
      }
    }
    return "";
  }

  let running = false;
  async function doRun(check) {
    if (running) return;
    running = true;
    const ex = all[idx];
    const btns = [$("btnRun"), $("btnCheck")];
    btns.forEach(b => b.disabled = true);
    $("resultBanner").hidden = true;
    $("output").textContent = "";
    JZ.progress.markTried(gid(ex));
    const r = await JavaRunner.run(editor.getValue(), {
      expected: ex.expected,
      onStatus: m => { $("runStatus").textContent = m; }
    });
    btns.forEach(b => b.disabled = false);
    running = false;
    $("runStatus").textContent = r.phase === "run" ? "finished in " + Math.round(r.millis) + " ms" + (r.exitCode ? " · exit code " + r.exitCode : "") : "";
    const out = $("output");
    if (r.phase === "compile") {
      out.innerHTML = '<span class="err"></span>';
      out.firstChild.textContent = r.output || "Compilation failed.";
      banner("fail", "Your code does not compile yet.", "Read the first error: it names the line number and what the compiler expected.");
      renderList();
      return;
    }
    if (r.phase === "system") {
      out.innerHTML = '<span class="sys"></span>';
      out.firstChild.textContent = r.output;
      banner("info", "The Java runtime could not run your code.", r.output);
      return;
    }
    out.textContent = r.output || "";
    if (!r.output) out.innerHTML = '<span class="sys">(the program printed nothing)</span>';
    if (!check) { renderList(); return; }
    if (ex.expected == null) { banner("info", "No expected output is available for this exercise."); return; }
    const got = normalize(r.output), want = normalize(ex.expected);
    if (got === want) {
      JZ.progress.markPassed(gid(ex));
      banner("pass", idx < all.length - 1 ? "✓ Correct! Your output matches. On to the next exercise." : "✓ Correct! You finished every exercise in this module.");
    } else {
      banner("fail", r.exitCode ? "Your program stopped with an exception." : "Not quite: the output differs from the expected output.", firstDifference(got, want));
    }
    renderList();
  }

  function showSolution() {
    const ex = all[idx];
    const box = $("solutionBox");
    if (!box.hidden) { box.hidden = true; return; }
    const p = JZ.progress.get();
    if (!p.passed[gid(ex)] && !p.tried[gid(ex)] && !confirm("You haven't run this exercise yet. Struggling a little is where the learning happens. Show the solution anyway?")) return;
    box.innerHTML = '<h4>Solution</h4><div class="code-block"><div class="code-head"><span class="code-lang">java</span><span class="code-actions">' +
      '<button class="code-btn" id="loadSol" type="button">Load into editor</button></span></div><pre class="hl"><code></code></pre></div>' +
      (ex.explain ? '<div class="prose">' + ex.explain + "</div>" : "");
    box.querySelector("code").innerHTML = highlightJava(ex.solution);
    box.querySelector("#loadSol").addEventListener("click", () => {
      if (confirm("Replace your code with the solution? (Your draft will be overwritten.)")) editor.setValue(ex.solution);
    });
    box.hidden = false;
  }

  $("btnRun").addEventListener("click", () => doRun(false));
  $("btnCheck").addEventListener("click", () => doRun(true));
  $("btnHint").addEventListener("click", () => {
    const h = $("hintBox");
    if (h.hidden) { h.innerHTML = "<h4>Hint</h4>" + all[idx].hint; h.hidden = false; } else h.hidden = true;
  });
  $("btnSolution").addEventListener("click", showSolution);
  $("btnReset").addEventListener("click", () => {
    if (!confirm("Restore the starter code? Your changes to this exercise will be lost.")) return;
    try { localStorage.removeItem(draftKey(all[idx])); } catch (e) { /* ignore */ }
    editor.setValue(all[idx].starter);
  });
  $("btnPrev").addEventListener("click", () => select(idx - 1, true));
  $("btnNext").addEventListener("click", () => select(idx + 1, true));
  document.querySelectorAll(".ex-filters .chip").forEach(c => c.addEventListener("click", () => {
    document.querySelectorAll(".ex-filters .chip").forEach(x => x.classList.toggle("active", x === c));
    filter = c.dataset.level;
    renderList();
  }));

  const fromHash = all.findIndex(e => e.id === location.hash.slice(1));
  select(fromHash >= 0 ? fromHash : 0, false);
})();
