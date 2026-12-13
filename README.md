<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" width="96" height="96" alt="">
  </picture>
</p>

<h1 align="center">fermata</h1>

<p align="center"><b>Click through every screen before your agent writes the code.</b></p>

<p align="center">Ask your coding agent for an app or a change. With fermata it draws the screens first, as a screen spec (화면설계서) you can click, with every case, and stops. It builds when you tell it to.</p>

<p align="center">A draft took 81 seconds of agent time and $0.45 at the median of 10 recorded runs with Claude Sonnet 5.5. <a href="#measured">How it was measured</a></p>

<p align="center">
  <a href="https://withusincom.github.io/fermata/examples/book-club-en/">Live example</a> · <a href="https://withusincom.github.io/fermata/">Homepage</a> · <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Agent_Skill-1b1b1b" alt="Agent Skill">
  <img src="https://img.shields.io/badge/tested_with-Claude_Code-1b1b1b" alt="Tested with Claude Code">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-1b1b1b" alt="License: Apache-2.0"></a>
</p>

<p align="center">
  <a href="#why">Why</a> · <a href="#draft-first">Draft first</a> · <a href="#how-it-works">How it works</a> · <a href="#install">Install</a> · <a href="#works-with">Works with</a> · <a href="#use">Use</a> · <a href="#existing-apps">Existing apps</a> · <a href="#what-you-get">What you get</a> · <a href="#measured">Measured</a> · <a href="#checks">Checks</a> · <a href="#troubleshooting">Troubleshooting</a> · <a href="#privacy">Privacy</a> · <a href="#try-it-without-installing">Try it</a> · <a href="#contributing">Contributing</a> · <a href="#license">License</a>
</p>

![Asking "Lock the login after 5 wrong passwords": the agent asks one question, then draws the login screen as a draft before writing any app code. The draft is switched to its Locked state, the parts that change are outlined in color, and the reply is "Looks right. Build it."](docs/images/loop-en.gif)

```sh
npx skills add withusincom/fermata
```

