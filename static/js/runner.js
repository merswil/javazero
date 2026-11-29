/* JavaRunner: compiles and runs a Main.java entirely in the browser with CheerpJ (a WebAssembly JVM).
 *
 *   const r = await JavaRunner.run(source, { onStatus: msg => ... });
 *   r = { phase: "compile" | "run" | "system", ok, exitCode, output, millis }
 *
 * Compilation strategy (decided on the first run, then remembered):
 *   1. javac from the CheerpJ Java 21 runtime (com.sun.tools.javac.Main)
 *   2. fallback: the Eclipse compiler (ECJ) jar shipped with the site in vendor/ecj.jar
 * Program output is captured from the <pre id="console"> element that CheerpJ writes System.out/err to.
 */
(function () {
  "use strict";
  const CHEERPJ_URL = window.JZ_CHEERPJ_URL || "https://cjrtnc.leaningtech.com/5.0/loader.js";
  const JAVA_VERSION = 21;
  const RUN_TIMEOUT_MS = 25000;
  const MOCK = /[?&]mock=1\b/.test(location.search) || window.JZ_RUNNER_MOCK === true;

  let initPromise = null;
  let compilerMode = null;      // "javac" | "ecj"
  let busy = false;
  let hung = false;
  let runCounter = 0;

  function consoleEl() {
    let el = document.getElementById("console");
    if (!el) {
      el = document.createElement("pre");
      el.id = "console";
      el.style.display = "none";
      document.body.appendChild(el);
    }
    return el;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Could not download the Java runtime from " + src + ". Check your internet connection or ad blocker."));
      document.head.appendChild(s);
    });
  }

  function siteRootPath() {
    const rel = document.querySelector('meta[name="site-root"]').content || "";
    return new URL(rel || "./", location.href).pathname;   // e.g. "/javazero/"
  }

  async function init(onStatus) {
    if (MOCK) return;
    if (!initPromise) {
      initPromise = (async () => {
        consoleEl();
        onStatus && onStatus("Downloading the Java runtime (first time only)…");
        await loadScript(CHEERPJ_URL);
        onStatus && onStatus("Starting the Java " + JAVA_VERSION + " runtime…");
        await window.cheerpjInit({ version: JAVA_VERSION, status: "none" });
        try {
          const d = document.createElement("div");
          d.style.cssText = "position:fixed;width:1px;height:1px;left:-10px;top:-10px;overflow:hidden";
          document.body.appendChild(d);
          window.cheerpjCreateDisplay(1, 1, d);
        } catch (e) { /* console programs do not need a display */ }
      })();
      initPromise.catch(() => { initPromise = null; });
    }
    return initPromise;
  }

  function addStringFile(path, text) {
    const data = new TextEncoder().encode(text);
    const fn = window.cheerpOSAddStringFile || window.cheerpjAddStringFile;
    fn(path, data);
  }

  function withTimeout(promise, ms) {
    let timer;
    return Promise.race([
      promise.finally(() => clearTimeout(timer)),
      new Promise(resolve => { timer = setTimeout(() => resolve("__timeout__"), ms); })
    ]);
  }

  const MISSING_CLASS = /Could not find or load main class|ClassNotFoundException|NoClassDefFoundError/;

  async function compile(srcPath, outDir, onStatus) {
    const con = consoleEl();
    const tryJavac = async () => {
      con.textContent = "";
      const code = await window.cheerpjRunMain("com.sun.tools.javac.Main", "/files/",
        srcPath, "-d", outDir, "-encoding", "UTF-8", "-proc:none", "-Xlint:none");
      return { code, text: con.textContent };
    };
    const tryEcj = async () => {
      con.textContent = "";
      const ecj = "/app" + siteRootPath() + "vendor/ecj.jar";
      const code = await window.cheerpjRunMain("org.eclipse.jdt.internal.compiler.batch.Main", ecj,
        "-" + JAVA_VERSION, "-proc:none", "-nowarn", "-encoding", "UTF-8", "-d", outDir, srcPath);
      return { code, text: con.textContent };
    };
    onStatus && onStatus("Compiling…");
    if (compilerMode === "ecj") return tryEcj();
    const r = await tryJavac();
    if (r.code !== 0 && MISSING_CLASS.test(r.text) && /javac/.test(r.text)) {
      onStatus && onStatus("Compiling (Eclipse compiler)…");
      const r2 = await tryEcj();
      if (r2.code !== 0 && MISSING_CLASS.test(r2.text) && /eclipse/i.test(r2.text)) {
        return { code: -1, text: "No Java compiler is available in this browser runtime.\n" +
          "javac: " + r.text.trim().split("\n")[0] + "\necj: " + r2.text.trim().split("\n")[0] +
          "\nThe site owner should check that vendor/ecj.jar was deployed (see README)." };
      }
      compilerMode = "ecj";
      return r2;
    }
    compilerMode = "javac";
    return r;
  }

  function cleanCompilerOutput(text, srcPath) {
    return text.split(srcPath).join("Main.java").replace(/^Note: .*$/gm, "").trim();
  }

  async function mockRun(source, opts) {
    await new Promise(r => setTimeout(r, 250));
    if (/MOCK_COMPILE_ERROR/.test(source)) return { phase: "compile", ok: false, exitCode: 1, output: "Main.java:3: error: ';' expected", millis: 5 };
    const out = opts && opts.expected != null && !/TODO/.test(source) ? opts.expected : "(mock runner) program ran";
    return { phase: "run", ok: true, exitCode: 0, output: out, millis: 7 };
  }

  async function run(source, opts) {
    opts = opts || {};
    const onStatus = opts.onStatus;
    if (MOCK) return mockRun(source, opts);
    if (hung) return { phase: "system", ok: false, exitCode: -1, output: "A previous program is still running (probably an endless loop). Reload the page to stop it.", millis: 0 };
    if (busy) return { phase: "system", ok: false, exitCode: -1, output: "Already running, please wait…", millis: 0 };
    busy = true;
    const t0 = performance.now();
    try {
      await init(onStatus);
      const id = ++runCounter;
      // /str/ is a flat, in-memory folder: no subfolders. The file is overwritten on every run;
      // each run compiles into a fresh output folder so old classes never linger.
      const srcPath = "/str/Main.java";
      const outDir = "/files/jz" + id + "/";
      addStringFile(srcPath, source);
      const c = await compile(srcPath, outDir, onStatus);
      if (c.code !== 0) {
        return { phase: "compile", ok: false, exitCode: c.code, output: cleanCompilerOutput(c.text, srcPath), millis: performance.now() - t0 };
      }
      onStatus && onStatus("Running…");
      const con = consoleEl();
      con.textContent = "";
      const code = await withTimeout(window.cheerpjRunMain("Main", outDir), RUN_TIMEOUT_MS);
      if (code === "__timeout__") {
        hung = true;
        return { phase: "run", ok: false, exitCode: -1, output: con.textContent + "\n[Stopped waiting after " + (RUN_TIMEOUT_MS / 1000) +
          " s. Your program may contain an endless loop. Reload the page to reset the Java runtime.]", millis: performance.now() - t0 };
      }
      return { phase: "run", ok: code === 0, exitCode: code, output: con.textContent, millis: performance.now() - t0 };
    } catch (e) {
      return { phase: "system", ok: false, exitCode: -1, output: String(e && e.message || e), millis: performance.now() - t0 };
    } finally {
      busy = false;
    }
  }

  function warmup() { if (!MOCK) init().catch(() => {}); }

  window.JavaRunner = { run, warmup, get compiler() { return compilerMode; }, mock: MOCK };
})();
