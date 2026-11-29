# JavaZero: Java from Zero to Backend Pro

[![Deploy site to GitHub Pages](https://github.com/merswil/javazero/actions/workflows/pages.yml/badge.svg)](https://github.com/merswil/javazero/actions/workflows/pages.yml)

**Live site: https://merswil.github.io/javazero/**

JavaZero is a free, self-paced course that teaches Java from the very first line of code to the point where you can
design, build, test, secure and deploy a production backend with Spring Boot. It is built for someone who has never
programmed before, but it doesn't stop at the basics: the last third of the course covers what professional backend
developers actually do at work, from database transactions and security to containers, monitoring and architecture.

The course is practice-first. Every concept comes with code you write and run yourself, in a code editor right in the
web page, with nothing to install. You get instant feedback: press **Check** and the site tells you whether your
program's output is right, and if not, which line differs.

## Why this project exists

Most free Java material falls into one of two traps. Beginner tutorials stop at loops and classes and leave you unable
to build anything real, while backend tutorials assume you already know the language and its tools. Paid bootcamps fill
the gap, but cost money that many learners don't have.

JavaZero tries to be the single, free path from one end to the other. It follows the official documentation (the
[Java SE documentation](https://docs.oracle.com/en/java/javase/), [dev.java](https://dev.java/learn/) and the
[Spring reference guides](https://docs.spring.io/)) rather than outdated blog posts, targets current Java (21 and 25,
the long-term-support releases) and Spring Boot 4, and puts hands-on work ahead of reading.

## What's inside

| | |
| --- | --- |
| **28 modules** | Six parts, from your first program to a full marketplace backend |
| **380 exercises** | 20 per module for Modules 1–19, running in your browser, from beginner to challenge level |
| **90 project tasks** | Spring Boot projects for Modules 20–28, run in a free cloud development machine |
| **One growing app** | Modules 21–28 build the same application, *Bookstall*, step by step into a marketplace |
| **Playground** | Write any Java program, run it, and share it with a link |
| **Cost** | Free, with no account or sign-up |

Every exercise has starter code, a hint, and a full reference solution. Every solution in the course has been
compiled and run automatically, and its real output is what your code is checked against, so the expected answers are
never wrong.

## The curriculum

### Part I: Foundations

You learn what a program is, how Java turns source code into something the computer runs, and how to express logic.

| Module | Topic | What you practise |
| --- | --- | --- |
| 1 | Your first program and how Java runs | Printing and formatting output, fixing compiler errors, comments, your own methods, command-line arguments, standard output versus standard error |
| 2 | Variables, types, operators and strings | Primitive types, casting, integer overflow, floating-point surprises, string handling, parsing numbers from text, `StringBuilder`, bit flags |
| 3 | Control flow | `if`, `switch`, `while`, `for`, `do-while`, `break` and `continue`; classics like FizzBuzz, prime checks, Collatz steps and a number-to-words converter |
| 4 | Methods, arrays and recursion | Overloading, varargs, pass-by-value, sorting and searching, 2D arrays, recursion (Towers of Hanoi, permutations, flood fill), memoisation |

### Part II: Object-oriented Java

You learn to model the world with objects (bundles of data and the behaviour that belongs to it) and to design types
that are hard to misuse.

| Module | Topic | What you practise |
| --- | --- | --- |
| 5 | Classes, objects and encapsulation | Constructors, validation, `equals` and `hashCode`, immutable classes, defensive copies, static factories, builders, a bank with transfers |
| 6 | Inheritance, interfaces and polymorphism | Abstract classes, interfaces and default methods, the template method and strategy patterns, composition over inheritance, the Liskov substitution trap, a plugin system |
| 7 | Records, enums, sealed types and pattern matching | Modern Java data modelling: records, enums with behaviour, sealed interfaces, record patterns, `switch` with guards, an expression evaluator, a state machine |
| 8 | Exceptions and robust error handling | Checked and unchecked exceptions, `try-with-resources`, exception chaining, `Optional`, validation that collects all errors, retries and rollbacks |

### Part III: Core APIs

You learn the standard library that every Java program leans on.

| Module | Topic | What you practise |
| --- | --- | --- |
| 9 | Generics | Generic classes and methods, bounded types and wildcards (the PECS rule), type erasure, a generic cache, a typed event bus, a binary search tree |
| 10 | Collections and complexity | Lists, sets, maps, queues and their costs in Big-O notation (how running time grows with input size); LRU cache, top-K, interval merging, breadth-first search, topological sort |
| 11 | Lambdas, functional interfaces and Streams | Lambdas and method references, `filter`/`map`/`collect`, grouping and partitioning, `flatMap`, `reduce`, laziness, reports in a single pipeline |
| 12 | Text, regex, dates, times and money | Regular expressions, `java.time` (dates, time zones, daylight saving gaps), exact money with `BigDecimal`, VAT invoices, splitting bills without losing cents |
| 13 | Files, I/O, NIO.2 and the HTTP Client | Readers and writers, character encodings, paths and directory walks, CSV, Base64, URIs, building HTTP requests, zip files, a retrying fetcher |

### Part IV: Advanced Java

You learn what separates someone who writes Java from someone who understands it.

| Module | Topic | What you practise |
| --- | --- | --- |
| 14 | Concurrency and virtual threads | Threads, race conditions, `synchronized`, executors, `CompletableFuture`, virtual threads, latches, locks, semaphores, a rate limiter, fan-out with timeouts |
| 15 | The JVM: memory, GC, JIT and troubleshooting | How the Java Virtual Machine manages memory, garbage collection (GC) by simulation, memory leaks, class loading, reading GC logs, heap histograms and thread dumps |
| 16 | Build tools, modules, annotations and reflection | Custom annotations, reflection, dynamic proxies, a tiny test runner and a tiny dependency-injection container (how frameworks like Spring work inside), Maven concepts |
| 17 | Testing: JUnit, AssertJ, Mockito and TDD | Arrange-act-assert, boundary values, table-driven and property-based tests, stubs, mocks and fakes, test-driven development (TDD) katas, golden-master tests for legacy code |
| 18 | Professional code: clean code, SOLID, patterns | Naming and refactoring, the five SOLID design principles, the classic design patterns (strategy, decorator, adapter, command, state, composite…), Conventional Commits, merges |

### Part V: Backend with Spring

You learn databases, then build real web services with Spring Boot, the most widely used Java backend framework.
Module 19 still runs in the browser by simulating databases in memory; from Module 20 on you work in a full
development environment.

| Module | Topic | What you build |
| --- | --- | --- |
| 19 | Databases: SQL, JDBC, transactions and migrations | SQL injection and how to prevent it, joins, indexes, transactions and isolation levels, lost updates and optimistic locking, migrations, connection pools, the N+1 problem, keyset pagination, a tiny SQL engine |
| 20 | Spring core and Spring Boot 4 | Your first Boot app, dependency injection, typed configuration, profiles, Actuator, packaging a runnable jar |
| 21 | REST APIs with Spring MVC | The Bookstall books API: DTOs, validation, Problem Details errors, pagination, conditional requests with ETags, API versioning, OpenAPI documentation |
| 22 | Spring Data JPA and Hibernate | PostgreSQL in Docker, Flyway migrations, entities and repositories, transactions, relationships, finding and fixing N+1 queries, orders that reserve stock safely |
| 23 | Security with Spring Security 7 | Authentication and authorisation rules, users with hashed passwords, JWT tokens, ownership checks, CORS, login rate limiting, an OWASP Top 10 security review |
| 24 | Testing Spring apps and Testcontainers | Unit, web-slice and repository tests, integration tests against a real database in Docker, JSON contract tests, coverage, concurrency tests, a balanced test pyramid |
| 25 | Integrations: HTTP, resilience, caching, Kafka | Calling external APIs, retries and circuit breakers, caching, publishing and consuming events with Kafka, the transactional outbox, background jobs on virtual threads |
| 26 | Production: containers, observability, CI/CD | Container images, health probes, structured logs, metrics, distributed tracing, continuous integration and delivery (CI/CD) with GitHub Actions, a free deployment |
| 27 | Architecture: modular monoliths, DDD, microservices | Package by feature, Spring Modulith, domain-driven design (DDD) aggregates and value objects, hexagonal architecture, extracting a microservice, sagas, architecture decision records |

### Part VI: Capstone

| Module | Topic | What you build |
| --- | --- | --- |
| 28 | The Bookstall marketplace | A second-hand book marketplace: listings and full-text search, cart and checkout that never sells one copy twice, payments with signed webhooks, shipping lifecycle, reviews, notifications, security hardening, load testing, deployment, and a portfolio-ready README |

By the end you have a complete, deployed backend on your GitHub profile that shows employers you can handle the hard
parts: concurrency, data consistency, security, testing and operations.

## How learning works on the site

Each module has a **Lesson** tab, with the explanation, worked examples and links to the official documentation, and
a **Practice** tab (Modules 1–19) or **Projects** tab (Modules 20–28).

Exercises are graded in four levels, *Beginner*, *Intermediate*, *Advanced* and *Challenge*, so you can work through a
module in order or jump to the level that suits you. Some exercises ask you to write code from scratch, some to fix
broken code, and some to refactor working code into better code, because reading and improving existing code is most
of a real developer's job.

| Button | Shortcut | What it does |
| --- | --- | --- |
| **Run** | Ctrl+Enter | Compiles and runs your code and shows the output |
| **Check** | Ctrl+Shift+Enter | Compares your output with the expected output and shows the first line that differs |
| **Hint** | | A nudge without giving away the answer |
| **Solution** | | The reference solution, for when you're stuck or want to compare |
| **Reset** | | Puts the starter code back |

Code examples in the lessons have a **Try it** button that opens them in the Playground, so you can change them and see
what happens. The first time you press Run, the browser downloads the Java runtime, which takes a minute; after that it
is cached and fast.

The Spring projects have an **Open in Codespaces** button. [GitHub Codespaces](https://docs.github.com/en/codespaces)
gives you a cloud computer with VS Code in the browser, already set up with Java 25, Maven and Docker. Free personal
GitHub accounts get 120 core hours a month, about 60 hours on the default machine
([details](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)). You can also work on your
own computer with a JDK, Docker and an editor such as IntelliJ IDEA or VS Code.

Your progress and code drafts are saved only in your own browser. There are no accounts, cookies or analytics. Use
**Export** and **Import** on the [Practice page](https://merswil.github.io/javazero/practice/) to back up your progress
or move it to another computer.

## Quick links

| Page | Link |
| --- | --- |
| Home and course overview | https://merswil.github.io/javazero/ |
| Start with Module 1 | https://merswil.github.io/javazero/lessons/m01.html |
| All exercises | https://merswil.github.io/javazero/practice/ |
| Playground | https://merswil.github.io/javazero/playground.html |
| Appendix (reference tables and mastery checklist) | https://merswil.github.io/javazero/appendix.html |
| Open the course in Codespaces | https://codespaces.new/merswil/javazero?quickstart=1 |

## How it's built

The whole site is static (plain HTML, CSS and JavaScript files with no server behind them), so it is hosted for free
on GitHub Pages. A Python script turns the course content (lessons in Markdown and exercises in simple text files) into
the site. Before every publish it compiles and runs all 380 reference solutions with a real JDK and refuses to publish
if any solution fails, or if any expected output shown in a task doesn't match what the code really prints.

Java runs in your browser through [CheerpJ](https://cheerpj.com/), a full Java runtime compiled to WebAssembly (a
fast, low-level code format that browsers run). Your code is compiled and executed inside your own browser tab and is
never sent to a server. The code editor is written from scratch with no external libraries, and the dark theme is the
only theme.

Maintainers, and anyone who wants to run their own copy or add exercises, should read
**[MAINTAINING.md](MAINTAINING.md)**: it covers publishing, logging in to GitHub from the terminal, adding the lesson
text, building locally, the repository layout, the exercise file format, and troubleshooting.

## Credits and licences

- In-browser Java: [CheerpJ](https://cheerpj.com/) by Leaning Technologies, free for non-commercial open-source
  projects that load it from the CheerpJ CDN (content delivery network) and show a "Built with CheerpJ" credit, which this
  site does in its footer and by keeping this repository public. See the [CheerpJ licensing page](https://cheerpj.com/licensing/).
- Fallback compiler: [Eclipse Compiler for Java (ECJ)](https://projects.eclipse.org/projects/eclipse.jdt), Eclipse
  Public License 2.0.
- Code highlighting at build time: [Pygments](https://pygments.org/). Markdown: [Python-Markdown](https://python-markdown.github.io/).
- Official references used throughout the course: the [Java SE documentation](https://docs.oracle.com/en/java/javase/),
  [dev.java](https://dev.java/learn/), the [Spring Boot reference](https://docs.spring.io/spring-boot/) and the
  [Spring Framework reference](https://docs.spring.io/spring-framework/reference/).

Created by [Mokete Merswil Akama](https://github.com/merswil).
