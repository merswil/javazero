# Java: Zero to Backend Pro

[![Deploy site to GitHub Pages](https://github.com/merswil/javazero/actions/workflows/pages.yml/badge.svg)](https://github.com/merswil/javazero/actions/workflows/pages.yml)

**Live site: https://merswil.github.io/javazero/**

A free, dark-themed course website that takes you from your first `println` to building production backends with
Spring Boot. Everything runs in the browser except the Spring projects, which run in a free cloud development
machine.

| | |
| --- | --- |
| **Modules** | 28, in six parts: foundations, object-oriented Java, core APIs, advanced Java, Spring backends, capstone |
| **Exercises** | 380 for Modules 1–19 (20 per module, from beginner to challenge), each with starter code, a hint and a full solution |
| **Spring projects** | 90 hands-on tasks for Modules 20–28 that build one app, the *Bookstall* marketplace, step by step |
| **Playground** | A page where you can write any Java program, run it, and share it with a link |
| **Cost** | Free to use and free to host |

## Quick links

| Page | Link |
| --- | --- |
| Home (course overview) | https://merswil.github.io/javazero/ |
| Module 1 lesson | https://merswil.github.io/javazero/lessons/m01.html |
| Practice (all exercises, progress export/import) | https://merswil.github.io/javazero/practice/ |
| Playground | https://merswil.github.io/javazero/playground.html |
| Appendix (reference tables, mastery checklist) | https://merswil.github.io/javazero/appendix.html |
| Open the repository in Codespaces | https://codespaces.new/merswil/javazero?quickstart=1 |
| Repository | https://github.com/merswil/javazero |
| Build and deploy runs | https://github.com/merswil/javazero/actions |
| Pages settings | https://github.com/merswil/javazero/settings/pages |

---

## For learners

### How to use the site

Each module has a **Lesson** tab (the explanation, with code examples) and a **Practice** tab (Modules 1–19) or
**Projects** tab (Modules 20–28). Read the lesson, then work through the exercises in order; the level filter at the
top of the exercise list lets you jump to *Beginner*, *Intermediate*, *Advanced* or *Challenge* exercises.

In an exercise, write your code in the editor and press:

| Button | Shortcut | What it does |
| --- | --- | --- |
| **Run** | Ctrl+Enter | Compiles and runs your code and shows the output |
| **Check** | Ctrl+Shift+Enter | Runs your code and compares the output with the expected output, line by line; on a mismatch it shows the first line that differs |
| **Hint** | | Shows a nudge without giving away the answer |
| **Solution** | | Shows the reference solution (try first!) |
| **Reset** | | Puts the starter code back |

The editor also supports Tab and Shift+Tab to indent and unindent, automatic indentation, bracket and quote pairing,
and Ctrl+/ to comment a line out. Any code block in a lesson that has a `main` method gets a **Try it** button that
opens it in the Playground.

The **first** time you press Run, your browser downloads the Java runtime (tens of megabytes), so it can take a minute.
The browser caches it, so later runs start much faster.

### How code runs in your browser

The site uses [CheerpJ](https://cheerpj.com/), a complete Java runtime compiled to WebAssembly (a fast, low-level code
format that every modern browser can run), made by Leaning Technologies. Your code is compiled and executed inside your
own browser tab, and nothing you write is sent to a server. The exercises target Java 21.

To compile your code, the runner first tries the `javac` compiler inside the CheerpJ runtime. If that isn't available,
it uses the Eclipse Compiler for Java (ECJ), which is shipped with the site.

### The Spring projects (Modules 20–28)

Spring Boot apps need a real computer with Maven (Java's build tool), Docker (which runs databases and other services
in containers) and a database, so these modules are project tasks rather than in-browser exercises. Each project page
has an **Open in Codespaces** button.

[GitHub Codespaces](https://docs.github.com/en/codespaces) gives you a cloud computer with VS Code in your browser.
Free personal GitHub accounts get 120 core hours a month (about 60 hours on the default 2-core machine) and 15 GB of
storage; see [GitHub's Codespaces billing page](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)
for the current allowance, and **stop your codespace when you finish** so it doesn't use up your hours. This repository's
`.devcontainer/` folder sets the codespace up with Java 25, Maven, Docker, Python and the VS Code Java and Spring
extensions. Generate your projects inside the `workspace/` folder.

You can also work on your own computer: install a JDK 25 (for example from [Adoptium](https://adoptium.net/)), Docker,
and an editor such as IntelliJ IDEA or VS Code.

### Your progress and privacy

Your progress (which exercises you have solved, which projects you have ticked off) and your code drafts are stored only
in your own browser, using localStorage (a small storage area each website gets inside your browser). There are no
accounts, cookies or analytics. Clearing your browser data erases your progress, so use the **Export** button on the
[Practice page](https://merswil.github.io/javazero/practice/) to download a backup file, and **Import** to load it into
another browser or computer.

---

## For the site owner

### How the site is built and published

The site is static: plain HTML, CSS and JavaScript files with no server code, which is why GitHub Pages can host it for
free. You never edit the HTML by hand. The script `build.py` reads the course content from `content/`, checks every
exercise, and writes the finished site into `docs/`.

You don't need to run the build yourself. Every push to the `main` branch starts the GitHub Actions workflow in
`.github/workflows/pages.yml` (GitHub Actions runs scripts on GitHub's own servers). The workflow:

1. installs Java 21 and Python, plus the Python packages `markdown` and `pygments`;
2. downloads ECJ from Maven Central into `vendor/ecj.jar`
   ([ecj-3.38.0.jar](https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.38.0/ecj-3.38.0.jar));
3. runs `python3 build.py`, which builds the site and verifies the exercises;
4. publishes `docs/` to https://merswil.github.io/javazero/.

A run takes a few minutes. Watch it at https://github.com/merswil/javazero/actions; the badge at the top of this README
turns green when the latest deploy succeeded.

### First-time setup (already done for this repository)

These are the steps used to put the site online, kept here in case you ever need to redo them, for example in a new
repository.

1. **Create a public repository** on GitHub named `javazero` (free Pages hosting needs a public repository on a free
   account).
2. **Set the repository name** in `content/course.json`:
   ```json
   "github_repo": "merswil/javazero",
   ```
   The Codespaces buttons are built from it.
3. **Push the code:**
   ```bash
   git remote add origin https://github.com/merswil/javazero.git
   git push -u origin main
   ```
4. **Turn on Pages:** open https://github.com/merswil/javazero/settings/pages and under **Build and deployment →
   Source** choose **GitHub Actions**. (The **Settings → Pages** item in your *account* settings is a different page that
   only manages custom domains.)
5. **Run the workflow:** if the first run failed because Pages wasn't on yet, open
   https://github.com/merswil/javazero/actions/workflows/pages.yml, click **Run workflow**, and confirm.
6. **Test the runner:** open the [Playground](https://merswil.github.io/javazero/playground.html) and press **Run**.

### Making changes

Edit the files, then commit and push from the repository folder:

```bash
git add -A
git commit -m "Describe what you changed"
git push
```

The site rebuilds and updates by itself a few minutes later.

### Logging in to GitHub from the terminal

GitHub doesn't accept your account password for `git push`. You need a **personal access token** (a long password-like
key that you create on GitHub and can delete at any time):

1. Go to https://github.com/settings/tokens and choose **Generate new token → Generate new token (classic)**.
2. Give it a name and an expiry date, tick the **repo** and **workflow** scopes, and generate it. The **workflow** scope is
   required because this repository contains a workflow file; without it, pushes are rejected with
   *"refusing to allow a Personal Access Token to create or update workflow … without `workflow` scope"*.
3. Copy the token (it starts with `ghp_`; GitHub shows it only once) and save it for git:
   ```bash
   git config --global credential.helper store
   read -rp "Paste token: " T
   printf "protocol=https\nhost=github.com\nusername=merswil\npassword=%s\n\n" "$T" | git credential approve; unset T; clear
   ```
   Paste with **Ctrl+Shift+V** in a Linux terminal.

To replace a saved token, first make git forget it with
`printf "protocol=https\nhost=github.com\n\n" | git credential reject`, then repeat step 3.

**Never paste a token into a chat, an issue, a commit or this README.** If one ever leaks, delete it at
https://github.com/settings/tokens straight away and create a new one. GitHub's documentation on tokens is at
https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens.

### Adding the lesson text

The exercises and projects are already in this repository. The lesson text comes from the course document
"Java: Zero to Backend Pro", a Claude doc (private to its owner). For each tab of the doc:

1. Export the tab as **Markdown**.
2. Save it in `content/lessons/`. The build matches lesson files to modules by file name or by the first heading, so any
   of these work: `01-first-steps.md`, `m01.md`, or a file whose first heading contains "Module 1". Save the
   "Start here" tab as `start-here.md` (it appears on the home page) and the Appendix tab as `appendix.md`.
3. Commit and push.

Until a module's lesson file exists, its Lesson page shows a short notice; the module's exercises and projects work
either way.

### Building and previewing on your own computer

You need Python 3 and a JDK 21 or newer, because the build compiles and runs every exercise to check it.

```bash
pip install markdown pygments
python3 build.py
cd docs && python3 -m http.server 8000
```

Then open http://localhost:8000. Add `?mock=1` to a practice or playground address (for example
http://localhost:8000/playground.html?mock=1) to test the page with a fake runner that skips downloading the Java runtime.

| Build flag | What it does |
| --- | --- |
| `--no-verify` | Skips compiling and running the exercises, for a fast preview of text changes |
| `--force` | Re-checks every module, even ones whose cached results in `content/expected/` are still valid |

The `docs/` and `vendor/` folders are listed in `.gitignore`, so your local build is never committed; GitHub Actions
builds its own copy.

### Repository layout

| Path | Contents |
| --- | --- |
| `content/course.json` | Course title, tagline, parts, the list of modules, and the GitHub repository name |
| `content/lessons/` | Lesson text in Markdown, exported from the course doc |
| `content/exercises/m01.txt` … `m19.txt` | 20 exercises per core module: task, starter code, solution, hint |
| `content/projects/m20.txt` … `m28.txt` | Spring project tasks: steps, "done when" checklist, hint, reference solution |
| `content/expected/` | Verified expected outputs and cache hashes, written by the build (commit these) |
| `static/css/site.css` | The dark theme |
| `static/js/editor.js` | The code editor (no external libraries) |
| `static/js/runner.js` | Loads CheerpJ, compiles and runs code in the browser |
| `static/js/practice.js`, `playground.js`, `projects.js`, `checklist.js`, `common.js` | Page behaviour, progress tracking, sharing |
| `tools/Verify.java` | Compiles and runs exercises with your local JDK during the build |
| `tools/sync_samples.py` | Copies a verified output into an exercise's task text, after you have reviewed the difference |
| `build.py` | Generates the site into `docs/` |
| `.github/workflows/pages.yml` | Builds and deploys the site to GitHub Pages |
| `.devcontainer/devcontainer.json` | The Codespaces environment for the Spring projects |
| `workspace/` | Where learners generate their Spring projects inside a codespace |

### Writing more exercises

Exercises live in `content/exercises/mNN.txt`, where `NN` is the module number. Each one looks like this:

````text
### 21
title: Short title
level: beginner
@@task
What to do, in Markdown, including a sample of the expected output:
```text
expected output
```
@@starter
public class Main {
    public static void main(String[] args) {
        // the code the learner starts from
    }
}
@@solution
public class Main {
    public static void main(String[] args) {
        System.out.println("expected output");
    }
}
@@hint
A nudge in Markdown.
````

The rules:

- The id after `###` is lowercase letters, digits or hyphens. Header lines (`title`, `level` and the optional flags)
  come before the first `@@` section.
- `level` is one of `beginner`, `intermediate`, `advanced` or `challenge`.
- The public class must be called `Main`, the code must run on Java 21, and it must print exactly the same output every
  time (no random numbers without a fixed seed, no current dates or times, no unordered `HashMap` printing).
- The solution's output becomes the expected output that **Check** compares against.

Optional header lines:

| Flag | Meaning |
| --- | --- |
| `broken: yes` | The starter intentionally doesn't compile (for example, a "fix the compiler errors" exercise) |
| `refactor: yes` | The starter already prints the right output, and the task is to improve the code |
| `sample: partial` | The sample in the task shows only part of the output |

The build stops with a list of problems if a solution doesn't compile or run, if the sample in the task doesn't match
the solution's real output, or if a starter already passes without being marked `refactor: yes`. When a sample is
wrong, check the difference and then copy the real output in with `python3 tools/sync_samples.py m05 21`.

Spring project tasks in `content/projects/mNN.txt` use the same layout, with the sections `@@task`, `@@steps`,
`@@accept` (a checklist written as `- [ ] item`), `@@hint` and `@@solution`. They aren't run by the build.

### Troubleshooting

| Problem | Fix |
| --- | --- |
| `git push` says *"refusing to allow a Personal Access Token … without `workflow` scope"* | Create a token with the **workflow** scope ticked and save it as described in [Logging in](#logging-in-to-github-from-the-terminal) |
| `git push` says *"Invalid username or token"* | The token was pasted wrongly or has expired. Save it again with the `read` method above |
| The Actions run fails at **configure-pages** or **deploy** | Pages isn't switched on: set **Source** to **GitHub Actions** at https://github.com/merswil/javazero/settings/pages, then re-run the workflow |
| The Actions run fails at **Build and verify every exercise** | Open the step's log: it lists each failing exercise and the reason. Fix the exercise file and push again |
| The site shows a 404 page | Wait a few minutes after the first green run, and check that you are using https://merswil.github.io/javazero/ (with `/javazero/` at the end) |
| **Run** stays on "loading" for a long time | The first run downloads the Java runtime. Wait a minute, check your internet connection, and reload the page if it times out |
| The runner says the compiler couldn't be loaded and mentions `vendor/ecj.jar` | The ECJ download step in the workflow failed. Re-run the workflow and check that step's log |
| Codespaces buttons open the wrong repository | Check `"github_repo"` in `content/course.json` |

## Credits and licences

- In-browser Java: [CheerpJ](https://cheerpj.com/) by Leaning Technologies, free for non-commercial open-source
  projects that load it from the CheerpJ CDN (content delivery network) and show a "Built with CheerpJ" credit, which this
  site does in its footer and by keeping this repository public. If you ever charge for this site or use it inside a company,
  read the [CheerpJ licensing page](https://cheerpj.com/licensing/) first.
- Fallback compiler: [Eclipse Compiler for Java (ECJ)](https://projects.eclipse.org/projects/eclipse.jdt), Eclipse
  Public License 2.0.
- Code highlighting at build time: [Pygments](https://pygments.org/). Markdown: [Python-Markdown](https://python-markdown.github.io/).
- Official references used throughout the course: the [Java SE documentation](https://docs.oracle.com/en/java/javase/),
  [dev.java](https://dev.java/learn/), the [Spring Boot reference](https://docs.spring.io/spring-boot/) and the
  [Spring Framework reference](https://docs.spring.io/spring-framework/reference/).
