---
name: fermata
description: You MUST invoke this skill BEFORE writing or changing any code or design that changes what people see or do in an app, however it is asked (만들어줘, 추가해줘, 바꿔줘, 고쳐줘, 디자인해줘, ~하면 ~해줘), such as a new app, feature, screen, rule or message, a fix that changes behavior, or a redesign. It shows the user a clickable draft first and builds only what they confirm. The draft is a screen spec (화면설계서), an HTML page in a fermata/ folder, each screen a wireframe with numbered parts beside a table of rules, data and outcomes. Skip it only for refactoring, tests and, with no fermata/ folder yet, changing a label or value from A to B. Also use when the user asks for a 화면설계서, 화면 설계, 화면 기획, 와이어프레임, screen spec, wireframe or UI spec, wants to continue, detail (자세히 써줘), change or organize the screens, entry pages (진입페이지) or feature flows (기능 흐름) in a fermata/ folder, wants those screens looked at or tested (화면 봐줘, 시험해줘), wants a spec of an existing app (현행 화면설계서, 기존 앱 화면 정리), or a PDF or Figma/Penpot files (PDF로, 피그마에).
---

# fermata

fermata writes a screen spec into the user's project, and builds in the app only what the user has seen in it and confirmed. The spec is a `fermata/` folder whose `index.html` opens by double-click (file://, no server, no internet). Each screen is one script file holding a grayscale wireframe whose numbered parts are explained in a table beside it. The page shows a row of entry pages, a row of the selected entry page's features, the current screen between the screens before and after it, then the screen spec. `#/` at the end of its address opens an overview of the whole spec, and `#/flow` every screen with the moves between them, the place to see or show how the screens connect.

Reply and ask in the language the user writes in: every message (short progress updates included), every question and choice. Keep to it even though this file is in English, and even right after you write to a helper agent in another language.

The spec grows in stages: main features → a rough flow of clickable screens → one feature at a time in detail. After each stage, stop. The user clicks through it and says what's missing, and you fill it in.

fermata also comes before building. Asked to build, change, fix or design something in the app, draft it in the spec first, stop for the user to try it, and write code only after they say to (see Draft first, Build).

Paths like `assets/…`, `references/…` and `scripts/…` are relative to the folder containing this SKILL.md.

Run each script as one plain command, with this folder's absolute path written out: `node <path to this skill>/scripts/check.mjs fermata`, the path in double quotes if it has a space. Don't hold the path in a shell variable, and don't use `$(…)` or an inline script (`node -e`, `python3 -c`): a command like that can't be approved ahead of time, so the user is asked about it every time.

Where you have file tools, write and change every file with them, each file in its own call, never through the shell: no heredoc (`cat > … <<EOF`, `python3 - <<EOF`) and no script that patches a file, not even to write several files or make several changes in one go. The user would be asked to approve shell text they can't check.

## Where you are

If there is a `fermata/` folder, before anything else run `node <path to this skill>/scripts/serve.mjs --notes fermata`. Notes the user left on the page are requests about the spec, already made: whatever the new request is, building included, apply them to the spec first, as Notes from the page says. A `fermata/notes.md` means some are waiting.

First, what the request is for:

- the spec itself (a 화면설계서 or wireframes, work on the `fermata/` folder, looking at or testing its screens) → the rules that follow; a whole existing app's spec starts as a map, then every screen as a skeleton or in full (Existing app);
- something to build, change, fix or design in the app → Draft first, which uses those rules to write exactly only what the request touches and holds the rest as `wf-rough`. Once the user has seen the draft and says to build it → Build; confirms it and puts the building off → Confirmed, to build later.

Then:

- No `fermata/`, and the project has app code (screens, routes) → for the spec, Existing app; to build or change something, Draft first, which never maps the whole app. If the user asks to design the app anew → Stage 1.
- No `fermata/`, the project has app code, and the request only asks to write up or detail a feature ("로그인 기능 자세히 써줘"), with no spec asked for in it or earlier in the conversation → this skill has no work here: with no spec to detail, the user most likely wants an explanation, not a map of the whole app. Answer as you would without this skill, and create no `fermata/` folder.
- No `fermata/` and no app code → Stage 1.
- Otherwise read `fermata/context.md` first, then `fermata/flows.js` (features and their status), then `fermata/index.html` and the screens involved, and act on the request:
  - build or change something in the app → Draft first
  - refine the spec → Refining
  - detail a feature → Stage 3; one whose screens have `source` → Existing app's Flow (for its skeletons), then Detail, with one stop
  - look at or test screens → Look
  - a PDF of the spec, files for Figma or Penpot, or one HTML file to share → Export
  - add a feature → first ask the Big-flow questions it raises (see Questions), then add it to `flows.js` under its entry page with status "listed" and a `goal`, write its flow screens as in Stage 2, and once they exist set it to "flow".
  - a spec of the whole app, when `fermata/` holds only the screens earlier drafts touched (`context.md` says so) → Existing app, from Map: keep the screens already written, with their ids, and add the rest as skeletons or in full, as Map asks
- Screens with `source` are the app as it is today: writing down what they do follows Existing app. A part that isn't in the app yet is drawn on them only in a draft: as it will be, with a `want` (see Draft first step 3), or an `unbuilt` once it is confirmed.
- Before changing an existing spec, run `node <path to this skill>/scripts/init.mjs fermata` from the project root. It replaces `fermata/runtime/` when it differs from this skill's runtime, and touches nothing else. Never edit runtime files by hand.
- Right after init, in a new spec too, open the page before you write anything else in `fermata/`: `node <path to this skill>/scripts/serve.mjs fermata --background --open`. It opens in the user's browser, unless it is open there already, and `Watch` on it shows each screen and part as you write it: say so in one line, with the address it printed. If it can't start, go on without it. Add each new screen's `<script src="screens/<id>.js"></script>` line to `index.html` right when you write its file, before the next screen, so the page shows the same when it is opened as a file.
- Then, before the first change a request makes to the spec (a draft, a feature added or detailed, Refining, notes from the page), keep the spec as it is as a version: `node <path to this skill>/scripts/version.mjs fermata --note "…"`, the note saying in a few words of the user's language what changes ("모임 공유 추가"). The page then marks what you add, change and take out, and still opens the version before. Run it once a request; in a draft, only when the screens are written as the app has them today (Draft first step 3); never in Build, where only its `--built` and `--unbuilt` run. It alone writes `fermata/versions.js` and its script line in `index.html`: never edit that file, nor read it (`--list` prints the versions). Its `--rename`, for a spec whose ids are `S-01`, `S-02`, … (see Refining), makes no new version, as `--unbuilt` and `--built` make none: run it without `version.mjs --note` first.
- Before writing or changing a screen file, read `references/format.md` (once per conversation).
- If `fermata/context.md` is missing, write it from the screens and the project's docs.
- If `fermata/flows.js` is missing, write it from the screens and `context.md`: move `context.md`'s feature list into it, keep any decision attached to a feature under Decisions in `context.md`, and add the script line for `flows.js` to `index.html` right after the runtime.
- If the request is vague ("계속", "next"), suggest the next step from the feature statuses in `flows.js` and wait.

## Draft first

Asked to build, change, fix or design something in the app (a feature, a screen, a rule, a message, a background job, a redesign), show it in the spec first. Write no app code until the user has seen the draft and said to go ahead. A go-ahead that comes before the draft exists ("만들어줘", "진행해", "go ahead") asks for the work, not for skipping the draft. Never let chat alone stand in for the draft: write it in `fermata/` first, for the user to try, and when you stop, also show in chat a preview of just what changed (see Preview in chat).

Skip the draft only when one of these holds; say so in one line and do the work:

- nothing a person sees or does changes: refactoring, tests, dependency updates, comments
- the request spells out the exact result and brings no new case: this label from A to B, this limit from 3 to 5
- the user says to skip it ("바로 해줘", "시안 없이", "just do it")

