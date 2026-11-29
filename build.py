#!/usr/bin/env python3
"""Builds the Java: Zero to Backend Pro website into ./docs.

    python3 build.py            # build the site (runs every exercise solution if a JDK 21+ is installed)
    python3 build.py --no-verify  # build without running solutions (uses cached expected output)

Inputs
    content/course.json         module list and site settings
    content/lessons/*.md        lesson text, one Markdown file per module (exported from the course doc)
    content/exercises/mNN.txt   runnable exercises for Modules 1-19
    content/projects/mNN.txt    hands-on project tasks for Modules 20-28
    static/                     CSS and JavaScript copied as-is
Outputs
    docs/                       the static website (GitHub Pages serves this folder)
    content/expected/mNN.json   cached expected output of each exercise solution
"""
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import markdown
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import get_lexer_by_name, TextLexer
from pygments.util import ClassNotFound

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content"
OUT = ROOT / "docs"
COURSE = json.loads((CONTENT / "course.json").read_text(encoding="utf-8"))
LEVELS = ["beginner", "intermediate", "advanced", "challenge"]
COUNTS = {}
LEVEL_LABEL = {"beginner": "Beginner", "intermediate": "Intermediate", "advanced": "Advanced", "challenge": "Challenge"}


# ----------------------------------------------------------------------------- markdown

FENCE = re.compile(r"^```([\w+#-]*)[^\n]*\n(.*?)^```[ \t]*$", re.S | re.M)


def render_code(code, lang, runnable_buttons=True):
    lang = (lang or "").lower()
    try:
        lexer = get_lexer_by_name(lang) if lang else TextLexer()
    except ClassNotFound:
        lexer = TextLexer()
    body = highlight(code, lexer, HtmlFormatter(nowrap=True))
    buttons = '<button class="code-btn copy-btn" type="button" title="Copy code">Copy</button>'
    if runnable_buttons and lang == "java" and re.search(r"static\s+void\s+main\s*\(", code):
        buttons = ('<button class="code-btn try-btn" type="button" title="Open this code in the playground">'
                   'Try it</button>') + buttons
    label = f'<span class="code-lang">{html.escape(lang)}</span>' if lang else ""
    return (f'<div class="code-block" data-lang="{html.escape(lang)}">'
            f'<div class="code-head">{label}<span class="code-actions">{buttons}</span></div>'
            f'<pre class="hl"><code>{body}</code></pre>'
            f'<textarea class="code-raw" hidden>{html.escape(code)}</textarea></div>')


def md_to_html(text, runnable_buttons=True):
    blocks = []

    def stash(m):
        blocks.append(render_code(m.group(2), m.group(1), runnable_buttons))
        return f"\n\n@@CODEBLOCK{len(blocks) - 1}@@\n\n"

    text = FENCE.sub(stash, text)
    out = markdown.markdown(text, extensions=["tables", "sane_lists", "toc", "md_in_html"],
                            extension_configs={"toc": {"permalink": False}})
    for i, b in enumerate(blocks):
        out = out.replace(f"<p>@@CODEBLOCK{i}@@</p>", b).replace(f"@@CODEBLOCK{i}@@", b)
    # task-list checkboxes: "- [ ] item"
    out = re.sub(r"<li>\[ \]\s*", '<li class="task"><input type="checkbox" class="tick"> ', out)
    out = re.sub(r"<li>\[x\]\s*", '<li class="task"><input type="checkbox" class="tick" checked> ', out)
    # external links open in a new tab
    out = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', out)
    return out


def headings(html_text):
    return [(m.group(2), re.sub("<[^>]+>", "", m.group(3)))
            for m in re.finditer(r'<h([23]) id="([^"]+)">(.*?)</h\1>', html_text)
            if m.group(1) == "2"]


# ----------------------------------------------------------------------------- content loading

def module_by_n(n):
    return next(m for m in COURSE["modules"] if m["n"] == n)


def slug(n):
    return f"m{n:02d}"


def find_lessons():
    """Map lesson keys ('start', 'appendix', 1..28) to Markdown files, by file name or first heading."""
    found = {}
    for p in sorted((CONTENT / "lessons").glob("*.md")):
        text = p.read_text(encoding="utf-8")
        first = next((l for l in text.splitlines() if l.startswith("# ")), "")
        name = p.stem.lower()
        m = re.match(r"^(\d{1,2})\b", p.stem) or re.search(r"module\s+(\d{1,2})\b", first, re.I) \
            or re.match(r"^m(\d{1,2})$", name)
        if "start here" in name or name in ("start", "start-here", "index"):
            found["start"] = text
        elif "appendix" in name or first.lower().startswith("# appendix"):
            found["appendix"] = text
        elif m:
            found[int(m.group(1))] = text
    return found