Then ask your agent as you always do, for example `Lock the login after 5 wrong passwords`. It drafts the change first. Requirements, the Claude Code plugin and other ways to install are [below](#install).

## Why

Vibe coding lets more people build apps than ever. But when AI does the building, it's easy to lose your way.

fermata, named for the musical pause, doesn't build a whole app from one sentence. It writes the spec one step at a time and stops, so you click through it and say what's missing. Each screen gets every case: success, failure, empty, loading and the way back. What's unclear, it asks first.

## Draft first

Ask your agent to build or change something, and fermata drafts it first: the screens the change touches, with every case, as a spec you can click. It stops there. Say what's missing, or tell it to build; it then builds what the draft says and tells you where the result differs from the draft.

![The draft of "Lock the login after 5 wrong passwords": the login screen in its locked state, the parts that change outlined in color, and each planned change written beside today's behavior](docs/images/draft-first-en.png)

This draft is in [`examples/seat-booking-en`](examples/seat-booking-en/fermata/index.html): the parts that change are in color, each beside what the app does today.

- For an app that already exists, it writes only the parts of the screens the change touches: what the app has today as it is, and the part that changes as it will be, marked Planned and shown in color in the spec. The rest of each screen only keeps its place, as a gray dashed box.
- It looks for the screen where someone runs or controls the work. Only if you say there is none does it show the spec alone, without a wireframe.
- It skips the draft for refactoring and tests, for a label or value you change from A to B (a limit from 3 to 5), or when you tell it to. If the project already has a spec, it brings the spec up to date after such a change.
- A change to colors or fonts alone can't be shown in a grayscale spec: it tells you in words what it will change and waits for your OK.

Agents load a skill when they judge it fits, so a draft can be missed. To have it every time, add this line to your project's `CLAUDE.md` or `AGENTS.md`:

```text
Before writing or changing code or design that changes what people see or do, use the fermata skill to show a draft first and wait for my OK.
```

## How it works

fermata is an agent skill. You talk to your coding agent; it writes the spec into your project in three stages and stops after each one, so you can click through it and say what's missing.

1. **Main features.** It reads what your project already says about itself and proposes the main features and entry pages (onboarding, sign-up, login, home…). What's unclear, it asks before writing instead of guessing, each question with a recommended answer. In agents with a question tool (Claude Code), you answer by picking a choice; a question you leave unanswered takes the recommended answer.
2. **A rough clickable flow.** Entry pages → feature flows → rough screens that link to each other. You can click from the first screen to every other one.
3. **Detail one feature at a time.** Each number becomes a row of a functional spec: what it does, its precondition, rules, data, and every case (success, failure, cancel, network error, exception). Messages are written once, and states such as empty and loading can be switched.

<img src="docs/images/demo-en.gif" width="640" alt="Clicking through the book club example: switching the loading and failed states, searching, then pressing Join to reach the next screen">

## Install

Requirements:

- Node.js 22.20 or later for the Skills CLI (`npx skills`). The Claude Code and Codex plugins do not need it.
- Node 18 or later for the scripts
- Chrome, Chromium, Edge or Brave for `look.mjs` and `export.mjs` (or set `FERMATA_BROWSER` to the browser's program)

```sh
npx skills add withusincom/fermata
```

This uses the [Skills CLI](https://skills.sh). Run it in your project: it asks which agents to set up and installs fermata for that project (for Claude Code, into `.claude/skills/fermata`). Add `-g` to install it once for all your projects, under `~/.agents/skills`. To update or remove it:

```sh
npx skills update fermata
npx skills remove fermata
```

For a copy installed with `-g`, add `-g` to these too.

Without the Skills CLI, copy this repository's [`skills/fermata`](skills/fermata) folder into your project's `.claude/skills/` (Claude Code) or `.agents/skills/` (Codex, Cursor, Gemini CLI, OpenCode and others).

### Claude Code plugin

In Claude Code 2.1.275 or later, type:

```
/plugin install fermata --marketplace withusincom/fermata
```

On an older version, type `/plugin marketplace add withusincom/fermata`, then `/plugin install fermata@fermata`. This repository is its own plugin marketplace. The plugin holds the one skill and no hooks, installs for all your projects, and lists the skill as `fermata:fermata`. To update or remove it, from a terminal:

```sh
claude plugin update fermata@fermata
claude plugin uninstall fermata@fermata
```

### Codex plugin

From a terminal:

```sh
codex plugin marketplace add withusincom/fermata
codex plugin add fermata@fermata
```

This repository is also a Codex plugin marketplace. The plugin installs for all your projects and lists the skill as `fermata:fermata`. To update or remove it:

```sh
codex plugin marketplace upgrade fermata
codex plugin remove fermata@fermata
```

Install fermata one way only. With a plugin and a copy in `.claude/skills` or `.agents/skills` together, the agent is offered the same skill twice.

## Works with

fermata is a plain `SKILL.md` plus five scripts, with no hooks, so agents that read Agent Skills can load it.

| Agent | | Notes |
| --- | --- | --- |
| Claude Code | Tested | Asks its questions in the question tool; you pick a choice. |
| Codex | Tested | In Codex CLI 0.163: a draft of a change, and a new app's feature list and flow. For the new app it asked its questions in chat; for the draft it asked none. Its sandbox stops the screen checks: see [Troubleshooting](#troubleshooting). It can't wait for the page in the background: after you write in the page's chat box, tell it "read the page notes" to get the answer. |
| Other agents that read Agent Skills | Not tested | They can load it. The Skills CLI installs to OpenCode, Claude Code, Codex, Cursor and 75 more. |

## Use

Ask your agent in your own words, in English or Korean:

| English | 한국어 |
| --- | --- |
| Make a screen spec for my book club app | 북클럽 앱 화면설계서 만들어줘 |
| Looks good, go ahead | 좋아, 이대로 만들어줘 |
| Detail the join feature | 모임 가입 자세히 |
| Look at the join screens and test them | 모임 가입 화면 보고 시험해줘 |
| Add a screen for leaving a club | 모임 나가기 화면 추가해줘 |
| Make a screen spec of this app (one you've already built) | 이 앱 화면설계서 만들어줘 (이미 만든 앱) |
| Lock the login after 5 wrong passwords (fermata drafts it first) | 로그인 5번 틀리면 잠가줘 (시안부터 그립니다) |
| Looks good, build it (after the draft) | 좋아, 만들어줘 (시안을 본 뒤) |

## Existing apps

For an app you've already built, say "Make a screen spec of this app". fermata maps the screens from the code and stops; once you confirm the map, it writes a skeleton of every screen, its main blocks as gray dashed boxes. Then it writes out in detail only the features you ask for, one at a time.

- Along with the code, it reads your project's AI work records, such as plans, design docs and test screenshots. Where a record and the code differ, or something is unclear, it asks, at each stage: about the app as a whole before it writes, about one screen on the page.
- Each screen names its source files, and each item and outcome the place in the code it comes from; the page shows them when you point at them. Each screen says whether it was compared with the running app (Checked in the app) or read from the code (From code only).
- From the rough flow on, it serves the spec at a local address and runs your app beside it (`serve.mjs`). A question about a screen is written on the part it is about, with choices: you pick one on the page, or write your own answer, and send it. Spec | Live above the device shows the running app at that screen's address.
- A change you want is written beside today's behavior as Planned. What the code can't tell is a To confirm question on the part it is about: that part's number carries a small "?", or a "!" when it must be answered before building (money, deletion, rights, what others see, the law), until you answer it in its description.
- Accuracy: `check.mjs` matches every message against the code word for word, and reports an error when a note (`.md`) is cited as evidence. `look.mjs --app` shoots the running app's screen beside the spec's.
- It doesn't change your app's code while writing the spec; it changes code only after you've seen a draft and told it to build. It signs in to screens behind a login only with a test account, the project's or one you give it; without one, those screens are from code only.

## What you get

```
fermata/
  index.html   the spec; open it by double-click
  context.md   app-wide notes: who uses it, tone, terms, decisions, open questions
  flows.js     entry pages, their features, each feature's screens and status
  screens/     one file per screen: S-01.js, S-02.js, …, and the shared rules
  runtime/     fermata.js and fermata.css, copied from the skill
```

![The book-club example: entry page tabs, features, and the current screen between cards of the screens before and after it on top; the wireframe with numbered badges and its description table below](docs/images/spec-page-en.png)

The page shows, from the top:

- the entry pages, as tabs; the first, Shared, holds the shared rules: what many parts do alike, a rule a number
- the features of the selected entry page, and under them the selected feature's goal in one line
- the current screen, between cards of the screens before and after it in the selected feature; each card shows a small preview and the part you press to move between the two
- below that, the wireframe with numbered badges and the description table; when a screen has states, buttons above the device switch between them
- above the table, the screen's own block, laid out as a number's: what it does, its precondition, where it is entered from, and what happens as it opens (when the precondition isn't true: opened without logging in, say), with a Test line; its id is dashed until that is written
- in the table, each number reads as a row of a functional spec, as one block: its number, name and kind on the first line, which stays in view while you scroll through the block; under it, what it does, precondition, default state, rules, data and system processing, then its outcomes case by case (success, failure, cancel, network error, exception), each with a Test line on how to try it, then To confirm, and an example last
- a number drawn as a dashed open circle, on the screen and in the table, has a description that isn't complete yet: a field, a case or what its kind needs is missing
- a number with a question still open carries a small "?", or a "!" when the question must be answered before building (a question about the whole screen marks its id); you answer it in that number's description
- in the table, a text changes in place when you click it, and a To confirm question takes your answer. Send them from the page and your agent writes them into the spec; on a page opened as a file, copy them and paste them to your agent
- pressing a number, or the screen's id, opens a small chat box at the bottom of the window: ask your agent about that part, or say what to change, and its answer shows in the box. Turn on + above the device and press something on the wireframe with no number: it gets the next number, you say what it does, and your agent writes its description. On a page opened as a file, the box copies what you write for you to paste

It opens by double-click: no server, no internet. `#S-04` at the end of the address opens that screen, so a reload or a shared link keeps it.

## Measured

Recorded with Claude Sonnet 5.5. The first four rows are from December 7–9, 2026: three on a small web app, the seat booking app in `examples/seat-booking` (21 files), and one on a new app. The last row is from December 12, on a larger app: [umami](https://github.com/umami-software/umami) at commit `71b7be5` (2,204 files, 64 of them pages). Time is the agent's working time for one request; cost is what the Agent SDK reported.

| | Runs | Time | Cost |
| --- | --- | --- | --- |
| A draft of a change | 10, of 6 changes | median 81 s (38 s to 2 min 16 s) | median $0.45 ($0.28 to $0.61) |
| Building what the draft says | 3 | 30 s, 44 s, 55 s | $0.15, $0.57, $0.48 |
| The spec in `examples/seat-booking`: map, skeleton, one drafted change, one feature in detail | 4 requests | 5 min 17 s in all | $1.87 in all |
| A new app from one sentence: three stages, then the first feature built | 4 requests | 3 min 59 s in all | $1.81 in all |
| A draft of a change in a larger app, from its code alone: the app wasn't installed or run | 3, of 2 changes | 53 s, 58 s, 64 s | $0.44, $0.43, $0.52 |

The spec in `examples/seat-booking` is the one these requests wrote. Since then the test account's address was changed, and the screens of the detailed feature (S-03 to S-06) were brought to the current format by hand: each part's description, preconditions and the cases it can't have, with a few cases added or sorted again; and the shared rules (S-07) and what My bookings does when opened without logging in were written from the code. The runtime files in it are kept at the current release. `examples/seat-booking-en` is its translation. The requests were made in Korean.

Limits:

- One small app, one larger app for drafts only, and one model. Most requests ran once.
- The test harness answered fermata's questions at once with the recommended choices (0 to 4 questions per draft) and answered permission prompts itself, so the times leave out your reading and answering.
- On first use in Claude Code's default permission mode, with nothing allowed ahead of time, a draft in the small app asked for permission 9 times in one run and 7 in another: to run the skill's scripts (4 and 2 times), to write or change a file (5 and 4 times), and once to run an inline Python script that changed a file. With edits allowed for the session and "Yes, and don't ask again" chosen for each script, both runs would have asked 4 times.
- The skill changed between these runs, before this release.
- In the larger app the three drafts fell within the small app's range of time and cost: a draft reads only what its request touches. They were written from the code alone, with the app not installed or run, so nothing was compared with the running app. Each drew one screen and passed the check; a closer look found two cited line numbers up to 5 lines off in one draft, and a state that looked the same as the normal one in another.
- In a project with no screens (a small command-line tool, 4 runs), asked to add a flag, the agent made the change and wrote no spec.
- The run records are not in this repository.

## Checks

The agent runs `check.mjs` and `look.mjs` itself. To run them yourself, from your project root:

```sh
node .claude/skills/fermata/scripts/check.mjs fermata
node .claude/skills/fermata/scripts/look.mjs fermata --feature "Join a club"
node .claude/skills/fermata/scripts/look.mjs fermata --app http://localhost:5173
```

Use the folder fermata was installed in: `.claude/skills/fermata` in a project, or `~/.agents/skills/fermata` after `-g`. As a Claude Code plugin it is `~/.claude/plugins/cache/fermata/fermata/<version>/skills/fermata`, and as a Codex plugin `~/.codex/plugins/cache/fermata/fermata/<version>/skills/fermata`: folders named after the version, so it is simpler to ask the agent to run the command.

- `check.mjs` checks `index.html`, the runtime version, every screen (fields, numbers, outcomes, states) and `flows.js`, and exits with 1 when it finds errors. For an existing app, it also checks that every cited file and line exists and that each message is in the code word for word near the line cited.
- `look.mjs` takes one image per screen and state into `fermata/.look/` (`--feature "name"` or `--screens S-01,S-02`; all screens by default). The agent looks at every image and reports what it sees, screen by screen; you pick what to fix. `.look/` can be deleted at any time. With `--app http://localhost:5173`, it shoots only each screen's default state from the spec, and also each existing screen in your running app, the whole page at the device's width, into `fermata/.look/app/`, to compare with the spec; `--sign-in "/login" --press "…"` signs in there first, with the test account it is given.

`node .claude/skills/fermata/scripts/export.mjs fermata` writes the spec as one PDF, `fermata/export/<title>.pdf`: a cover, then each screen's picture beside its table (above it for a desktop screen). It also writes each screen and state as an SVG in `fermata/export/svg/`, made of shapes and text, so you can drag it into a Figma or Penpot window and edit it there. Add `--pdf` or `--svg` to make only one of them, or `--feature "name"` or `--screens S-01,S-02` to export some screens; the PDF is then named `<title> - <the feature or the screens>.pdf`.

The runtime carries its version on its first line. When the agent works on an existing spec, it replaces `fermata/runtime/` with the skill's copy when the two differ.

## Troubleshooting

- **Claude Code asks before it runs each script**: in its default permission mode it asks the first time it runs each of the skill's scripts. Choose "Yes, and don't ask again" and it stops asking for that command in this project. To allow a script ahead of time, whatever its arguments, add a rule to `permissions.allow` in `.claude/settings.local.json`, with the script's path written the way your agent writes it, because a rule matches the command letter for letter: `"Bash(node /full/path/to/skills/fermata/scripts/check.mjs *)"`. Think before allowing `serve.mjs` or `look.mjs` like this: `serve.mjs --run` starts the command it is given, and `look.mjs --app` opens the address it is given.
- **`look.mjs` or `export.mjs` finds no browser** (exit code 3): set `FERMATA_BROWSER` to the browser's program, as in `FERMATA_BROWSER="/path/to/chrome"`.
- **Port 4747 is in use**: `serve.mjs` takes the next free port and prints the page's address; open that one.
- **`look.mjs --app` can't reach the app**: start the app first.
- **To stop the server**: run `node .claude/skills/fermata/scripts/serve.mjs --stop fermata`. A server started with `--background`, as the agent starts it, also stops on its own 30 minutes after the last page closes.
- **In Codex, `look.mjs` or `export.mjs` ends with `the browser was stopped (SIGABRT)`, or `serve.mjs` can't listen on 127.0.0.1**: Codex's sandbox blocks the browser and local ports (seen on macOS). Let Codex run the command outside the sandbox when it asks, or run it yourself in a terminal. The spec page still opens by double-click.

## Privacy

- fermata has no telemetry. (The Skills CLI that installs it collects anonymous usage data; set `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` to turn that off.)
- `check.mjs` and `init.mjs` don't use the network.
- The scripts run the screen files in `fermata/` to read them, and the spec page runs them in your browser too: treat a `fermata/` folder someone else made as you would their code.
- `look.mjs` and `export.mjs` start a browser on this computer. With `--app`, `look.mjs` also requests that address. With `--sign-in`, it types what you pass into that app's page; what you pass to `--press` shows in this computer's process list and in the agent's record, so use a test account only.
- `serve.mjs` listens on 127.0.0.1 only. It requests its own address, the `--app` address, and the servers for the folder that it noted in `fermata/.serve/`; with no such note (a server an earlier version started), it asks each of 127.0.0.1's ports 4747–4776 for `/__fermata/info`.

## Try it without installing

Open [`examples/book-club-en/index.html`](examples/book-club-en/index.html) from a clone or download of this repository. S-01 is detailed and has states; S-02 is a rough flow screen, with what happens when someone not in the club opens it; S-03 is not written yet and shows as a dashed card; S-04, under the Shared tab, holds the shared rules. The same example in Korean is in [`examples/book-club`](examples/book-club/index.html).

An app that already exists, with a drafted change: [`examples/seat-booking-en`](examples/seat-booking-en) holds a small seat booking app and, in its `fermata/` folder, the app's spec. Open [`examples/seat-booking-en/fermata/index.html`](examples/seat-booking-en/fermata/index.html): S-01 has the draft of "Lock the login after 5 wrong passwords", marked Planned, with a locked state to switch to. The same example in Korean is in [`examples/seat-booking`](examples/seat-booking/fermata/index.html).

Online: [withusincom.github.io/fermata/examples/book-club-en](https://withusincom.github.io/fermata/examples/book-club-en/) · [withusincom.github.io/fermata/examples/seat-booking-en/fermata](https://withusincom.github.io/fermata/examples/seat-booking-en/fermata/)

## Contributing

Bugs and ideas: [open an issue](https://github.com/withusincom/fermata/issues).

How to contribute: [CONTRIBUTING.md](CONTRIBUTING.md).

Security problems: report them privately, as [SECURITY.md](SECURITY.md) says.

Tests: `node --test` from the repository root, with Node 18.8 or later and nothing to install. With Chrome, Chromium, Edge or Brave, `FERMATA_TEST_BROWSER=1 node --test` runs the browser tests too.

## License

[Apache-2.0](LICENSE). Made by withusin.

The wireframe parts' sizes and grays follow Figma's [Simple Design System](https://github.com/figma/sds) (MIT).
