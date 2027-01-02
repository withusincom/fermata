<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" width="36" height="36" align="absmiddle" alt="">
  </picture>
  fermata
</h1>

<p align="center"><b>Click through every screen before your agent writes the code.</b></p>

<p align="center">
  <img src="docs/images/loop-en.gif" width="740" alt="Asking &quot;Lock the login after 5 wrong passwords&quot;: the agent asks one question, then draws the login screen as a draft before writing any app code. The draft is switched to its Locked state, the parts that change are outlined in color, and the reply is &quot;Looks right. Build it.&quot;">
</p>

<p align="center">
  <a href="https://withusincom.github.io/fermata/examples/seat-booking-en/fermata/#AUTH-01/locked">Try this draft</a> · <a href="https://withusincom.github.io/fermata/">Homepage</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">中文</a>
</p>

```sh
npx skills add withusincom/fermata
```

Then ask your agent as you always do, for example `Lock the login after 5 wrong passwords`. With fermata it draws the screens first, as a screen spec (화면설계서) you can click, with every case, and stops. The spec opens in your browser first, so you can watch each screen being drawn. It builds when you tell it to. Requirements, the Claude Code plugin and other ways to install are [below](#install).

A draft took 81 seconds of agent time and $0.45 at the median of 10 recorded runs with Claude Sonnet 5.5. [How it was measured](#measured)

fermata has no telemetry and no hooks: a plain `SKILL.md` plus six scripts. [Privacy](#privacy)

## How is it different from plan mode?

| | Before the code, you get | You check it by |
| --- | --- | --- |
| Plan mode | a plan in text | reading it |
| [Spec Kit](https://github.com/github/spec-kit) | a spec, a plan and tasks, in Markdown | reading them |
| fermata | the screens, with every case: failure, empty, loading | clicking through them |

A text plan also lists cases before the agent writes code, but its questions sit in chat and the plan disappears once the code is built. In a side-by-side test on `examples/seat-booking-en` (5 runs each, Claude Sonnet 5.5), asking for a text plan and using fermata surfaced the same median number of cases before coding (8–9 of 10), while fermata differed in what you check and what remains: it asked open product decisions in clickable choice dialogs (5/5 vs 0/5), gave a clickable wireframe with switchable states before writing code (5/5 — and all 5 built the cancel confirmation into the app instead of falling back to `window.confirm`, which 5/5 text-plan runs used), and left a checked `fermata/` spec linked to lines of code (5/5 vs 0/5). You can also pack that spec into one `.html` file or drag its vector SVGs into Figma. The trade-off is time and cost: on the multi-screen change, request to finished code took a median of 214 s and $1.06 with fermata against 46 s and $0.23 with a text plan. [Full numbers and limits](#measured)

fermata is for changes to what people see or do. For refactoring and tests it skips the draft.

## Why

Vibe coding lets more people build apps than ever. But when AI does the building, it's easy to lose your way.

fermata, named for the musical pause, doesn't build a whole app from one sentence. It writes the spec one step at a time and stops, so you click through it and say what's missing. Each screen gets every case: success, failure, empty, loading and the way back. What's unclear, it asks first.

## Draft first

Ask your agent to build or change something, and fermata drafts it first: the screens the change touches, with every case, as a spec you can click. It stops there. Say what's missing, or tell it to build; it then builds what the draft says and tells you where the result differs from the draft.

Your agent opens the spec in your browser with `serve.mjs --open` before it writes anything. With **Watch** on, you see it drawn live: a cursor goes to each part and types its text in. **Replay** (`▶`) plays it again at `0.5×`, `0.75×`, `1×`, `1.5×` or `2×`, on a spec you already had too, and after the server restarts.

![The draft of "Lock the login after 5 wrong passwords": the login screen in its locked state, under cards of the screens before and after it, the part that changes outlined in color, and each planned change written beside today's behavior](docs/images/draft-first-en.png)

This draft is in [`examples/seat-booking-en`](examples/seat-booking-en/fermata/index.html): the parts that change are in color, each beside what the app does today.

- For an app that already exists, it writes only the parts of the screens the change touches: what the app has today as it is, and the part that changes as it will be, marked Planned and shown in color in the spec. The rest of each screen only keeps its place, as a gray dashed box.
- It looks for the screen where someone runs or controls the work. Only if you say there is none does it show the spec alone, without a wireframe (`JOB-01`, `JOB-02`…).
- It skips the draft for refactoring and tests, for a label or value you change from A to B (a limit from 3 to 5), or when you tell it to. If the project already has a spec, it brings the spec up to date after such a change.
- A change to colors or fonts alone can't be shown in a grayscale spec: it tells you in words what it will change and waits for your OK.
- As it stops, it also shows in chat what changed: pictures of the part of each screen that changed, before and after, with what was added in green, changed in blue and removed in red, and under them the rules and cases of just those parts. In a terminal that can't show pictures, it draws them in text.
- Each change is a new version of the spec. The page marks what was added, changed and removed, and an earlier version opens as it was ([What you get](#what-you-get)).
- Confirm a draft and leave the building for later, and the spec marks it Confirmed · Unbuilt until it is built.

Agents load a skill when they judge it fits, so a draft can be missed. To have it every time, add this line to your project's `CLAUDE.md` or `AGENTS.md`:

```text
Before writing or changing code or design that changes what people see or do, use the fermata skill to show a draft first and wait for my OK.
```

## How it works

fermata is an agent skill. You talk to your coding agent; it writes the spec into your project in three stages and stops after each one, so you can click through it and say what's missing. Watch shows each stage as it is written, and **Flow** (`#/flow`) maps every screen so far, with a line for each move and a tag for each type of outcome (Success, Failure, Exception…).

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

fermata is a plain `SKILL.md` plus six scripts, with no hooks, so agents that read Agent Skills can load it.

| Agent | | Notes |
| --- | --- | --- |
| Claude Code | Tested | Asks its questions in the question tool; you pick a choice. |
| Codex | Tested | In Codex CLI 0.163: a draft of a change, and a new app's feature list and flow. For the new app it asked its questions in chat; for the draft it asked none. Its sandbox stops the screen checks: see [Troubleshooting](#troubleshooting). It can't wait for the page in the background: after you write in the page's chat box, tell it "read the page notes" to get the answer. |
| Other agents that read Agent Skills | Not tested | They can load it. The Skills CLI installs to OpenCode, Claude Code, Codex, Cursor and 75 more. |

## Use

Ask your agent in your own words. The spec page's labels and sentence layout support English, Korean and Simplified Chinese (`<html lang="zh">`):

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
| The draft is confirmed, build it later | 시안 확정, 구현은 나중에 |

## Existing apps

For an app you've already built, say "Make a screen spec of this app". fermata maps the screens from the code and stops; once you confirm the map, it writes a skeleton of every screen, its main blocks as gray dashed boxes. Then it writes out in detail only the features you ask for, one at a time.

- Along with the code, it reads your project's AI work records, such as plans, design docs and test screenshots. Where a record and the code differ, or something is unclear, it asks, at each stage: about the app as a whole before it writes, about one screen on the page.
- Each screen names its source files, and each item and outcome the place in the code it comes from; the page shows them when you point at them. Each screen says whether it was compared with the running app (Checked in the app) or read from the code (From code only).
- It serves the spec at a local address (`serve.mjs`) and, from the rough flow on, runs your app beside it. A question about a screen is written on the part it is about, with choices: you pick one on the page, or write your own answer, and send it. Spec | App above the device shows the running app at that screen's address.
- A change you want is written beside today's behavior as Planned, and what the code can't tell becomes a To confirm question on the part it is about.
- Accuracy: `check.mjs` matches every message against the code word for word, and reports an error when a note (`.md`) is cited as evidence. `look.mjs --app` shoots the running app's screen beside the spec's.
- It doesn't change your app's code while writing the spec; it changes code only after you've seen a draft and told it to build. It signs in to screens behind a login only with a test account, the project's or one you give it; without one, those screens are from code only.

## What you get

```
fermata/
  index.html   the spec; open it by double-click
  context.md   app-wide notes: who uses it, tone, terms, decisions, open questions
  flows.js     entry pages, their features, each feature's screens and status
  versions.js  the spec's earlier versions, once it has been changed
  screens/     one file per screen: AUTH-01.js, CLUB-01.js, …, and RULE-01.js, the shared rules
  runtime/     fermata.js and fermata.css, copied from the skill
```

![The book-club example: on top, the title and Flow, with Watch and Replay on the right; under them, the entry pages as folder tabs, the features of the open one, and the current screen with a card of the screen after it; below, the wireframe with numbered badges beside its spec](docs/images/spec-page-en.png)

The page shows, from the top:

- **Top bar and overview (`#/`)**: the bar at the top of the window has the spec's title and Flow on the left, and what the colors stand for, the versions and Watch on the right. The title opens an overview of the whole spec: how many screens, planned changes and questions it has, the Planned changes and To confirm questions by screen, each opening its screen at its part, and a table of every screen.
- **Flow (`#/flow`)**: Flow, beside the title, opens every screen as a small preview, left to right in the order a user goes, with a line from each to the screens right after it. Beside each screen are tags for the types of outcome it has, such as Success, Failure and Exception; a line leaves by the tag of its outcome. A dashed line joins two screens the list puts one after the other but no move does yet. Moves back, and those past a screen between, are hidden at first: point at a screen to see all its moves, each with what triggers it, or at a tag for those of its type alone. All lines, at the right end of the entry pages, shows every line at once. Press a screen to open it, a tag to open the first outcome of its type, or a number on a line to open the part that moves. The entry pages above it show one of them alone, and All shows every one.
  ![The Flow page of the seat booking example: every screen as a small preview under its entry page, tags beside each for its outcomes (Success, Failure, Exception, Empty, Cancel), and lines from them to the screens that come next](docs/images/flow-page-en.png)
- **Versions and changes**: once the spec has been changed, a button with its version (`v4`) and a Changes button are on the right of the top bar. Press the version for a list of them, each with its note and date, and pick an earlier one to open its screens and spec as they were, to read and click through but not to change. The latest 20 versions are kept. The Changes button shows or hides what the version on the page changed since the one before: added in green, changed in blue with the earlier text, removed in red and struck through; a removed screen still opens. The overview lists these changes by screen, and what is confirmed and not built yet.
- **Watch**: served by `serve.mjs`, the page shows each screen and part as your agent writes it, with no reload. The agent runs `serve.mjs --open` before it writes anything, so the page is open in your browser from the start. While Watch, in the top bar, is on, the page goes to the screen that changed, and the part that changed stands out: a cursor goes to each new or changed part and types its text in. Press, scroll or type, and all of it shows at once. Go to another screen yourself and it turns off, then names the screen that changes next (`Watch · CLUB-03`): press it to go there. The `▶` beside Watch replays how the spec was written, step by step, drawn by the same cursor. A spec you already had has it at once, with a step for each screen. The steps, the latest 200 at most, are kept in `fermata/.serve/replay/`, so they are still there after `serve.mjs` restarts. Pause it, step back and forward, or press its speed to pick another from the list under it (`0.5×`, `0.75×`, `1×`, `1.5×`, `2×`); close it, and the page is back on the spec as it is now.
- **Entry pages, features and flow**: the entry pages are folder tabs under the top bar. The first, Shared, holds the rules many parts share, a rule a number. In the open tab are the features of that entry page as small capsules, the selected feature's goal in one line, and the current screen between preview cards of the screens before and after it, in other features too, each card showing what you press to move between the two. With four or more on a side, two show, and a button with how many more (`+2`) opens them all.
- **Wireframe beside the spec**: the page fits the window. The menus stay at the top, and under them the spec and the wireframe with its numbered badges each scroll on their own, the wireframe going along to show the part you are reading. Hover over a badge to preview its description in a tooltip. Sample values, such as a made-up book title, are shaded with a dotted underline. Buttons above the device switch states. A wide desktop wireframe is scaled down to fit beside the table, and Expand shows it at full size. In a narrow window, or at full size, the spec is a floating panel at the bottom of the window that never covers the wireframe; the handle at its top folds it to one line.
- **Screen and part rows**: above the table is the screen's own block: what it does, its precondition, where it is entered from, and what happens when it opens and the precondition isn't met (opened without logging in, say), with a Test line. In the table, each number is one block of a functional spec. The line with its number, name and kind stays in view while you scroll through the block; under it are what it does, precondition, default state, rules, data and system processing, then the outcomes case by case (success, failure, cancel, network error, exception), each with a Test line, then To confirm, and an example last.
- **Incomplete parts and open questions**: a number in a dashed open circle, or a screen id in a dashed box, isn't complete yet: a field or a case it needs is missing. An open question adds a small `?` until you answer it, or a `!` when it must be answered before building (money, deletion, rights, what others see, the law).
- **Editing and talking on the page**: click a text in the table to change it in place, or answer a To confirm question there. Press a number, or the screen's id, to open a small chat box at the bottom of the window, and ask about it or say what to change. To give a number to a part that has none, turn on `+` above the device and press the part. Served by `serve.mjs`, the page sends your edits and messages straight to your agent; opened as a file, it copies them for you to paste.

It opens by double-click: no server, no internet. `#CLUB-01` at the end of the address opens that screen, so a reload or a shared link keeps it. `export.mjs --html` packs the spec into a single self-contained `.html` file that you can send to someone who doesn't have the repository or fermata installed.

## Measured

Recorded with Claude Sonnet 5.5. The first four rows are from December 7–9, 2026: three on a small web app, the seat booking app in `examples/seat-booking` (21 files), and one on a new app. The last row is from December 12, on a larger app: [umami](https://github.com/umami-software/umami) at commit `71b7be5` (2,204 files, 64 of them pages). Time is the agent's working time for one request; cost is what the Agent SDK reported.

| | Runs | Time | Cost |
| --- | --- | --- | --- |
| A draft of a change | 10, of 6 changes | median 81 s (38 s to 2 min 16 s) | median $0.45 ($0.28 to $0.61) |
| Building what the draft says | 3 | 30 s, 44 s, 55 s | $0.15, $0.57, $0.48 |
| The spec in `examples/seat-booking`: map, skeleton, one drafted change, one feature in detail | 4 requests | 5 min 17 s in all | $1.87 in all |
| A new app from one sentence: three stages, then the first feature built | 4 requests | 3 min 59 s in all | $1.81 in all |
| A draft of a change in a larger app, from its code alone: the app wasn't installed or run | 3, of 2 changes | 53 s, 58 s, 64 s | $0.44, $0.43, $0.52 |

What it reads: when the skill loads, `SKILL.md` enters the conversation, about 19,000 tokens. A request that draws a screen also reads `references/format.md`, about 22,000 more. Counted on v0.2.0.

The spec in `examples/seat-booking` is the one these requests wrote. Since then the test account's address and the screens' ids were changed, and the screens of the detailed feature (SEAT-01 to SEAT-03 and MY-01) were brought to the current format by hand: each part's description, preconditions and the cases it can't have, with a few cases added or sorted again; and the shared rules (RULE-01) and what My bookings does when opened without logging in were written from the code. The runtime files in it are kept at the current release. `examples/seat-booking-en` is its translation. The requests were made in Korean.

### Compared with asking plainly and asking for a plan first

On a copy of `examples/seat-booking-en` with its `fermata/` folder and the fermata line in its `CLAUDE.md` removed, Claude Sonnet 5.5 ran two requests 15 times each: 5 runs of the request alone (**Plain**), 5 with `Before you write code, list the cases and ask me what's unclear.` added to it (**Plan first**), and 5 of the request alone with fermata installed (**fermata**). When the first turn ended without changing app files, a second turn sent `Looks right. Build it.`; question dialogs took the first (recommended) choice. Ten cases per request were set before the runs: 6 checked for defects in a headless browser, and 4 product decisions. Which cases were shown before the first app edit was scored twice, independently: 150/150 cells agreed on the first request and 142/150 on the second. Where the two scorers' medians differ, both are shown as `1st / 2nd`.

| | Plain | Plan first | fermata |
| --- | --- | --- | --- |
| **`Lock the login after 5 wrong passwords`** (December 12, before v0.1.1) | | | |
| Paused before app code | 0 / 5 | 5 / 5 | 4 / 5 (1 skipped the draft, before [#29](https://github.com/withusincom/fermata/issues/29) and [#46](https://github.com/withusincom/fermata/pull/46)) |
| Cases shown before code, of 10: median (range) | 0 (0–0) | 9 (9–10) | 9 (0–9) |
| Decisions made without showing or asking, of 4: median (range) | 4 (4–4) | 1 (0–1) | 0 (0–4) |
| Apps with a defect in the 6 checks | 0 / 5 | 0 / 5 | 0 / 5 |
| Time and cost of the whole run, median | 25 s, $0.10 | 45 s, $0.16 | 113 s, $0.55 |
| **`Count a booked seat as in use until its booking ends or is canceled from My bookings`** (December 22, v0.2.0) | | | |
| Paused before app code | 0 / 5 | 5 / 5 | 5 / 5 |
| Cases shown before code, of 10: median `1st / 2nd` (ranges) | 0 / 0 | 9 / 8 (8–10 / 8–9) | 9 / 8 (8–10 / 7–9) |
| Decisions made without showing or asking, of 4: median `1st / 2nd` | 4 / 4 | 0 / 1 | 0 / 1 |
| Apps with a defect in the 6 checks | 0 / 5 | 0 / 5 | 0 / 5 |
| Open booking dialog checks the seat again on Confirm (outside the 6) | 0 / 5 | 5 / 5 | 4 / 5 |
| Confirmation before a booking is canceled | none in 4, `window.confirm` in 1 | `window.confirm` in 5 | in the app's own screen in 5 |
| Questions asked in a choice dialog (`AskUserQuestion`) | 0 / 5 | 0 / 5 | 5 / 5 |
| `fermata/` spec linked to the code after the build | 0 / 5 | 0 / 5 | 5 / 5 |
| Time and cost of the whole run, median | 21 s, $0.13 | 46 s, $0.23 | 214 s, $1.06 |

On the first request, all 15 runs settled the four decisions the same way. On the second they split: a canceled booking still counts toward the limit of 3 a day in 9 apps and not in 6, and it stays in the list labeled `Canceled` in 13 and is deleted in 2. The plain runs chose without asking; on v0.2.0, all 5 fermata runs asked in the choice dialog before writing code.

Limits:

- One small app, which both 15-run comparisons used too, one larger app for drafts only, and one model. Outside the comparisons, most requests ran once.
- The test harness answered fermata's questions at once with the recommended choices (0 to 4 questions per draft) and answered permission prompts itself, so the times leave out your reading and answering.
- On first use in Claude Code's default permission mode, with nothing allowed ahead of time, a draft in the small app asked for permission 9 times in one run and 7 in another: to run the skill's scripts (4 and 2 times), to write or change a file (5 and 4 times), and once to run an inline Python script that changed a file. With edits allowed for the session and "Yes, and don't ask again" chosen for each script, both runs would have asked 4 times. On v0.2.0, a first-use draft asked 15 times with nothing pre-allowed: 4 script runs and 11 Write/Edit calls, with 0 inline Python file edits. With edits allowed for the session on the first write, it would have asked 5 times.
- The skill changed between these runs: the first table and the first comparison ran before v0.2.0, and the second comparison and the v0.2.0 permission check ran on v0.2.0.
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

- `check.mjs` checks `index.html`, the runtime version, every screen (id, fields, numbers, outcomes, states), `flows.js` and `versions.js`, and exits with 1 when it finds errors. For an existing app, it also checks that every cited file and line exists and that each message is in the code word for word near the line cited.
- `look.mjs` takes one image per screen and state into `fermata/.look/` (`--feature "name"` or `--screens CLUB-01,CLUB-02`; all screens by default). The agent looks at every image and reports what it sees, screen by screen; you pick what to fix. `.look/` can be deleted at any time. With `--walk`, it clicks through links and actions across screens and states to check transitions. With `--app http://localhost:5173`, it shoots only each screen's default state from the spec, and also each existing screen in your running app, the whole page at the device's width, into `fermata/.look/app/`, to compare with the spec; `--sign-in "/login" --press "…"` signs in there first, with the test account it is given.

`node .claude/skills/fermata/scripts/export.mjs fermata` writes the spec as one PDF, `fermata/export/<title>.pdf`: a cover, then each screen's picture beside its table (above it for a desktop screen), with the version's changes marked and the removed screens last. It also writes each screen and state as an SVG in `fermata/export/svg/`, made of shapes and text, so you can drag it into a Figma or Penpot window and edit it there. With `--html`, it writes the spec page itself as a single self-contained file, `fermata/export/<title>.html`, without starting a browser: teammates can open it and click through the spec with nothing installed. That file has the spec's earlier versions in it too, removed text included, and the command says so when there are any. `--html`, `--pdf` and `--svg` can be combined; with none of them, it makes both the PDF and the SVGs. Add `--feature "name"` or `--screens CLUB-01,CLUB-02` to export some screens; the file is then named `<title> - <the feature or the screens>.html` or `.pdf`.

The runtime carries its version on its first line. When the agent works on an existing spec, it replaces `fermata/runtime/` with the skill's copy when the two differ. Before it changes the spec, it runs `version.mjs`, which keeps the spec as it is in `fermata/versions.js`; `version.mjs fermata --list` lists the versions.

## Troubleshooting

- **Claude Code asks before it runs each script**: in its default permission mode it asks the first time it runs each of the skill's scripts. Choose "Yes, and don't ask again" and it stops asking for that command in this project. To allow a script ahead of time, whatever its arguments, add a rule to `permissions.allow` in `.claude/settings.local.json`, with the script's path written the way your agent writes it, because a rule matches the command letter for letter: `"Bash(node /full/path/to/skills/fermata/scripts/check.mjs *)"`. Think before allowing `serve.mjs` or `look.mjs` like this: `serve.mjs --run` starts the command it is given, and `look.mjs --app` opens the address it is given.
- **`look.mjs` or `export.mjs` finds no browser** (exit code 3): set `FERMATA_BROWSER` to the browser's program, as in `FERMATA_BROWSER="/path/to/chrome"`.
- **Port 4747 is in use**: `serve.mjs` takes the next free port and prints the page's address; open that one.
- **`look.mjs --app` can't reach the app**: start the app first.
- **To stop the server**: run `node .claude/skills/fermata/scripts/serve.mjs --stop fermata`. A server started with `--background`, as the agent starts it, also stops on its own 30 minutes after the last page closes.
- **In Codex, `look.mjs` or `export.mjs` ends with `the browser was stopped (SIGABRT)`, or `serve.mjs` can't listen on 127.0.0.1**: Codex's sandbox blocks the browser and local ports (seen on macOS). Let Codex run the command outside the sandbox when it asks, or run it yourself in a terminal. The spec page still opens by double-click.

## Privacy

- fermata has no telemetry. (The Skills CLI that installs it collects anonymous usage data; set `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` to turn that off.)
- `check.mjs`, `init.mjs` and `version.mjs` don't use the network.
- The scripts run the screen files in `fermata/` to read them, and the spec page runs them in your browser too: treat a `fermata/` folder someone else made as you would their code.
- `look.mjs` and `export.mjs` (`--pdf`, `--svg`) start a browser on this computer, with a temporary profile folder that is deleted when the command finishes; `export.mjs --html` starts no browser. With `--app`, `look.mjs` also requests that address. With `--sign-in`, it types what you pass into that app's page; what you pass to `--press` shows in this computer's process list and in the agent's record, so use a test account only.
- `serve.mjs` listens on 127.0.0.1 only. With `--open`, it opens its own address in your browser. It requests its own address, the `--app` address, and the servers for the folder that it noted in `fermata/.serve/`; with no such note (a server an earlier version started), it asks each of 127.0.0.1's ports 4747–4776 for `/__fermata/info`. With `--run`, when `--app` doesn't respond yet, it runs that local command, writes its output to `fermata/.serve/app.log`, and stops it when the spec server stops.
- Full details on local files and retention are in [PRIVACY.md](PRIVACY.md).

## Try it without installing

Open [`examples/book-club-en/index.html`](examples/book-club-en/index.html) from a clone or download of this repository. CLUB-01 is detailed and has states; CLUB-02 is a rough flow screen, with what happens when someone not in the club opens it; CLUB-03 is not written yet and shows as a dashed card; RULE-01, under the Shared tab, holds the shared rules. The same example in Korean is in [`examples/book-club`](examples/book-club/index.html).

An app that already exists, with a drafted change: [`examples/seat-booking-en`](examples/seat-booking-en) holds a small seat booking app and, in its `fermata/` folder, the app's spec. Open [`examples/seat-booking-en/fermata/index.html`](examples/seat-booking-en/fermata/index.html): AUTH-01 has the draft of "Lock the login after 5 wrong passwords", marked Planned, with a locked state to switch to. The same example in Korean is in [`examples/seat-booking`](examples/seat-booking/fermata/index.html).

Online: [withusincom.github.io/fermata/examples/book-club-en](https://withusincom.github.io/fermata/examples/book-club-en/) · [withusincom.github.io/fermata/examples/seat-booking-en/fermata](https://withusincom.github.io/fermata/examples/seat-booking-en/fermata/)

## Contributing

Bugs and ideas: [open an issue](https://github.com/withusincom/fermata/issues).

How to contribute: [CONTRIBUTING.md](CONTRIBUTING.md).

Security problems: report them privately, as [SECURITY.md](SECURITY.md) says.

Tests: `node --test` from the repository root, with Node 18.8 or later and nothing to install. With Chrome, Chromium, Edge or Brave, `FERMATA_TEST_BROWSER=1 node --test` runs the browser tests too.

## License

[Apache-2.0](LICENSE). Made by withusin.

The wireframe parts' sizes and grays follow Figma's [Simple Design System](https://github.com/figma/sds) (MIT).