SECTION = re.compile(r"^@@(\w+)\s*$", re.M)


def parse_items(path):
    """Parse an exercise/project file into a list of dicts.

    Format:   ### <id>            starts an item
              key: value          header lines (title, level, ...)
              @@section           starts a multi-line section (task, starter, solution, hint, ...)
    """
    if not path.exists():
        return []
    raw = path.read_text(encoding="utf-8")
    items = []
    for chunk in re.split(r"^### +(?=[0-9a-z][0-9a-z-]*[ \t]*$)", raw, flags=re.M)[1:]:
        first_nl = chunk.index("\n")
        item = {"id": chunk[:first_nl].strip()}
        rest = chunk[first_nl + 1:]
        parts = SECTION.split(rest)
        for line in parts[0].splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                item[k.strip()] = v.strip()
        for i in range(1, len(parts), 2):
            key, val = parts[i], parts[i + 1]
            item[key] = val.strip("\n").rstrip() + "\n" if key in ("starter", "solution") else val.strip()
        items.append(item)
    return items


def normalize(out):
    return "\n".join(l.rstrip() for l in out.replace("\r\n", "\n").split("\n")).strip("\n")


# ----------------------------------------------------------------------------- verification

def find_java():
    for exe in ("java",):
        try:
            v = subprocess.run([exe, "-version"], capture_output=True, text=True)
            m = re.search(r'version "(\d+)', v.stderr + v.stdout)
            if m and int(m.group(1)) >= 21:
                return exe
        except FileNotFoundError:
            pass
    return None


