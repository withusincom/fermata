# Privacy Policy

Effective date: December 22, 2026

fermata is a local developer tool and agent skill that writes and checks clickable screen specs (`fermata/`) inside your software project.

## Data collection and sharing

fermata collects, transmits, and sells **no personal data** and **no usage data**:

- No user accounts, telemetry, analytics, crash reporting, or remote servers operated by fermata.
- Neither the skill, its Node.js scripts, the generated spec pages, nor the documentation site (`withusincom.github.io/fermata/`) sends data to the authors or to any third party.
- When you use fermata with an AI coding agent (such as Claude Code, Codex, Cursor, Windsurf, or Gemini CLI), your prompts and the project files your agent reads are governed by that AI provider's own privacy policy.

## Local execution and network access

All fermata scripts run on your computer inside your project:

- `init.mjs`, `check.mjs`, and `version.mjs` read and write files inside your project folder only and open no network connections.
- `serve.mjs` listens on `127.0.0.1` (loopback only, never exposed to other machines on your network) so the spec page in your browser can live-reload and send notes back to your local agent. When run with `--app <address>`, it checks that local app address. When run with `--run "<command>"` and nothing answers at `--app`, it starts your app locally with that command, writes the app's output to `fermata/.serve/app.log`, and stops the process when the server stops.
- `look.mjs` and `export.mjs` start a local headless browser (Chrome, Chromium, Edge, or Brave) to capture screenshots, SVGs, or a PDF of your local `fermata/index.html` (and of your local `--app` address when `--app` is passed). `export.mjs --html` bundles a single-file HTML spec without starting a browser.
- When using `look.mjs --app --sign-in` on screens behind a login, use a disposable local test account only — never real user credentials — and never store credentials inside `fermata/`.

## Data retention and your control

fermata retains nothing outside your computer:

- **Project files**: Screen specs, notes, screenshots, server logs, and exports stay inside your project's `fermata/` folder (`screens/`, `flows.js`, `versions.js`, `context.md`, `notes.md`, `.look/`, `.serve/`, `export/`) until you edit or delete them. For Replay, `serve.mjs` also keeps the spec's files as they were at each of its latest steps (at most 200 steps and 16 MB) in `.serve/replay/`, text you have since removed included; delete that folder to clear them.
- **Browser storage**: Draft edits and unsent notes you write on a spec page are stored locally in your browser's `localStorage` (and `sessionStorage` across reloads) under keys beginning with `fermata-` until you send, undo, or clear them in your browser.
- **Temporary files**: Temporary browser profiles and print files created by `look.mjs` and `export.mjs` in your operating system's temporary folder are automatically deleted when each run finishes.

## Children

fermata is a software development tool and is not directed at individuals under 18.

## Contact

For questions or requests about this policy, open an issue at https://github.com/withusincom/fermata/issues. To report a security vulnerability privately, see `SECURITY.md`.
