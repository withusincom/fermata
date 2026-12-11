# Security

## Reporting a vulnerability

Report it privately: on GitHub, open this repository's Security tab and choose Report a vulnerability. Please don't open a public issue for it.

## Supported versions

Fixes go into the latest version only.

## Where to look

- `serve.mjs`: the local server it starts for the spec page.
- `look.mjs` and `export.mjs`: the browser they start on this computer.

## Not a vulnerability

The screen files in a `fermata/` folder are code. The scripts run them to read them, and the spec page runs them in your browser too. A `fermata/` folder someone else made is their code: what it does when you run it is not a vulnerability in fermata. Treat it as you would their code.