def verify_module(n, items, java, source_hash=None):
    """Run every solution (and compile every starter). Returns {id: expected_output} and a list of problems."""
    cache_file = CONTENT / "expected" / f"{slug(n)}.json"
    cache = json.loads(cache_file.read_text()) if cache_file.exists() else {}
    fresh = source_hash and cache.get("__hash__") == source_hash and "--force" not in sys.argv
    if fresh and all(it["id"] in cache for it in items):
        return cache, []
    if not java:
        missing = [it["id"] for it in items if it["id"] not in cache]
        return cache, ([f"{slug(n)}: no JDK found and no cached output for {missing}"] if missing else [])
    problems = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for it in items:
            for kind in ("solution", "starter"):
                d = tmp / f"{it['id']}__{kind}"
                d.mkdir()
                (d / "Main.java").write_text(it.get(kind, ""), encoding="utf-8")
        r = subprocess.run([java, str(ROOT / "tools" / "Verify.java"), str(tmp)], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit("Verifier failed:\n" + r.stdout + r.stderr)
        expected = {}
        for it in items:
            sol = (tmp / f"{it['id']}__solution" / "result.txt").read_text(encoding="utf-8")
            st = (tmp / f"{it['id']}__starter" / "result.txt").read_text(encoding="utf-8")
            sstatus, sout = sol.split("\n", 1)
            tstatus, tout = st.split("\n", 1)
            if sstatus != "OK":
                problems.append(f"{slug(n)}/{it['id']} solution {sstatus}:\n{sout[:1500]}")
                continue
            if not normalize(sout):
                problems.append(f"{slug(n)}/{it['id']} solution printed nothing")
            if tstatus == "COMPILE_ERROR" and it.get("broken") != "yes":
                problems.append(f"{slug(n)}/{it['id']} starter does not compile:\n{tout[:1500]}")
            elif tstatus != "COMPILE_ERROR" and it.get("refactor") != "yes" and normalize(tout) == normalize(sout):
                problems.append(f"{slug(n)}/{it['id']} starter already produces the expected output")
            sample = re.search(r"```text\n(.*?)\n```", it.get("task", ""), re.S)
            if sample and it.get("sample") != "partial" and normalize(sample.group(1)) != normalize(sout):
                problems.append(f"{slug(n)}/{it['id']} task sample differs from real output:\n--- task\n{sample.group(1)}\n--- real\n{normalize(sout)}")
            expected[it["id"]] = normalize(sout)
    cache_file.parent.mkdir(exist_ok=True)
    if not problems:
        expected["__hash__"] = source_hash
    cache_file.write_text(json.dumps(expected, indent=1, ensure_ascii=False), encoding="utf-8")
    return expected, problems


# ----------------------------------------------------------------------------- page templates

def nav_modules(current_n, root, section):
    rows = []
    for part in COURSE["parts"]:
        mods = [m for m in COURSE["modules"] if m["part"] == part["id"]]
        lis = []
        for m in mods:
            cls = ' class="current"' if m["n"] == current_n else ""
            href = f"{root}{section}/{slug(m['n'])}.html"
            lis.append(f'<li{cls}><a href="{href}" data-module="{m["n"]}" data-total="{COUNTS.get(m["n"], 0)}"><span class="num">{m["n"]:02d}</span>'
                       f'<span class="t">{html.escape(m["title"])}</span></a></li>')
        rows.append(f'<div class="nav-part"><div class="nav-part-name">Part {part["id"]} · {html.escape(part["name"])}</div>'
                    f'<ul>{"".join(lis)}</ul></div>')
    return "".join(rows)


def page(title, body, root, active="", sidebar="", extra_head="", body_class=""):
    t = html.escape(f"{title} · {COURSE['title']}" if title != COURSE["title"] else title)

    def act(k):
        return ' class="active"' if active == k else ""

    side = f'<aside class="sidebar" id="sidebar">{sidebar}</aside>' if sidebar else ""
    return f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="site-root" content="{root}">
<title>{t}</title>
<meta name="description" content="{html.escape(COURSE['tagline'])}">
<link rel="icon" href="{root}static/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{root}static/css/site.css">
<link rel="stylesheet" href="{root}static/css/code.css">
{extra_head}
</head>
<body class="{body_class}">
<header class="topbar">
  <button class="icon-btn menu-btn" id="menuBtn" aria-label="Toggle navigation">☰</button>
  <a class="brand" href="{root}index.html"><span class="brand-mark">{{J}}</span><span class="brand-name">Java<b>Zero</b></span></a>
  <nav class="topnav">
    <a href="{root}index.html"{act('home')}>Course</a>
    <a href="{root}practice/index.html"{act('practice')}>Practice</a>
    <a href="{root}playground.html"{act('playground')}>Playground</a>
    <a href="{root}appendix.html"{act('appendix')}>Appendix</a>
  </nav>
  <div class="progress-pill" id="progressPill" title="Exercises passed">0 solved</div>
</header>
<div class="layout{' with-sidebar' if sidebar else ''}">
{side}
<main class="main">
{body}
</main>
</div>
<footer class="footer">
  <div>{html.escape(COURSE['title'])} · free and non-commercial · progress is saved only in this browser.</div>
  <div>In-browser Java powered by <a href="https://cheerpj.com/" target="_blank" rel="noopener"><b>Built with CheerpJ</b></a>.
  Lesson sources: dev.java, docs.oracle.com, docs.spring.io and the other official links in each module.</div>
</footer>
<script src="{root}static/js/common.js"></script>
</body>
</html>"""


def module_header(m, root, tab):
    s = slug(m["n"])
    kind_tab = "Practice" if m["kind"] == "core" else "Projects"
    return f"""<div class="module-head">
  <div class="eyebrow">Part {m['part']} · Module {m['n']:02d}</div>
  <h1>{html.escape(m['title'])}</h1>
  <div class="tabs">
    <a class="tab{' active' if tab == 'lesson' else ''}" href="{root}lessons/{s}.html">Lesson</a>
    <a class="tab{' active' if tab == 'practice' else ''}" href="{root}practice/{s}.html">{kind_tab}</a>
  </div>
</div>"""


def prev_next(m, root, section):
    n = m["n"]
    out = []
    if n > 1:
        p = module_by_n(n - 1)
        out.append(f'<a class="pn prev" href="{root}{section}/{slug(n - 1)}.html"><small>← Module {n - 1}</small>{html.escape(p["title"])}</a>')
    else:
        out.append("<span></span>")
    if n < len(COURSE["modules"]):
        q = module_by_n(n + 1)
        out.append(f'<a class="pn next" href="{root}{section}/{slug(n + 1)}.html"><small>Module {n + 1} →</small>{html.escape(q["title"])}</a>')
    return f'<nav class="prev-next">{"".join(out)}</nav>'


def build_lesson(m, lesson_md, counts):
    root = "../"
    s = slug(m["n"])
    if lesson_md:
        # drop the first H1 (the module header already shows the title)
        body_md = re.sub(r"\A\s*# .*\n", "", lesson_md, count=1)
        content = md_to_html(body_md)
        toc = "".join(f'<a href="#{i}">{html.escape(t)}</a>' for i, t in headings(content))
    else:
        content = f"""<div class="callout warn"><b>Lesson text not added yet.</b> Export the tab
<i>"{m['n']:02d} · {html.escape(m['title'])}"</i> from the course doc as Markdown and save it in
<code>content/lessons/</code>, then rebuild. The {'exercises' if m['kind'] == 'core' else 'project tasks'} already work.</div>"""
        toc = ""
    n_items = counts.get(m["n"], 0)
    cta_label = f"Practise: {n_items} runnable exercises" if m["kind"] == "core" else f"Projects: {n_items} hands-on tasks"
    body = f"""{module_header(m, root, 'lesson')}
<div class="lesson-wrap">
<article class="prose lesson">{content}
<div class="cta-practice"><a class="btn primary" href="{root}practice/{s}.html">{cta_label} →</a></div>
{prev_next(m, root, 'lessons')}
</article>
{'<nav class="toc"><div class="toc-title">On this page</div>' + toc + '</nav>' if toc else ''}
</div>"""
    sidebar = nav_modules(m["n"], root, "lessons")
    return page(f"Module {m['n']}: {m['title']}", body, root, "home", sidebar)


def exercise_payload(items, expected):
    data = []
    for it in items:
        data.append({
            "id": it["id"],
            "title": it.get("title", it["id"]),
            "level": it.get("level", "beginner"),
            "task": md_to_html(it.get("task", ""), runnable_buttons=False),
            "starter": it.get("starter", ""),
            "solution": it.get("solution", ""),
            "hint": md_to_html(it.get("hint", ""), runnable_buttons=False) if it.get("hint") else "",
            "explain": md_to_html(it.get("explain", ""), runnable_buttons=False) if it.get("explain") else "",
            "expected": expected.get(it["id"]),
        })
    return data


def build_practice(m, items, expected):
    root = "../"
    payload = json.dumps({"module": m["n"], "exercises": exercise_payload(items, expected)}, ensure_ascii=False)
    payload = payload.replace("</", "<\\/")
    level_counts = {lv: sum(1 for i in items if i.get("level") == lv) for lv in LEVELS}
    filters = "".join(f'<button class="chip" data-level="{lv}">{LEVEL_LABEL[lv]} <span>{c}</span></button>'
                      for lv, c in level_counts.items() if c)
    body = f"""{module_header(m, root, 'practice')}
<section class="practice" id="practice">
  <div class="ex-list-wrap">
    <div class="ex-filters"><button class="chip active" data-level="all">All <span>{len(items)}</span></button>{filters}</div>
    <ol class="ex-list" id="exList"></ol>
  </div>
  <div class="ex-main" id="exMain">
    <div class="ex-head">
      <div><span class="level-badge" id="exLevel"></span> <span class="ex-num" id="exNum"></span></div>
      <h2 id="exTitle"></h2>
    </div>
    <div class="prose ex-task" id="exTask"></div>
    <div class="editor-shell">
      <div class="editor-bar">
        <span class="file-tab">Main.java</span>
        <span class="spacer"></span>
        <button class="btn ghost small" id="btnReset" title="Restore the starter code">Reset</button>
        <button class="btn ghost small" id="btnHint">Hint</button>
        <button class="btn ghost small" id="btnSolution">Solution</button>
        <button class="btn small" id="btnRun" title="Run (Ctrl+Enter)">▶ Run</button>
        <button class="btn primary small" id="btnCheck" title="Run and compare with the expected output (Ctrl+Shift+Enter)">✓ Check</button>
      </div>
      <div class="editor" id="editor"></div>
    </div>
    <div class="result-banner" id="resultBanner" hidden></div>
    <div class="io-grid">
      <div class="io-panel"><div class="io-title">Output <span class="io-status" id="runStatus"></span></div><pre class="console" id="output"></pre></div>
      <div class="io-panel"><div class="io-title">Expected output</div><pre class="console expected" id="expected"></pre></div>
    </div>
    <div class="prose reveal" id="hintBox" hidden></div>
    <div class="reveal" id="solutionBox" hidden></div>
    <div class="ex-nav"><button class="btn ghost" id="btnPrev">← Previous</button><button class="btn ghost" id="btnNext">Next exercise →</button></div>
  </div>
</section>
{prev_next(m, root, 'practice')}
<script type="application/json" id="exerciseData">{payload}</script>"""
    sidebar = nav_modules(m["n"], root, "practice")
    scripts = f'<script src="{root}static/js/editor.js" defer></script><script src="{root}static/js/runner.js" defer></script><script src="{root}static/js/practice.js" defer></script>'
    return page(f"Practice · Module {m['n']}", body, root, "practice", sidebar, scripts, "practice-page")


def build_projects(m, items):
    root = "../"
    repo = COURSE.get("github_repo", "")
    codespace = f"https://codespaces.new/{repo}?quickstart=1"
    cards = []
    for idx, it in enumerate(items, 1):
        lv = it.get("level", "intermediate")
        sections = []
        for key, label in (("steps", "Steps"), ("accept", "Done when")):
            if it.get(key):
                sections.append(f'<div class="proj-sec"><h4>{label}</h4>{md_to_html(it[key], False)}</div>')
        reveal = []
        if it.get("hint"):
            reveal.append(f'<details class="reveal-d"><summary>Hint</summary><div class="prose">{md_to_html(it["hint"], False)}</div></details>')
        if it.get("solution"):
            reveal.append(f'<details class="reveal-d"><summary>Reference solution</summary><div class="prose">{md_to_html(it["solution"], False)}</div></details>')
        cards.append(f"""<article class="proj-card" id="{html.escape(it['id'])}" data-id="{slug(m['n'])}-{html.escape(it['id'])}">
  <div class="proj-top"><span class="level-badge {lv}">{LEVEL_LABEL.get(lv, lv)}</span><span class="ex-num">Task {idx}</span>
    <label class="done-toggle"><input type="checkbox" class="proj-done"> Done</label></div>
  <h3>{html.escape(it.get('title', it['id']))}</h3>
  <div class="prose">{md_to_html(it.get('task', ''), False)}</div>
  {''.join(sections)}
  {''.join(reveal)}
</article>""")
    body = f"""{module_header(m, root, 'practice')}
<div class="callout info projects-intro">
  <div><b>Spring projects run in a real development machine, not in the browser.</b>
  Open the course repository in <b>GitHub Codespaces</b> (free monthly hours on personal GitHub accounts):
  it starts a cloud VS Code with Java 25, Maven and Docker ready, so Spring Boot, PostgreSQL and Testcontainers all work.
  Or clone the repository and work locally with the tools from the "Start here" page.</div>
  <a class="btn primary" href="{codespace}" target="_blank" rel="noopener">Open in Codespaces ↗</a>
</div>
<section class="projects">{''.join(cards)}</section>
{prev_next(m, root, 'practice')}"""
    sidebar = nav_modules(m["n"], root, "practice")
    return page(f"Projects · Module {m['n']}", body, root, "practice", sidebar,
                f'<script src="{root}static/js/projects.js" defer></script>')


def build_home(start_md, counts):
    root = ""
    cards = []
    for part in COURSE["parts"]:
        mods = [m for m in COURSE["modules"] if m["part"] == part["id"]]
        lis = []
        for m in mods:
            s = slug(m["n"])
            n_items = counts.get(m["n"], 0)
            what = f"{n_items} exercises" if m["kind"] == "core" else f"{n_items} projects"
            lis.append(f"""<li class="mod-row" data-module="{m['n']}" data-total="{n_items}">
  <a class="mod-link" href="lessons/{s}.html"><span class="num">{m['n']:02d}</span><span class="t">{html.escape(m['title'])}</span></a>
  <a class="mod-practice" href="practice/{s}.html"><span class="bar"><i style="width:0%"></i></span><span class="cnt">{what}</span></a>
</li>""")
        cards.append(f'<section class="part-card"><div class="part-head"><span class="part-id">Part {part["id"]}</span>'
                     f'<h3>{html.escape(part["name"])}</h3></div><ul class="mod-list">{"".join(lis)}</ul></section>')
    total_ex = sum(c for n, c in counts.items() if module_by_n(n)["kind"] == "core")
    total_proj = sum(c for n, c in counts.items() if module_by_n(n)["kind"] == "spring")
    intro = ""
    if start_md:
        start_html = md_to_html(re.sub(r"\A\s*# .*\n", "", start_md, count=1))
        intro = ('<details class="start-here"><summary>Start here: how this course works, setup and official sources</summary>'
                 f'<div class="prose">{start_html}</div></details>')
    body = f"""<section class="hero">
  <div class="hero-text">
    <div class="eyebrow">Free course · 28 modules · Java 21/25 · Spring Boot 4</div>
    <h1>{html.escape(COURSE['title'])}</h1>
    <p class="lead">{html.escape(COURSE['tagline'])}</p>
    <div class="hero-actions">
      <a class="btn primary big" href="lessons/m01.html">Start Module 1 →</a>
      <a class="btn ghost big" href="playground.html">Open the playground</a>
    </div>
    <div class="stats"><div><b>{total_ex}</b><span>runnable exercises</span></div><div><b>{total_proj}</b><span>Spring projects</span></div><div><b>0</b><span>installs needed to start</span></div></div>
  </div>
  <div class="hero-code" aria-hidden="true"><div class="win-bar"><i></i><i></i><i></i><span>Main.java</span></div>
<pre class="hl"><code>{highlight('''record Order(String id, double total) {}

public class Main {
    public static void main(String[] args) {
        var orders = List.of(
            new Order("A-1", 42.50),
            new Order("A-2", 17.25));
        double sum = orders.stream()
            .mapToDouble(Order::total).sum();
        System.out.printf("Revenue: %.2f%n", sum);
    }
}''', get_lexer_by_name('java'), HtmlFormatter(nowrap=True))}</code></pre>
<div class="hero-out">▶ Revenue: 59.75</div></div>
</section>
{intro}
<section class="how">
  <div><h4>1 · Read</h4><p>Each module explains the concepts in plain language with complete code listings, then links the official documentation.</p></div>
  <div><h4>2 · Practise</h4><p>Solve exercises from beginner to challenge level in the built-in editor. Press <kbd>Check</kbd> and your program's output is compared with the expected result.</p></div>
  <div><h4>3 · Build</h4><p>From Module 20 you build real Spring Boot services in GitHub Codespaces, ending with a production-grade capstone.</p></div>
</section>
<section class="curriculum">{''.join(cards)}</section>"""
    return page(COURSE["title"], body, root, "home", "", "", "home")


def build_practice_index(counts):
    root = "../"
    rows = []
    for m in COURSE["modules"]:
        s = slug(m["n"])
        c = counts.get(m["n"], 0)
        what = f"{c} exercises" if m["kind"] == "core" else f"{c} projects"
        rows.append(f'<li class="mod-row" data-module="{m["n"]}" data-total="{c}"><a class="mod-link" href="{s}.html"><span class="num">{m["n"]:02d}</span>'
                    f'<span class="t">{html.escape(m["title"])}</span></a><a class="mod-practice" href="{s}.html"><span class="bar"><i style="width:0%"></i></span><span class="cnt">{what}</span></a></li>')
    body = f"""<div class="module-head"><div class="eyebrow">Practice</div><h1>All exercises and projects</h1>
<p class="lead">Modules 1–19 run in your browser. Modules 20–28 are Spring Boot projects for GitHub Codespaces or your own machine.</p></div>
<ul class="mod-list wide">{''.join(rows)}</ul>
<div class="callout"><b>Your progress</b> is stored in this browser only. <button class="btn ghost small" id="exportProgress">Export progress</button>
<button class="btn ghost small" id="importProgress">Import progress</button> <button class="btn ghost small danger" id="resetProgress">Reset all progress</button></div>"""
    return page("Practice", body, root, "practice")


def build_playground():
    root = ""
    sample = '''import java.util.*;

public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java in your browser!");
        List<Integer> squares = new ArrayList<>();
        for (int i = 1; i <= 5; i++) squares.add(i * i);
        System.out.println("Squares: " + squares);
    }
}
'''
    body = f"""<div class="module-head"><div class="eyebrow">Playground</div><h1>Write and run any Java program</h1>
<p class="lead">Your code is compiled and run inside this browser tab by a real Java 21 runtime. The class with <code>main</code> must be called <code>Main</code>. The first run downloads the runtime (tens of megabytes), so it takes longer; later runs are fast.</p></div>
<div class="editor-shell playground">
  <div class="editor-bar"><span class="file-tab">Main.java</span><span class="spacer"></span>
    <button class="btn ghost small" id="pgShare" title="Copy a link containing this code">Copy share link</button>
    <button class="btn ghost small" id="pgReset">Reset</button>
    <button class="btn primary small" id="pgRun" title="Run (Ctrl+Enter)">▶ Run</button></div>
  <div class="editor tall" id="pgEditor"></div>
</div>
<div class="io-panel"><div class="io-title">Output <span class="io-status" id="runStatus"></span></div><pre class="console" id="output"></pre></div>
<textarea id="pgSample" hidden>{html.escape(sample)}</textarea>"""
    scripts = f'<script src="{root}static/js/editor.js" defer></script><script src="{root}static/js/runner.js" defer></script><script src="{root}static/js/playground.js" defer></script>'
    return page("Playground", body, root, "playground", "", scripts)


def build_appendix(md):
    root = ""
    if md:
        content = md_to_html(re.sub(r"\A\s*# .*\n", "", md, count=1))
    else:
        content = '<div class="callout warn">Export the <i>Appendix</i> tab from the course doc as Markdown into <code>content/lessons/</code> and rebuild.</div>'
    body = f'<div class="module-head"><div class="eyebrow">Reference</div><h1>Appendix: resources, glossary and mastery checklist</h1></div><article class="prose lesson">{content}</article>'
    return page("Appendix", body, root, "appendix", "", f'<script src="{root}static/js/checklist.js" defer></script>')


# ----------------------------------------------------------------------------- main

def main():
    verify = "--no-verify" not in sys.argv
    java = find_java() if verify else None
    if verify and not java:
        print("warning: no JDK 21+ found on PATH; using cached expected output")
    lessons = find_lessons()
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "lessons").mkdir(parents=True)
    (OUT / "practice").mkdir()
    shutil.copytree(ROOT / "static", OUT / "static")
    if (ROOT / "vendor").exists():
        shutil.copytree(ROOT / "vendor", OUT / "vendor")
    (OUT / ".nojekyll").write_text("")
    (OUT / "static" / "css" / "code.css").write_text(HtmlFormatter(style="github-dark").get_style_defs(".hl"), encoding="utf-8")

    all_problems, total = [], 0
    parsed = {}
    for m in COURSE["modules"]:
        folder = "exercises" if m["kind"] == "core" else "projects"
        parsed[m["n"]] = parse_items(CONTENT / folder / f"{slug(m['n'])}.txt")
        COUNTS[m["n"]] = len(parsed[m["n"]])
    counts = COUNTS
    for m in COURSE["modules"]:
        n, items = m["n"], parsed[m["n"]]
        if m["kind"] == "core":
            src = CONTENT / "exercises" / f"{slug(n)}.txt"
            digest = hashlib.sha256((src.read_bytes() if src.exists() else b"") + (ROOT / "tools" / "Verify.java").read_bytes()).hexdigest()
            expected, problems = verify_module(n, items, java, digest) if items else ({}, [])
            all_problems += problems
            (OUT / "practice" / f"{slug(n)}.html").write_text(build_practice(m, items, expected), encoding="utf-8")
            total += len(items)
        else:
            (OUT / "practice" / f"{slug(n)}.html").write_text(build_projects(m, items), encoding="utf-8")
    for m in COURSE["modules"]:
        (OUT / "lessons" / f"{slug(m['n'])}.html").write_text(build_lesson(m, lessons.get(m["n"]), counts), encoding="utf-8")
    (OUT / "index.html").write_text(build_home(lessons.get("start"), counts), encoding="utf-8")
    (OUT / "practice" / "index.html").write_text(build_practice_index(counts), encoding="utf-8")
    (OUT / "playground.html").write_text(build_playground(), encoding="utf-8")
    (OUT / "appendix.html").write_text(build_appendix(lessons.get("appendix")), encoding="utf-8")
    (OUT / "404.html").write_text(page("Not found", '<div class="module-head"><h1>Page not found</h1><p><a href="index.html">Back to the course</a></p></div>', ""), encoding="utf-8")

    found = sorted(k for k in lessons if isinstance(k, int))
    print(f"built {OUT.relative_to(ROOT)}/: {len(found)} lessons, {total} exercises, "
          f"{sum(c for n, c in counts.items() if module_by_n(n)['kind'] == 'spring')} projects")
    if all_problems:
        print("\nPROBLEMS:")
        for p in all_problems:
            print(" -", p)
        sys.exit(1)


if __name__ == "__main__":
    main()
