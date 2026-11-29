/* Shared behaviour for every page: progress store, navigation, code-block buttons. */
(function () {
  "use strict";
  const KEY = "jz.progress.v1";
  const root = document.querySelector('meta[name="site-root"]').content;

  function load() {
    try { return Object.assign({ passed: {}, tried: {}, projects: {} }, JSON.parse(localStorage.getItem(KEY) || "{}")); }
    catch (e) { return { passed: {}, tried: {}, projects: {} }; }
  }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage full or blocked */ } }

  const progress = {
    get: load,
    markPassed(id) { const p = load(); p.passed[id] = Date.now(); save(p); refresh(); },
    markTried(id) { const p = load(); if (!p.tried[id]) { p.tried[id] = Date.now(); save(p); } },
    setProject(id, done) { const p = load(); if (done) p.projects[id] = Date.now(); else delete p.projects[id]; save(p); refresh(); },
    countFor(moduleNum) {
      const p = load(), prefix = "m" + String(moduleNum).padStart(2, "0") + "-";
      return Object.keys(p.passed).filter(k => k.startsWith(prefix)).length +
             Object.keys(p.projects).filter(k => k.startsWith(prefix)).length;
    },
    export() { return JSON.stringify(load()); },
    import(json) { const data = JSON.parse(json); save(Object.assign({ passed: {}, tried: {}, projects: {} }, data)); refresh(); },
    reset() { save({ passed: {}, tried: {}, projects: {} }); refresh(); }
  };

  function toast(msg, ms) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2200);
  }

  function refresh() {
    const p = load();
    const n = Object.keys(p.passed).length + Object.keys(p.projects).length;
    const pill = document.getElementById("progressPill");
    if (pill) pill.textContent = n + " solved";
    document.querySelectorAll(".mod-row[data-module]").forEach(row => {
      const done = progress.countFor(row.dataset.module), total = +row.dataset.total || 0;
      const bar = row.querySelector(".bar i");
      if (bar && total) bar.style.width = Math.min(100, Math.round(done * 100 / total)) + "%";
      const cnt = row.querySelector(".cnt");
      if (cnt && total && done) cnt.textContent = done + " / " + total + " done";
      row.classList.toggle("done", total > 0 && done >= total);
    });
    document.querySelectorAll(".sidebar a[data-module]").forEach(a => {
      const total = +a.dataset.total || 0;
      a.parentElement.classList.toggle("done", total > 0 && progress.countFor(a.dataset.module) >= total);
    });
  }

  // mobile navigation
  const menuBtn = document.getElementById("menuBtn");
  if (menuBtn) menuBtn.addEventListener("click", () => document.body.classList.toggle("nav-open"));
  if (!document.getElementById("sidebar") && menuBtn) menuBtn.style.visibility = "hidden";

  // code block buttons
  document.addEventListener("click", e => {
    const btn = e.target.closest(".code-btn");
    if (!btn) return;
    const raw = btn.closest(".code-block").querySelector(".code-raw").value;
    if (btn.classList.contains("copy-btn")) {
      navigator.clipboard.writeText(raw).then(() => { btn.textContent = "Copied"; setTimeout(() => btn.textContent = "Copy", 1400); });
    } else if (btn.classList.contains("try-btn")) {
      try { sessionStorage.setItem("jz.playground.load", raw); } catch (err) { /* ignore */ }
      location.href = root + "playground.html";
    }
  });

  // highlight current section in the table of contents
  const toc = document.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    const links = new Map([...toc.querySelectorAll("a")].map(a => [a.getAttribute("href").slice(1), a]));
    const obs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          toc.querySelectorAll("a.active").forEach(a => a.classList.remove("active"));
          const a = links.get(en.target.id); if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    links.forEach((a, id) => { const h = document.getElementById(id); if (h) obs.observe(h); });
  }

  // practice index: export / import / reset
  const ex = document.getElementById("exportProgress");
  if (ex) {
    ex.addEventListener("click", () => {
      const blob = new Blob([progress.export()], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "javazero-progress.json"; a.click();
    });
    document.getElementById("importProgress").addEventListener("click", () => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json";
      inp.onchange = () => inp.files[0].text().then(t => { progress.import(t); toast("Progress imported"); });
      inp.click();
    });
    document.getElementById("resetProgress").addEventListener("click", () => {
      if (confirm("Delete all saved progress and code drafts in this browser?")) {
        progress.reset();
        Object.keys(localStorage).filter(k => k.startsWith("jz.draft.")).forEach(k => localStorage.removeItem(k));
        toast("Progress reset");
      }
    });
  }

  window.JZ = { progress, toast, root };
  refresh();
})();
