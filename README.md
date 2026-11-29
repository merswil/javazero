# Java: Zero to Backend Pro

A free, dark-themed course website that takes you from your first `println` to production Spring Boot backends.
It has 28 modules, 380 browser-runnable exercises (20 per core module, every one checked automatically against
its reference solution), 90 hands-on Spring project tasks, and a playground where you can write and run Java
right in the page.

The site is plain static HTML, CSS and JavaScript, so GitHub Pages hosts it for free.

## How code runs in the browser

The editor sends your code to [CheerpJ](https://cheerpj.com/), a full Java runtime compiled to WebAssembly
(a fast, low-level code format that browsers run) by Leaning Technologies. Your code is compiled and executed
inside your own browser tab; nothing is sent to a server. CheerpJ is free for non-commercial use with the
"Built with CheerpJ" credit that appears in the site footer. If you ever charge money for this site, or use it
inside a company, check their licensing page first.

To compile, the runner first tries the `javac` compiler inside the CheerpJ Java runtime. If that is not
available, it falls back to the Eclipse Compiler for Java (ECJ), which the deploy workflow downloads from
Maven Central into `vendor/ecj.jar` during each build.

The Spring modules (20–28) need a real machine with Maven, Docker and PostgreSQL, so their project pages
include an **Open in Codespaces** button. GitHub Codespaces is a cloud development environment with free
monthly hours on personal accounts. This repository's `.devcontainer/` sets up Java 25, Maven, Docker and the
VS Code Java and Spring extensions in it.

## Put it online in about ten minutes

1. **Create the repository.** On GitHub, create a new public repository, for example `javazero`.
2. **Set your repository name.** Open `content/course.json` and change `"github_repo"` from
   `YOUR-GITHUB-USERNAME/javazero` to your real `username/repository`. The Codespaces buttons use it.
3. **Push the code.** From this folder:
   ```bash
   git init -b main        # skip if the folder is already a git repository
   git add .
   git commit -m "Initial site"
   git remote add origin https://github.com/<username>/javazero.git
   git push -u origin main
   ```
4. **Turn on Pages.** In the repository, go to **Settings → Pages** and under **Build and deployment → Source**
   choose **GitHub Actions**.
5. **Wait for the build.** The **Actions** tab shows the "Deploy site to GitHub Pages" workflow. It installs Python and
   Java, downloads ECJ, rebuilds the site, verifies every exercise, and publishes. When it turns green, the site is at
   `https://<username>.github.io/javazero/`.
6. **Test the runner once.** Open the Playground and press **Run**. The first run downloads the Java runtime
   (tens of megabytes, cached afterwards), so it takes a while; later runs are much faster. If you see a
   compiler error that mentions `vendor/ecj.jar`, check that the workflow's ECJ download step succeeded.

Every later push to `main` rebuilds and redeploys the site automatically.

## Add the lesson text

The exercises and projects are already in this repository. The lesson text lives in the course document
(the Claude doc "Java: Zero to Backend Pro"). For each tab of that doc:

1. Export the tab as **Markdown**.
2. Save it in `content/lessons/`. The build matches files by name or first heading, so any of these work:
   `01-first-steps.md`, `m01.md`, or a file whose first heading contains "Module 1". Save the "Start here" tab
   as `start-here.md` and the Appendix as `appendix.md`.
3. Commit and push.

Until a lesson file exists, its page shows a short notice, and the module's exercises still work.

## Build and preview locally

You need Python 3 and a JDK 21 or newer (the build compiles and runs every exercise to verify it).

```bash
pip install markdown pygments
python3 build.py                 # writes the site to docs/
cd docs && python3 -m http.server 8000
```

Open `http://localhost:8000`. Add `?mock=1` to a practice or playground URL to try the interface with a fake runner
that skips downloading the Java runtime.

Useful build flags:

| Flag | What it does |
| --- | --- |
| `--no-verify` | Skip compiling and running exercises (fast preview of text changes) |
| `--force` | Re-verify every module even if its cached results in `content/expected/` match |

## Repository layout

| Path | Contents |
| --- | --- |
| `content/course.json` | Course title, parts, modules, and your GitHub repository name |
| `content/lessons/` | Lesson text in Markdown (exported from the course doc) |
| `content/exercises/mNN.txt` | 20 exercises per core module: task, starter code, solution, hint |
| `content/projects/mNN.txt` | Spring project tasks: steps, "done when" checklist, hint, reference solution |
| `content/expected/` | Verified expected outputs and cache hashes, written by the build |
| `static/` | CSS, JavaScript (editor, runner, practice, playground) and the favicon |
| `tools/Verify.java` | Compiles and runs exercises with the local JDK during the build |
| `tools/sync_samples.py` | Copies a verified output into an exercise's task text after you have reviewed it |
| `build.py` | Generates `docs/` |
| `.github/workflows/pages.yml` | Builds and deploys to GitHub Pages |
| `.devcontainer/` | The Codespaces environment for the Spring projects |
| `workspace/` | Where learners generate their Spring projects inside a Codespace |

## Writing more exercises

Each exercise in `content/exercises/mNN.txt` looks like this:

````text
### 21
title: Short title
level: beginner            (beginner, intermediate, advanced or challenge)
@@task
What to do, in Markdown, including a sample of the expected output:
```text
expected output
```
@@starter
public class Main { ... }   (the code the learner starts from; the class must be called Main)
@@solution
public class Main { ... }   (its output becomes the expected output)
@@hint
A nudge in Markdown.
````

Optional header lines: `broken: yes` (the starter intentionally doesn't compile), `refactor: yes` (the starter
already prints the right output and the task is to improve the code), and `sample: partial` (the task shows only part
of the output). The build fails if a solution doesn't run, if the sample in the task doesn't match the real output,
or if a starter already passes without being marked `refactor: yes`. Exercises must run on Java 21 and print the same
output every time.

## Progress and privacy

Learners' progress and code drafts are stored only in their own browser (localStorage). The **Export** and **Import**
buttons on the Practice page move progress between browsers. There are no accounts, cookies or analytics.