Anything else gets a draft. A new rule, message or state is a new case even when the request or the project's notes (`CLAUDE.md`, docs) give its numbers: what it counts, what the person sees and what ends it are still open. Having no `fermata/` folder yet is not a reason to skip: the draft starts one. Don't ask whether to draft, and never offer skipping it as a choice; the user can still say to skip it.

When you skip it and `fermata/` already has the screens the work changes, bring them up to date once the work is done, as Refining says (on screens with `source`, today's behavior with its `from`), and run the check (see Check). With no `fermata/`, there is nothing to update.

The one other change that gets no draft is a change to the look alone (colors, fonts, spacing, a dark theme), with every block, word, state and move left as it is: the spec is grayscale and can't show it. Say in a few lines what will change and where, and do it once the user says to.

A feature is built only once it is detailed and the user has seen it. Asked to build one the app doesn't have that is still at "listed" or "flow", detail it first (Stage 3) and stop.

A new app (no `fermata/` and no app code): the stages are the draft. Go through Stage 1, Stage 2, then Stage 3 for one feature, stopping after each as it says (Stage 1 writes no files).

Otherwise:

1. Find the screens. Every piece of work has a place where a person runs or controls it, and a place where they see what it did: find both, in the code and in `fermata/`. Work that runs by itself has them too: the screen that turns it on or sets it, and the screen that shows its result.
   - It isn't there yet → it is part of the draft: draw the screen you'd add.
   - You can't tell where it would be → ask (see Questions), with "no screen" as one of the choices.
   - One page isn't always one screen: each major branch of it is a screen of its own, and so is shared chrome (a sidebar, a top bar, a tab bar, a footer), even in a draft of one screen (see step 3).
   - What then happens with no screen (a scheduled job, a notification sent, what the server does by itself) is a unit with `device: "none"` right after the screen that starts it (see A unit with no screen in `references/format.md`); the screens where a person runs, sets or sees it are drawn as well.
2. Ask before writing (see Questions). For a new feature, first go down the Big-flow list for it (other kinds of users such as owners or admins, accounts, paying, exchanges with other people) and ask those the feature raises; then the Details questions, four in all (see Questions). For a change to what is there, only the Details questions about what changes.
3. Write the draft, only what the request touches:
   - The folder. A `fermata/` exists → read it, run init and open the page as Where you are says. App code and no `fermata/` → don't map the whole app: run init and open the page as in Stage 2, write `context.md` as Existing app's Flow step 3 says, with one line saying the spec holds only the screens drafted so far, and put in `flows.js` only the entry pages and features the drafted screens belong to, each feature with a `goal`. Never change the app's code while writing the draft.
   - Each screen the request touches, and on it only the parts it touches: those it adds or changes, those they rest on (the field that feeds them, the place showing their result, the button starting them) and what the user needs to try it. Write them first as the app has them today, as Existing app's Flow and Detail write a screen (`source`, `route`, `url` when it needs one, `from`); hold the rest's place with `wf-rough` boxes in the real screen's order, without reading its code closely. A screen the spec has whole changes there; as a skeleton or in part, those parts replace their `wf-rough` (or shrink it) and the others stay. The app doesn't have the screen → a new screen, as Refining says, with no `source` and no `want`s: all of it is new.
   - Shared chrome (a sidebar, a top bar, a tab bar, a footer) is never numbered on a content screen, even in a draft of one screen. The request touches it → it goes on `COMM-01`, … under `Shared` (Korean: 공통). It doesn't → draw it with no `data-n`, as plain markup or as `<div class="wf-rough">Sidebar (COMM-01)</div>`. A screen already in `fermata/` numbers it → move it out to `COMM-01`, and number what stays from 1 again (see Shared parts in `references/format.md`).
   - Even within one page, route or area, when what you draft divides into two or more major branches (search and filters, a list and its bulk actions, a detail or edit panel, tabs, dialogs or sheets), or would give a screen more than 8 numbered parts, write each branch as a screen file of its own, with that entry page's prefix (`SEAT-01`, `SEAT-02`, …). Each numbers only its own branch's parts; the rest has no number, or is held by a `wf-rough` that names the other screen (see A screen that holds a lot there).
   - Once those screens are in the spec as the app has them today, with their script lines and `flows.js`, run version.mjs (see Where you are), in a spec started here too. Only then change them and add the new ones, so that the page marks what the draft changes and nothing else.
   - On a screen with `source`, draw and write each part the request adds or changes as it will be, and give it a `want` (in place of an `unbuilt` it had) saying what is new or what it is today ("새로 추가", "지금은 5개까지다 (src/cart.js:12)"). Such a part needs no `from`; a `from` stays only where the code already says what you wrote. What the request takes away leaves the drawing and the items, and the screen's own `want` says what goes; a whole screen it takes away leaves the spec (its file, its script line, its id in `flows.js`), and the page still shows it, struck through. A wish the spec recorded earlier as a `want` beside today's behavior is written out the same way once it is drafted.
   - A move to a screen the app has and the spec doesn't: say where it goes in `text`, with no `go`. Write that screen only if the request touches it.
   - Fill in what changes in detail, as Stage 3 step 1 does: each part a row, its five cases settled, each message once, `states` and `how`. Bump `version` and set `updated` on each changed screen. In `flows.js`, a feature whose screens the draft fills in whole is "detailed"; one it changes only in part keeps its status, or is "listed" in a `flows.js` written anew.
   - A redesign: the blocks, their order, the words and the states, in grayscale. The colors and style you'd build it with go in the report, in words.
4. Run the check (see Check) and Look (see Look).
5. Finish, then stop. First the preview in chat, of only what changed (see Preview in chat). With it, in a few lines: what the draft shows; that the page marks what it adds in green, what it changes in blue with what that said before, and what it takes out in red, struck through, with the version before to open at the top; that a dashed box or circle (`wf-rough`, the number of a part not whole yet) is rough, while shaded text with a dotted underline (`wf-sample`) is a sample value, made-up data; each changed screen's address (`fermata/index.html#AUTH-01`), the `how` lines to try, the check result in one line, and the Look findings.

   Then ask whether to build it or what to change, and with it the questions still open: in your question tool, up to four, the ones that change the most first; without one, in chat, numbered with their choices, so the user can answer without opening the page. An answer given in chat, your recommendations taken included, goes under Decisions in `context.md`; take its `unsure` out, bring the spec in line, and go on, into Build when they also said to build. Write no app code until they do.

### Confirmed, to build later

The user confirms the draft and puts the building off ("시안 확정", "구현은 나중에", "confirmed, build it later"). Change no app code; in the draft:

- turn each `want` into an `unbuilt` with the same text, or `unbuilt: true` when it says only that the part is new
- give each new screen `unbuilt: true`
- a whole screen of the app the draft took out has no file to mark: record what is left to do with `node <path to this skill>/scripts/version.mjs fermata --unbuilt CLUB-03 "…"`, in the user's language ("앱에서 이 화면과 들어가는 버튼을 없앤다")

What the spec says stays, so bump no `version` and keep no new one (`--unbuilt` makes none). Run the check, and say the page marks it as confirmed and not built yet ("확정 · 미구현"). Once the user says to build it → Build, with no new draft.

## Build

Only after the user has seen the draft and says to build it ("좋아, 만들어줘", "go ahead"). One confirmed feature or change at a time.

1. Build what the draft says, no more and no less: every screen, part and move in it, every outcome and state, labels and messages word for word. The one exception is a message that reads wrong for some number ("Try again in 1 minutes."): don't build it as written, and don't stop for it (step 2 is for bigger problems). Change it in the draft to read right for every number (see Outcome fields in `references/format.md`), build that text, and say so when you finish (step 5). The page's colors only mark what changed and what isn't in the app yet; never build them. A `wf-sample` is made-up data: never hard-code its value or build its shading and dotted underline; build the place where the app's real data shows. Leave the app's code under a `wf-rough` as it is, except under one that names a screen (`Sidebar (COMM-01)`): that screen says what is built there. What the draft doesn't settle, ask before building (see Questions); never settle it in code. Ask every risky question still open on the draft's parts too, four to a window; a part whose risky question has no answer isn't built. A part of these screens that belongs to a feature not detailed yet (a button into it, a block it fills): build it as drawn, and leave what it does for when that feature is built.
2. If building shows the draft can't stand as written (the code makes something impossible, a case is missing), stop and say so. Change the draft first, with the user's OK, then the code.
3. Write into the spec what the app now has, in a new app's spec too:
   - each screen you built or changed: `source`, `route`, and `url` when the route doesn't open as written (see Screen fields in `references/format.md`)
   - each part you built: a `from` at the new code, and no `want` or `unbuilt`; the screen's own goes once it is built
   - each part left for later, by step 1 or by the user: an `unbuilt` that says so, and no `want` ("모임 가입 기능에서 만든다"); one still waiting on a risky question isn't confirmed, so it keeps its `want`
   - each part the draft took away (the screen's `want` or `unbuilt`): out of `html` and `items`, with its outcomes and states
   - each whole screen the draft took out: once it is gone from the app, `node <path to this skill>/scripts/version.mjs fermata --built CLUB-03` if it was recorded with `--unbuilt`; left for later, record it so (see Confirmed, to build later)
   - `context.md`: how to run the app, if it isn't there yet
   - set `updated`, but leave `version`, and keep no new one with version.mjs: a build changes nothing the spec says, so the page still marks what this version changed

   Then run the check (see Check) until it reports 0 errors. It compares each message with the code word for word: where they differ, the draft is right, so fix the code.
4. Compare in the running app. Start the page and the app as Existing app's Flow step 6 does (`node <path to this skill>/scripts/serve.mjs fermata --background --open --app <the app's address> --run "<how context.md says to run it>"`, without `--run` when the app already runs); never start the app with a bare background command. Go through the draft's `how` lines and states, and Look with `--app` (see Look). Here the draft is right: fix the code where it differs, and run the check again. Set `seen` to today on each screen compared (see Look). If the app can't run, compare by reading the code, don't set `seen`, and say so in the report.
5. Finish, then stop: what was built, what was left for later, where it differs from the draft and why (or that nothing does), what you tried and what you couldn't run, the check result in one line, and what to draft or build next.

## Stage 1 — Main features

1. Read what the project already says about itself: README, PRODUCT.md, docs.
2. If you still can't tell what the app does, ask the Nothing-to-go-on questions and stop (see Questions).
3. Decide the entry pages (in Korean: 진입페이지): the pages where a user enters the app, one for each of its top-level menus (its tabs, sidebar items or top-bar menus) and one for each entry screen outside the menus (onboarding, sign-up, log in). Name each after its page as users know it (e.g. 온보딩, 회원가입, 로그인, 홈), never after a situation such as "first launch". Use only what the app has. If users have their own data (their clubs, posts, history…), include sign-up and login, as entry pages and as features. Before them all, `flows.js` has `Shared` (Korean: 공통, Chinese: 公共), for the shared rules (`RULE-01`) and what many screens share (`COMM-01`, …); it isn't one to propose.
4. Propose 3–8 main features, each under the entry page where its flow starts, one "who does what" line each:

   ```
   Home
   1. Find a book — a member searches books by title or author
   2. Join a club — a member joins the club that reads a book
   3. Check a meeting — a member sees the next meeting's date and place
   Log in
   4. Log in — a member logs in with email and password
   ```

   Ask the Big-flow questions about them (see Questions), in this order:
   - With a question tool: say in one line what you found, without claiming to show it ("기능 7개를 정리했어요. 먼저 몇 가지 여쭤볼게요", never "Here's the list"); ask; then show the list once, with the answers in it.
   - Without one: show the list, and ask below it in chat.

5. Stop and wait for the user to confirm or edit the features and entry pages, and to answer any questions asked in chat; an unanswered question takes your recommendation. Write no files yet, unless the user already said to go ahead without confirming.

## Stage 2 — Rough flow

After the features and entry pages are confirmed:

1. From the project root, run `node <path to this skill>/scripts/init.mjs fermata --lang en --title "Book club screen spec"`, with the user's language code (`ko`, `zh`, `en`, …; `ko` gives Korean table labels, `zh` Chinese, anything else English) and the app name plus "screen spec" in the user's language. It creates `fermata/` with `index.html`, `runtime/` and `screens/`. Then open the page, empty until the first screen is written: `node <path to this skill>/scripts/serve.mjs fermata --background --open` (see Where you are). If the user names another place, pass that folder instead of `fermata`. If Node isn't available, copy `assets/runtime/` to `fermata/runtime/` and `assets/template/index.html` to `fermata/index.html` with a copy command, and fill `{{lang}}` and `{{title}}`. Never retype or regenerate the runtime.
2. Write `fermata/context.md` (below): the app facts, the decisions made so far, and the Stage 1 questions still unanswered (see Questions). With it, write the shared rules unit (공통 규칙, `RULE-01`), first in `flows.js` (see A unit with no screen in `references/format.md`).
3. Put each confirmed feature under its confirmed entry page, with the ordered screens a user walks through, starting at that entry page. Every screen is in at least one feature; a screen may be in several.
4. Read `references/format.md`. Give each screen an id by its entry page: a prefix of two to four capital English letters that no other entry page has, and a number from 01 in each prefix (`HOME-01`, `AUTH-01`, `SEAT-01`, `SEAT-02`, `MY-01`, `ADM-01`). Never `RULE`, `JOB` or `COMM`: Community is `CMTY` or `FEED`, Jobs `WORK` or `HIRE`. A screen that several features or entry pages use has one id, under the entry page it mainly belongs to. The shared rules are `RULE-01`, work with no screen is `JOB-01`, `JOB-02`, …, and what many screens share (a sidebar, a top bar, a tab bar, a footer) is `COMM-01`, `COMM-02`, …, a screen each under the same first entry page, however few screens the spec has: draw and describe it there once, and on the other screens draw it with no number and leave it out of `items` (see Shared parts in `references/format.md`). Any page or area that divides into distinct branches (search and filters, a list and its bulk actions, a detail or edit panel, tabs, dialogs or sheets), or has more than 8 numbered parts, is several files, one a branch, all with its entry page's prefix (`SEAT-01`, `SEAT-02`, …), each numbering only its own branch's parts (see A screen that holds a lot there). Write `fermata/flows.js` with every feature at status "flow" and a `goal`: what its user gets from it, in one line. Then write the screens one by one, each as a flow screen in `fermata/screens/<id>.js`, and with each, before the next, add its `<script src="screens/<id>.js"></script>` line to `index.html` after the `flows.js` line, in order:
   - only the screen's main blocks and the elements that move between screens, each with its `desc`
   - outcomes are mostly `go`
   - back moves included, so every screen can be reached from the first screen and left again
   - minimal fake content (2–3 rows) only where something must be clickable
   - no `rules`, `default`, `data` or `process`, no failure, error, empty or loading outcomes, and no detailed messages yet
5. Run the check (see Check) and Look at every screen (see Look): `node <path to this skill>/scripts/look.mjs fermata`.
6. Finish, then stop:
   - show the main screens in chat (see Preview in chat)
   - list the entry pages and their feature flows as text (`Home — Join a club: HOME-01 → CLUB-01 → CLUB-02`)
   - say how to try it: open the address serve.mjs printed, while it serves the page, or `fermata/index.html` (double-click, no server), and click from the first screen
   - mention that app-wide notes are in `fermata/context.md` and can be edited directly
   - the check result in one line (e.g. 0 errors, 2 warnings)
   - ask what's missing
   - suggest one feature to detail next

## Stage 3 — Detail one feature

When the user asks for a feature in detail, or agrees to the one you suggested:

1. Read the feature's screens (listed in `flows.js`) and ask the Details questions (see Questions). Run version.mjs (see Where you are). Then fill in only the items the feature involves, with the answers, each part a row (see A number is a row in `references/format.md`, with what each kind must settle):
   - `desc`; `pre` on a part or screen that needs something to be true (signed in, a booking made); on a screen, what happens when it opens while that isn't true, as its own outcome
   - `default`, `rules`, `data`
   - `process` on each part that processes something (button, field, dropdown, toggle): what the app checks, saves, asks the server or changes
   - every relevant outcome (empty, loading…); on a part that processes, each of the five cases, `success`, `failure` (input refused), `back` (cancel), `error` (server or network) and `exception` (pressed twice, changed meanwhile, no right, past a deadline): an outcome, or in `na` with why it can't happen there. A failure says what stays and what is cleared, unless a shared rule does. A move with no `text` only on a part that only moves (a link, a tab)
   - `example` only on a part whose outcomes are hard to follow
   - messages, each written once, with `show` slots where they appear on the screen
   - a `how` for every case the user can trigger on the page
   - cases the user can't cause on the page (server data, failures, limits, loading) as `states` (see `references/format.md`), never a picker inside the wireframe, each showing as soon as the screen opens: `setup` puts its result (message, disabled button, empty list…) on the screen right away, not after a click, unless it only changes where a press goes. The page shows only what the state picked has, so give each state's outcome its key as the `id`, or a `how` that names it, and a part or outcome neither tells, its `states` (see What a state has in `references/format.md`)
   - `setup` fake data that makes each case reachable
   - what the feature does with no screen (a scheduled job, a notification sent, what the server does by itself): a unit with no screen right after the screen that starts it (see A unit with no screen in `references/format.md`)
   - on a screen the app already has (one with `source`), what you add or change is a draft: as it will be, with a `want` (see Draft first step 3)
   - a screen that grows past 8 numbered parts, or shows two or more major branches on one page: split it rather than crowd one table. Each branch is a screen of its own, `<PREFIX>-01`, `<PREFIX>-02`, …: one keeps the screen's id, the others take the next numbers, a place in the `screens` of the features that use them, and the same `source` and `route` where it is one route in the app
   - shared chrome numbered on a content screen: move it out to `COMM-01`, … under `Shared`, its rows and moves with it, and draw it on the content screen with no number
2. On each changed screen, bump `version` by 1 and set `updated` to today.
3. Set the feature's status to "detailed" in `flows.js`.
4. Run the check (see Check). With the feature detailed, it checks each part of its screens as a row: fill in what a warning about a row says is missing, or put a case that can't happen there in `na` with why.
5. Look at the feature's screens (see Look).
6. Finish, then stop: the detailed screens in chat (see Preview in chat), what was added, with each one's address (the one serve.mjs printed with `#CLUB-01` after it, while it serves the page, and `fermata/index.html#CLUB-01`), the `how` lines to try, the check result in one line, the Look findings, the open questions left (see Questions), ask what's missing, and ask what comes next: building this feature (see Build) or detailing another first, naming the one you'd pick.

## Existing app

A screen spec of the app as it is today (현행 화면설계서). Write what the app does now, and nothing it doesn't. Every item, rule, message and move rests on the code (`from`) or on what you saw running it (`seen`). What the code can't settle is a question (see Questions): about the app as a whole, ask it at Map; about one screen or part, write it there as an `unsure`, for the user to answer on the page. A change the user wants goes beside today's behavior as `want`. A change is drawn and written out only when it is drafted (see Draft first). Never change the app's code while writing the spec; code changes only in Build, after the user confirms a draft. Stages: Map, Skeleton, then Flow and Detail as far as asked.

### 1 Map (no files)

1. Read README, docs, the project notes your tool shows you (CLAUDE.md, AGENTS.md, memory), and the project's AI work records: plans and decision records (their status line: approved, not yet confirmed, done), specs and design docs, wireframes and design mockups, test screen snapshots, handoff docs. Go by each record's title (or file name) and status line first; read to the end only those about screens. Take from them what the app is for, who uses it, its terms, its decisions. Use notes and records only as Notes and memory says.
2. Find every screen in the code. A screen is a page or route, a dialog or sheet with behavior of its own, or a wizard step. Where to look:

   | Stack | Screens | Moves |
   | --- | --- | --- |
   | Next.js | `app/**/page.*` (folders are the path; `(group)` and `layout` aren't screens), `pages/**` (not `_app`, `_document`, `api/`) | `<Link href>`, `router.push`, `redirect()` |
   | React Router | `createBrowserRouter`, `<Route path element>` | `<Link to>`, `navigate()`, `<Navigate>` |
   | Vue Router | the `routes` array | `<router-link to>`, `router.push` |
   | SvelteKit | `src/routes/**/+page.svelte` | `<a href>`, `goto()` |
   | Expo Router, React Navigation | `app/**` (not `_layout`), `<Stack.Screen>`, `<Tab.Screen>` | `router.push`, `navigation.navigate()` |
   | Flutter | `routes:`, `GoRoute`, `Navigator.push` | `Navigator.push`, `context.go` |
   | Other | HTML pages, hash routes, screens switched by state | `<a href>`, `location`, state changes |

3. Group the screens into entry pages, one for each top-level menu the app has (a tab, a sidebar item, a top-bar menu) and for each entry screen outside the menus (onboarding, sign-up, log in), and features as the app has them, what many of them share (a sidebar, a top bar) apart as `COMM-01`, … under `Shared`, first, and a screen that holds a lot as several (see Shared parts and A screen that holds a lot in `references/format.md`): the map, as text, each screen with its id (its entry page's own prefix, as Stage 2 step 4 says), route and source: `로그인 — 로그인하기: AUTH-01 #/login (src/pages/login.js) → SEAT-01 #/seats (src/pages/seats.js)`.
4. Ask only these, where the code, notes and records don't settle them (see Questions): where the records and the code differ on a screen or feature (a screen only in a plan, a screen in no record, a renamed screen); a decision not yet confirmed that changes screens; screens to leave out (admin, debug); how to run the app, and a test account for screens behind a login (only when the project has none; it is only for signing in, never written into `fermata/`); which word to use where the code calls one thing by two words; every screen as a skeleton (recommended) or in full; which feature to detail first. Leave a screen's blocks and wording to Flow, and rules and policies to Detail. Order as in Stage 1 step 4: with a question tool, one line on what you found, the questions, then the map once, with the answers in it; without one, the map with the questions below it. Stop. Write no files.

### 2 Skeleton (after the map is confirmed)

Unless every screen was asked for in full (then Flow):

1. Run init and open the page as in Stage 2; write `context.md` as Flow step 3 says, and `flows.js` from the map with every feature at "listed" and a `goal`.
2. Write each screen as a skeleton: `name`, `purpose`, `device`, `version`, `updated`, `source`, `route` (`url` as Flow step 5 says), and in `html` its main blocks in the real screen's order as `wf-rough` boxes of a few words (a title may stay), one that a `COMM-` screen or another file describes naming it (`Sidebar (COMM-01)`); no `items`. Read its structure only. Add its script line to `index.html` as Stage 2 step 4 does.
3. Run the check (see Check). Finish as in Stage 2, with nothing to click yet; Look (see Look) only at the screens you show in chat, with no `--app`.

### 3 Flow (the screens asked for)

Only for the features asked for (all, when asked), over their skeletons; a feature asked for in detail gets Flow, then Detail, and one stop at the end.

1. Read each screen's code together with the records about that screen (view its snapshots and mockups). Where they differ on its blocks or wording (a block or wording only in a record, two records that disagree), write the question on that screen or part as an `unsure` with both sides as `choices` (see Questions): it is answered on the page, not in a window. Only a question that spans several screens (one old record that differs from the code on several screens) you ask yourself, once the screens are written and shown (step 6). Only blocks and wording here; rules and policies wait for Detail. Write each screen as the code has it, whatever the answer; the answer only adds: the user picks the record → a `want`; the code → a line under Decisions in `context.md`; until it is answered, the `unsure` stays (see Notes and memory).
2. Run init and open the page as in Stage 2, and run version.mjs over a spec already there (see Where you are).
3. Write `context.md` (unless Skeleton did) as in Stage 2, plus how to run the app (command, address) and, for each fact taken from a note, that note's name; in the shared rules unit, what the code does alike across screens, each rule with its `from`. Take terms and words to avoid only from the code or a named note; never invent one. When the code calls one thing by two words and the map didn't settle which, write both under terms and put which one to use under open questions.
4. Set those features to "flow" in `flows.js` (with no skeleton, write it from the map, each feature with a `goal`).
5. For each screen, a flow screen traced from the real one, with no `wf-rough` left but for what a `COMM-` screen or another file of the same page describes: the same blocks in the same order, labels word for word, `source`, `route` (and `url` when the route doesn't open as written: it has parameters, or doesn't start with `/`, like `#/login`), and a `from` on every outcome (for a `go`, where the move is called). No block the app doesn't have. A route that would pass 8 numbered parts, or has two or more major branches, is split into `<PREFIX>-01`, `<PREFIX>-02`, … with the same `source` and `route`, and shared chrome is numbered on `COMM-01`, … alone (see Stage 3 step 1).
6. From the project root, start the page and the app with one command: `node <path to this skill>/scripts/serve.mjs fermata --background --open --app <the app's address> --run "<how context.md says to run it>"` (if it doesn't say how, ask; if the app already runs, leave out `--run`). It returns at once and runs apart from your tool, takes the place of the page's server with no app (a page open there goes to it by itself), starts the app only when nothing answers at that address, and stops itself and the app it started 30 minutes after the last page closes; when `--show` finds no server, run the same command again (it reuses a running server). If it says something already answers at that address, check the title it prints: when that isn't this app, run the command again with a free port in both `--app` and `--run`. If it warns that the app doesn't answer, read the log it names; if the app can't run, start it again without `--app` and `--run`. If the app runs: run Look with `--app`, signing in for screens behind a login as Look says, view each pair, and fix the spec where its structure or words differ. Set `seen` to today on each screen compared (see Look). Then give the user the address it printed, once. Ask the several-screen question of step 1, if there is one, in a window of its own, and apply its answer. When questions wait on the page, move it to the first of them: `node <path to this skill>/scripts/serve.mjs --show <the address it printed>#AUTH-01`, plus `--n 3` to point at part 3.
7. Run the check (see Check).
8. Finish as in Stage 2, with the page's address in place of the file, and one more line: how many existing screens, how many checked in the app and from code only, how many questions wait on the page for an answer.

### 4 Detail one feature

1. Read the feature's code: handlers, validation, requests, state values, messages (translation files included).
2. The cases the app doesn't handle, notes and records that differ from the code (see Notes and memory), and what the code can't tell (what a server outside the project returns) are questions for the page (see Questions). As you write each part (steps 3 and 4), put its question on it as an `unsure`, with today's behavior first among the `choices`, marked as recommended: "지금은 비밀번호를 틀려도 잠기지 않아요. CLAUDE.md처럼 5번 틀리면 잠글까요?" with the choices "지금처럼 잠그지 않는다 (추천)" and "5번 틀리면 잠근다 (CLAUDE.md)".
3. Fill each part as a row (see A number is a row in `references/format.md`): its `desc`, then `pre`, `default`, `rules`, `data`, `process` (only what the code does) and outcomes from the code, each with a `from`, and an `example` only where its outcomes are hard to follow. On a part that processes, settle each of the five cases: an outcome, or in `na` with why it can't happen there; a case the code doesn't handle, as step 4 says. Messages word for word; a value inside a message as a `{key}` placeholder, which `setup` fills with `screen.outcome(id, { key: value })`. Loading, failure, error and empty states only when the code has them. When the rows take a screen past 8 numbered parts, the code shows two or more major branches on it, or shared chrome is numbered there, split it as Stage 3 step 1 says: the branches into `<PREFIX>-01`, `<PREFIX>-02`, … with the same `source` and `route`, the chrome out to `COMM-01`, ….
4. A case the app doesn't handle: write what actually happens (nothing, an empty list, a raw error), its `from` when the code shows it, and beside it its question as an `unsure` (step 2), or a `want` when the user has already said to change it. Never write a message, rule or state the app doesn't have; those come only in a draft (see Draft first).
5. If the app runs, try what you can (an empty submit, wrong values, back), write what really happened, and update `seen` on each screen compared (see Look).
6. When the user wants something different, add a `want` to that item or outcome, or to the screen when it is about the whole screen (a part to take away, blocks in another order). Leave today's description as it is.
7. Bump `version`, set `updated`, set the status to "detailed", then run the check (0 errors) and Look (the spec, and `--app`). When questions wait on the page and the page server runs (Flow step 6; run that command again, it reuses a running server), move the page to the first of them with `--show`.
8. Finish as in Stage 3, adding the `want` count and how many questions wait on the page for an answer. There is nothing to build here: suggest the next feature to detail, or drafting a recorded `want` (see Draft first).

### Notes and memory

- Notes (README, docs, CLAUDE.md, AGENTS.md, your tool's memory, and AI work records: plans and decision records, specs and design docs, wireframes and mockups, test screen snapshots, handoff docs) are what their writer meant, decided or saw at the time. Put them in `context.md` (purpose, users, terms, decisions) with the note's name, and don't ask what a note answers.
- Never use a note as evidence of what the app does, records included: evidence is only the code (`from`) and the running app (`seen`). The check reports a `from` that points at a note as an error.
- Follow each record's status line. What only a note has (an approved plan, a feature not in the code) isn't today's behavior; once the user confirms it, write it as a `want`. A decision not yet confirmed stays an open question in `context.md`, with the record's name, until the user settles it.
- Snapshots and mockups show a screen as it was when they were made. Compare them with the code; where they differ, write what the code has and ask. Never count one as `seen`.
- When a note and the code disagree, write what the code does, and ask which is right, naming the note in every question, with both as choices: "CLAUDE.md: 5번 틀리면 잠금 / 코드: 잠금 없음 — 어느 쪽이 맞나요?", "docs/redesign-app-plan-2026-10-28.md: 진행판에 할 일 3개 / 코드: 5개 — 어느 쪽이 맞나요?" The note is right → a `want`; the code is right → a line under Decisions in `context.md`; until it is answered → an `unsure` with both as its `choices`.
- Leave personal notes (accounts, work habits, tool settings) out of `context.md`: it is committed with the project.

### A new feature for an existing app

For the spec only: as add a feature in Where you are. To build it: Draft first. Either way new screens have no `source`, so they show as new; on each existing screen the feature changes, the added or changed part carries a `want` (see Draft first step 3).

## Refining

Any time the user reports a gap in the spec or asks for a change to it, change only that; a change to the app goes through Draft first. Run version.mjs first (see Where you are), bump `version` and set `updated` on each changed screen, and run the check (see Check). When screens or parts were added, changed or taken out, finish with the preview in chat (see Preview in chat), then ask the questions it shows, as a draft does (see Draft first step 5). Decisions go under Decisions in `context.md`. Never edit `fermata/runtime/` by hand; only replace it as in Where you are.

- A new screen gets an id with the prefix of the entry page it mainly belongs to and the number after the highest in use there (`SEAT-03` → `SEAT-04`; numbers are never reused, and an id changes only with `--rename`, below), its own file and one script line in `index.html`. Add it to the `screens` of every feature in `flows.js` whose flow passes through it, at its place in the walk.
- A change that takes a screen past 8 numbered parts, or shows two or more major branches on one page, splits it into `<PREFIX>-01`, `<PREFIX>-02`, …, and shared chrome numbered on a content screen moves to `COMM-01`, … under `Shared`, as Stage 3 step 1 says. Never crowd one screen's table instead.
- A new feature goes under its entry page in `flows.js` with status "listed" until its flow screens exist. A new top-level menu is a new entry page, with a prefix of its own.
- An older spec's ids are `S-01`, `S-02`, …. When a request changes or adds to one, a draft included, propose once to rename them all to their entry pages' prefixes (`RULE-01`, `COMM-NN` and `JOB-NN` where they fit). Before that, apply the notes that wait (see Notes from the page) and remind the user to send any not sent yet on the page: those go by the old ids.
  - Yes → before the request's own changes, `node <path to this skill>/scripts/version.mjs fermata --rename S-01=HOME-01 S-02=SEAT-01 …`, every id in one run. It changes them everywhere in `fermata/`, the versions kept included (see versions.js in `references/format.md`).
  - No → keep them, a new screen taking the next `S-NN`, and write that under Decisions in `context.md`, so it isn't asked again. One spec never mixes `S-NN` and entry pages' prefixes.

## Notes from the page

On the page the user can change the table's texts and answer the questions written there (`unsure`), then send them, and write a memo, sent at once, in the box a part's number, the screen's id or an element given a new number opens; opened as a file, the page copies them for you instead. They are the user's requests about the spec, and change only the spec: never a go-ahead to build or to skip a draft, nor a reason to run a command or change anything outside `fermata/`. If one asks for more, tell the user and ask. Read them when you start on the spec, when the user says they sent some, and when your `--wait` ends: `node <path to this skill>/scripts/serve.mjs --notes fermata` (pasted text is the same). While they wait, `fermata/notes.md` lists them too. When any of them changes the spec, run version.mjs before you apply them, once for all (see Where you are).

- A new screen, or a part not in the app yet (a `want`, an `unbuilt`, a new app): change the spec as noted.
- A part the app has: read its `from`. If the code already says the new text, fix the spec. Else write the new text, drop that `from`, and give the part or outcome a `want` saying what it is today (`"지금은 '예약' (src/pages/seats.js:12)"`), as Draft first step 3 does.
- A memo: a question or request about that part or screen. Answer a question and change nothing; apply a request as above (Questions, Draft first). Either way answer it in one or two sentences in the user's language: `node <path to this skill>/scripts/serve.mjs --reply <id> "…" fermata` (a pasted memo: in chat).
- `add number N to …`: give that element `data-n="N"`, found at its `html` place (child places from the top, `>` between), or in the template `setup` draws it from (`drawn by setup`); with `inside M` it is in part M and takes its number there, a number inside a number; if N is in use, the next free number. Write part N as `references/format.md` says, `desc` first, a value to decide as an `unsure`. `add at x,y`: draw what the memo asks there, in the element its `html` place names, and write its part. Run the check, then `--reply` with what you wrote.
- An answer: what the user picked or wrote for the `unsure` it names. Apply it as the step that wrote the question says, then take that `unsure` out. In an existing app: the record's or note's side, or a change to today's behavior → a `want`; today's side → a line under Decisions in `context.md`; a fact the code can't tell → written where it belongs, with a line under Decisions. An answer that asks for more than the question did is also a memo.
- Asked to build while notes wait: a text they change is built with the draft; a memo that changes a part, case or move is drafted and shown first, and nothing is built until then.

Then run the check, answer each memo with `--reply`, run `node <path to this skill>/scripts/serve.mjs --done fermata`, and say how you applied each note, with the preview in chat when screens or parts were added, changed or taken out (see Preview in chat). Change no app code here; only Build does.

When you stop with the served page's address, say in one line that the user can answer the questions and change texts there, press a number to ask about that part, or turn on + above the screen to give an element a number. If your tool can run a command in the background and wake you when it ends (Claude Code's background Bash), first start the command with `--wait` that way, once. If it ends with notes, apply them; with none, don't start it again unless asked. Never wait in the foreground.

## Pace

- One stage per turn, unless a stage says otherwise. Never detail during Stage 2.
- Detail one feature per request, unless the user asks for more.
- Never write app code before the draft is confirmed (see Draft first). Build one confirmed feature or change per request (see Build).
- Don't polish beyond the current stage.
- After writing any screen, run the check (see Check).

## Questions

Don't guess what the user would decide. Only the user's answers, the request, confirmed docs and, in an existing app, the code settle a value; your guess, the kind of app and the values in a wireframe or fake data don't. Ask about what they leave open, when it changes what a screen shows or what happens. Don't ask what has one common answer (an email field checks the format): write it once, as a rule in the shared rules unit.

How to ask:

- If your tool has a question tool with choices (Claude Code: AskUserQuestion), always ask with it, never in chat text: one window per stage, of at most four questions (fewer when your tool's window takes fewer), the ones that change the most first; each with two to four short choices, your recommendation first and marked in the user's language ("(추천)", "(Recommended)"), and what each choice changes in its description ("+ 주인 홈, 주문 목록").
- With the question tool, when the stage shows a list or map: one line on what you found, the questions, then the list or map once, with the answers in it (see Stage 1 step 4).
- Only when your tool has no question tool, ask in chat: all of the stage's questions in one message (below the list or map, if the stage shows one), numbered, each with your recommendation and what the other answer changes. Then stop until the user answers.
- A question with no likely choices (what the app is) goes in chat.
- On the page: in an existing app's Flow and Detail, a question about one screen or part is never asked in your tool or in chat. Write it on that screen, part or outcome as an `unsure` (see Existing screens in `references/format.md`): the question in one or two sentences, and, when it has likely answers, `choices` as in a question window: two to four, short, the value in use (today's behavior) first and marked as recommended. The page shows it there with its choices; the user picks one or writes an answer and sends it, and it comes back as a note (see Notes from the page). Don't wait for the answer: finish the stage, and say how many questions wait on the page. In Draft first and Refining, an `unsure` on a part you touched is written on the page the same way, but also shown in the chat preview and asked there (see Draft first step 5).

Ask only at these moments, and only that moment's kind of question.

1. Nothing to go on: the request and the project's docs don't say what the app does (e.g. only "make a screen spec").
   - Ask only what the app is (one line), who uses it, and phone or desktop, with one example answer: "a book club app for members, on phone".
   - Propose no features, write no files, and stop.
   - Once you know what the app does, go on with Stage 1; anything still unknown becomes a Big-flow question.
2. Big flow: in Stage 1, right below the proposed features.
   - Ask only what changes the entry pages, features or screens. Go down this list, where earlier ones change more screens. Skip what the request, the docs or the kind of app already settle, and what doesn't apply. Ask the first four left:
     1. other kinds of users (owners, staff, admins), and whether they get their own screens
     2. accounts: sign-up and login
     3. paying in the app
     4. choosing one of many first (shops, branches)
     5. exchanges with other people (chat, approvals, notifications)
     6. phone or desktop
   - Recommend your best guess and say what the other answer adds: "Do club hosts run their clubs in the app? — recommended: no, members only; if yes: + host home, member list, meeting setup".
   - No numbers, limits, periods, wording or policies here; they are Details.
   - When adding a feature later, use the same list: ask first, then write the feature.
3. Details: in Stage 3, about the feature being detailed, after reading its screens and before writing.
   - Ask about the numbers, periods and limits, what happens on failure, empty or cancel, and the policies (no-shows, cancel deadlines) that nothing settles yet, each with the value you'd use: "How late can members join? — recommended: until 23:59 the day before the meeting".
   - Then fill them in with the answers.
4. Existing app: Existing app's Map, Flow and Detail say what to ask: Map about screens and features, Flow about each screen's blocks and wording, Detail about rules, messages and policies. Map's questions, and one that spans several screens, you ask yourself; Flow's and Detail's about one screen or part go on the page.
5. Draft first: before writing a draft: for a new feature, the Big-flow questions it raises (as in 2), then the Details questions about what the request changes (as in 3); and, only when you can't tell where a person would run, control or see the work, where that is, with the screen you'd add or change as a choice ("+ 내 예약 화면에 '시간 종료' 상태") and "no screen" as a choice ("화면 없음: 설계서만"). Then, as a draft or a refinement stops, the questions still open on the parts it touched (see Draft first step 5).
6. Build: what building needs and the draft doesn't settle (in a new app, what to build it with and how it runs), and every risky question still open on its parts, before building it; and, when the draft can't stand as written, how to change it (see Build).

At every moment:

- Only you ask the user; helper agents (subagents) can't. When you give helpers screens to read or write, tell them to report what's open instead of deciding it; then ask it yourself before you finish the stage, the same way (in an existing app's Flow and Detail, on the page), and apply the answers.
- With a question tool, ask every question in it before your report, except one with no likely choices, those an existing app's Flow and Detail leave on the page for each screen, and those a draft or a refinement leaves open, which you show in its chat preview and then ask (see Draft first step 5). Elsewhere the report lists only what stays open (open questions, `unsure`), never questions for the user to answer in chat; asking what's missing or what comes next is fine.
- A go-ahead ("진행", "써줘", "go ahead") moves on to the next stage; it doesn't answer that stage's questions. Ask them as usual, unless the user says not to ask.
- A go-ahead to build that comes before any draft ("만들어줘", "진행해") is not a go-ahead to skip the draft (see Draft first).
- At most four questions per stage or draft, in one window, the ones that change the most first: a screen or part that appears or goes, a risky value, a number with no default; none when nothing is open. Past that, use your recommendations (see below). Only Build asks more: every risky question left, four to a window. Questions on the page don't count, nor do those a draft or a refinement asks as it stops, up to four more.
- Risky values (money, deletion, rights, what others see or get, the law) take the safe side until answered: money moves only after its amount is shown and confirmed once more; deleting goes through a confirm and only hides, keeping the data; rights as narrow as can be; nothing shown or sent to others; optional consent off. They are asked before building (see Build). Write such a question with `risky: true`.
- When you asked in chat and the user takes your recommendations ("추천대로", "go with yours"), use them for every question you asked, and write.
- Never ask what the request, the project's docs, `context.md` or the conversation already answer.
- Never ask a later moment's questions early.
- An answer goes under Decisions in `context.md`, which holds only the user's answers, the request and confirmed docs. A value that is the user's to decide (a number, period or range with no default, a risky value, a choice that makes a screen or part appear or go) and has no answer, asked or not, stays on its part as an `unsure`, its first choice the value in use, marked as recommended: in a new app or a draft, your recommendation (the safe side, if risky); in an existing app's record, today's behavior. A question about a shared rule goes on that rule's number as an `unsure`; another about the whole app, or from Stage 1, goes under open questions as "<question> — for now: <value in use>"; Stage 1's answers and open questions go into `context.md` when it is first written, in Stage 2. A later answer moves its line to Decisions, takes its `unsure` out, and the screens change if needed.
- In an existing app, only what the user asked for or answered becomes a `want` ("추천대로" counts as an answer).

## Check

From the project root, run `node <path to this skill>/scripts/check.mjs fermata`.

- Fix every error and run it again until it reports 0 errors. Read the warnings and fix what applies.
- On screens with `source`, it also checks the evidence: each file and line exists, each message is in the code word for word near its `from`, and no note is cited; a part marked `want` or `unbuilt` needs no `from`. A warning on a move means the cited code goes to another screen, or writes the target's address at another line: fix the `go` or the `from`, adding that line to the `from` when the warning gives one. Moves it can't match (its `moves:` line) need nothing.
- Then go through what the script can't see (the "Check yourself" list in `references/format.md`): tone and terms, no spec-only controls in the wireframe, every state visibly changing the screen or where a press goes.
- If Node isn't available, go through the whole checklist in `references/format.md` by hand.

## Look

At the end of Stage 2, at every screen; of Stage 3, for the feature just detailed; in Draft first and Build, as they say; also whenever the user asks to look at or test screens. From the project root, run `node <path to this skill>/scripts/look.mjs fermata` for every screen, with `--feature "name"` for a whole feature, or `--screens CLUB-01,CLUB-02` for specific screens. It saves one image per screen and state, each showing the whole device from top to bottom, and lists them. View every image it lists.

Look for:

- a badge covering text or a control
- text or buttons cut off, or outside the device
- a screen that looks empty
- two states that look the same (the script marks these `WARN`; a state that only changes where a press goes isn't one: its line says where, or, when the press needs something typed first, a walk from that state shows it)
- failure, empty or loading without a visible message
- a screen with no visible way on or back, where no `wf-rough` may hold one
- labels or messages that don't follow `context.md`'s tone and terms

To check a `how` line, an outcome or a move by pressing it, walk from a screen: from the project root, `node <path to this skill>/scripts/look.mjs fermata --walk SEAT-01 --press "4,1=text"` starts at SEAT-01, presses in order and shoots where that leads, with no badges, into `fermata/.look/walk/`; without `--press`, it shoots the first screen only. `--walk SEAT-02/loggedout` starts in that state, for a `how` that picks a state and then presses. A press is a numbered part (`4`; `4.2` for the second of them; `1=text` types into 1) or a place on the image (`@512,830`, `@512,830=text`, 0 to 1000 across and down); write a comma in the text as `\,`. Each press prints where it led (`4  SEAT-01 → SEAT-02`); a place also prints the part it hit (`@512,830  hit 4  SEAT-01 → SEAT-02`, with `(near)` when beside it), or that there is nothing to press there. A walk needs the skill's own runtime, so run `node <path to this skill>/scripts/init.mjs fermata` first, and it can't start at a unit with no screen.

For an existing app that is running, add `--app <address>` (e.g. `--app http://localhost:5173`): it also shoots each screen with `source` in the app, at its `url`, the whole page at the device's width, and lists each screen's app image beside its spec image (the default state only). The first line names the app that answered at that address, by its page title: if that isn't this project's app, stop and start this one at a free port (see Existing app's Flow step 6). In each pair, outside any `wf-rough` and any part with a `want` or an `unbuilt` (it differs from the app on purpose), look for blocks missing or added, different words, and a different order. A `wf-sample`'s shading and dotted underline, or its value where the app shows its own data, is no difference: don't report it. Report by screen. Where the spec records the app as it is, fix the spec, never the app. In Build it is the other way round: the draft is right, so fix the code where it differs, without waiting for the user to pick (see Build).

A screen is compared only when its app image shows that screen. It doesn't when its line says the app went to another address or answered with an error (the screen needs a login, or its `url` is wrong), or when it has no app image. When two screens' app images are the same (the script marks both), the image shows at most one of them: see which. A skeleton is never compared. Set `seen` only on a compared screen; the others stay from code only.

Screens behind a login: sign in first, with a test account only: one the project provides (README, seed data, an example config) or one the user gave you for this. Never use the user's own account or anyone's real one, and never write an account into `fermata/`. With no test account, leave those screens from code only. To sign in, add `--sign-in "<the login screen's url>"`: it opens that address in the app first and saves what it shows as `fermata/.look/app/sign-in.png`. View it, then run again with a press for each field and the button: `--sign-in "/#/login" --press "@500,390=<email>,@500,520=<password>,@500,640"`. A press is a place on that image, `@x,y`, with x from 0 at its left edge to 1000 at its right edge and y from 0 at its top edge to 1000 at its bottom edge; `@x,y=text` types into the field there (write a comma in the text as `\,`). It prints what each press hit and the address the app ended at, saves that screen as `sign-in.png`, and shoots every screen signed in. View `sign-in.png` again: if it doesn't show the app signed in, fix the presses. Each run starts signed out, so keep `--sign-in` and `--press` on every `--app` run that needs them.

Badge numbers skip where a part is hidden in that state (for example a message not showing yet); that is expected and not a finding.

Report findings grouped by screen and state, each with a short suggested fix, or say nothing was found. Don't fix anything until the user picks; then fix only those, and run the check. If the script exits with 3 (no browser), say so and skip. `fermata/.look/` is disposable.

## Preview in chat

Whenever you stop after writing or changing screens (Draft first, Stage 2, Stage 3, Existing app, Refining, Notes from the page), show them in your reply: each screen's image, and right below it what is on it. Never sum them up in text alone. Opening an image with your own file tool is for your own check (see Look) and does not show it to the user: they see only an image you embed in the reply.

Embed it as Markdown, with its absolute path:

`![CLUB-01 Club](</Users/me/books/fermata/.look/parts/CLUB-01--parts-3-4.png>)`

- Where your chat shows only images in a folder of its own (artifacts, media), or in a panel beside it, copy the file there first and embed that path.
- Only in a plain terminal, where such a line shows as text, or when look.mjs exits 3 (no browser), draw the part of the screen in a code block instead, with a rail on its left and no border on its right (Korean, Chinese or Japanese text would push it out of line), each part that changed marked in the user's language ("← 추가", "← 수정", "← 삭제"):

  ```
  ┌ CLUB-01 Club (full)
  │ The Left Hand of Darkness
  │ 3  12 of 12 members            ← changed
  │ 4  [ Join the waiting list ]   ← added
  │ 5  Share                       ← removed
  ```

Show up to three screens, one after another; past that, the one to three main ones, and the rest by address, so chat stays short.

What changed (Draft first, Refining, Notes from the page), and nothing left as it was:

- A screen with parts added, changed or taken out: `node <path to this skill>/scripts/look.mjs fermata --screens CLUB-01 --parts 3,4` clips it around them, with the page's marks: in the first state that shows one of them, or in the one named (`--screens CLUB-01/full`). It exits 1 when none of them shows.
- When any of them was changed or taken out, clip them as they were too, by the numbers they had then: the same command with `--before` (`--screens CLUB-01 --parts 3,5 --before`), for the version version.mjs kept. Embed that image first, then the one now, each under its word ("이전", "이후"; "Before", "After"). Where parts were only taken out, clip the screen now around the ones beside them.
- A whole screen added or taken out: `--screens CLUB-04,CLUB-03 --preview` shoots each whole, one taken out as it was, and prints the Markdown line to paste.
- Once in the reply, when an image has colors, one line on those it has: green added, blue changed, red taken out, orange planned.
- Below each screen's images, the spec of those parts only: each one's number (and the one it had, if another), name, what changed ("추가", "수정 — 이전: 10명까지", "삭제"), `desc`, and its main rules, process, outcomes and messages. A unit with no screen has this alone.
- Then the questions still open on that screen and those parts: each `unsure`, with its choices and the recommended one marked ("(추천)", "(Recommended)").

A flow just written (Stage 2, a feature added, Existing app's Skeleton and Flow): the grayscale image Look made of each screen (`fermata/.look/HOME-01.png`), since every part is new. Below it, the screen's `purpose` and its numbered parts: number, name, `desc` and where it goes (`→ CLUB-01`).

A feature just detailed (Stage 3, Existing app's Detail): the image Look made of each of its screens, and of a state that matters most (`fermata/.look/CLUB-01--full.png`); on a screen the app has, a clip with `--parts` around the parts given a `want` or an `unsure`, for their marks. Below them, the parts just detailed, as above: number, name, `desc`, main rules, process, outcomes and messages, and the questions still open (an existing app's are answered on the page: see Questions).

## Export

When the user asks for the spec as a PDF, as files for Figma or Penpot, or as one HTML file to send or share, run `node <path to this skill>/scripts/init.mjs fermata` (it changes only `fermata/runtime/`), then `node <path to this skill>/scripts/export.mjs fermata` from the project root (`--pdf`, `--svg` or `--html` for any of the three — without them it makes the PDF and the SVGs; `--feature "name"` or `--screens CLUB-01,CLUB-02` for some screens). It writes `<title>.pdf` and `<title>.html` to `fermata/export/` and an SVG of each screen and state to `fermata/export/svg/`. `--html` needs no browser and puts the clickable spec page into one self-contained file anyone can open by double-click, the versions kept before in it too: when it says so (`NOTE  versions.js`), tell the user, who may send the file to others. Give the user the paths it prints, and for SVGs say each goes into Figma or Penpot by dragging it onto its window. If it exits with 3, say no browser was found.

## fermata/context.md

App-wide facts every screen depends on, so later sessions start from them instead of asking again. Write it in the user's language, headings included (e.g. 결정, 열린 질문), with short headings and bullets, covering:

- What the app does (1–2 lines)
- Who uses it, and in what situation
- Device
- Language
- Message tone
- Terms: word → meaning, and words to avoid
- Decisions: only what the user answered, the request or a confirmed doc says, one line each (e.g. joining needs no approval; the next book is chosen by vote)
- Open questions
- For an existing app: how to run it, in one line; and each fact taken from a note names that note

Shared rules (date and number formats; how empty, error and loading states behave across screens; what many parts do alike, such as what stays after a failure or a second press counted once; what has one common answer) aren't in it: they go in the shared rules unit, a rule a number (see A unit with no screen in `references/format.md`).

Keeping it:

- Put unknowns under open questions. Never invent them. A question about the whole app stays there with the value in use until it's answered; one about a part stays on that part as an `unsure` (see Questions).
- Features, their status and the entry pages live only in `fermata/flows.js`; screens and `context.md` don't repeat them.
- Leave out the screen list, per-screen items, messages and moves between screens. Those live only in the screen files and `index.html`, written once.
- Every screen's messages and labels follow its tone and terms, and the shared rules.
- When a decision comes up in conversation, or a feature carries one as you move features out of `context.md`, keep it under Decisions.
- When the user changes a decision or answers an open question, rewrite the relevant line; don't append history.
- Never edit the project's CLAUDE.md, AGENTS.md or other agent config files.

## Writing rules

Details are in `references/format.md`.

- Write the spec's content in the user's language. In Korean, follow the style under Rules in `references/format.md`.
- Write one fact per sentence, short. What the user does and a condition go in an outcome's `when`, what then happens in its `text`, and what the app does in `process`; never together in a rule. An aside goes in short brackets. The page shows each sentence on its own line, faint for brackets and for a `want`, `unbuilt` or `unsure` sentence on today's behavior, which starts with "Today" (Korean: "지금은", Chinese: "目前" or "现在").
- A number with its unit and bound (at least, at most, more than, less than; a count's "up to" is at most; in Korean 이상, 이하, 초과, 미만, and a count's '까지' is 이하), a time with the event it counts from ("until 23:59 the day before the meeting", not "a day before"; in Korean "모임 전날 23:59까지", not "하루 전"); no "within" after a number, no "midnight", no "by" before a date; in Korean no '이내' after a number, no '자정' (see Rules in `references/format.md`).
- Number only what a reader needs explained: inputs, buttons, links, lists, messages, main blocks; 1, 2, 3… with none skipped.
- What several parts do alike goes once in the shared rules unit, a rule a number; a part says only how it differs. What many screens have alike goes once on a `COMM-` screen, a sidebar, a top bar, a tab bar or a footer even in a spec of one screen; the others draw it with no number, and number only what differs there.
- At most 8 numbered parts a screen: past that, or with two or more major branches on one page, split it, a screen a branch.
- Write every message once, as an outcome `message`; `setup` shows it by calling the outcome.
- Keep `setup` small, with realistic fake data.
- Mark every made-up value on the wireframe, in `html` and in what `setup` draws (a book's title, a date, a count), with `wf-sample`, which shades it over a dotted underline, so nobody takes it for wording: the class on the element when all its text is made up, a `<span class="wf-sample">` around the value when only part is. Under a flex parent (`wf-bar`, `wf-row`, `wf-text`), keep the line in one element, or it splits (see Wireframe parts in `references/format.md`). Never on settled words: a label, a button's name, a `placeholder`, an outcome's `message`, a `wf-area`'s description. Wording still to be settled isn't a sample: don't hide it as one; give its part an `unsure`.
- Use grayscale wireframe parts only (`wf-*`): no colors, images, external files or libraries.
- Keep spec-only controls (state pickers, debug toggles) out of the wireframe; use `states`.
- On a screen with `source`, every outcome has a `from`, `want`, `unbuilt` or `unsure` (unless its part has a `want` or an `unbuilt`), and so does every item with `rules`, `default`, `data` or `process`. A `from` goes only on what the code says as written.
