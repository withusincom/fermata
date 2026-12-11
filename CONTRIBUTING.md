# Contributing

For a large change, open an issue first.

## Tests

Run them from the repository root, with Node 18.8 or later and nothing to install:

```sh
node --test
FERMATA_TEST_BROWSER=1 node --test
```

The second runs the browser tests too, with Chrome, Chromium, Edge or Brave. For another browser, set `FERMATA_BROWSER` to its program.

## Code

- The scripts use only Node's built-in modules, with no dependencies, and run on Node 18 or later.
- If you change `skills/fermata/assets/runtime/`, raise the version on the first line of both files, `fermata.js` and `fermata.css`. Then bring the examples up to date:

  ```sh
  node skills/fermata/scripts/init.mjs examples/book-club
  node skills/fermata/scripts/init.mjs examples/book-club-en
  node skills/fermata/scripts/init.mjs examples/seat-booking/fermata
  node skills/fermata/scripts/init.mjs examples/seat-booking-en/fermata
  ```

- That version is also `version` in `.claude-plugin/plugin.json` and in the root `plugin.json`, and the newest heading in `CHANGELOG.md`; tests keep the five equal. People who installed the Claude Code plugin get a change only when it is raised, so raise it in a release that changes anything under `skills/fermata/`. With Claude Code installed, `claude plugin validate . --strict` checks the two manifests in `.claude-plugin/`.
- The root `plugin.json` is the manifest Codex reads, and it holds the listing for OpenAI's plugin directory. The ZIP to upload there, named after the release:

  ```sh
  zip -r -X fermata-0.1.0.zip plugin.json skills docs/images/logo.svg docs/images/logo-dark.svg README.md LICENSE -x "*.DS_Store"
  ```

- `SKILL.md` has at most 500 lines, and its description at most 1024 characters.

## Docs

`README.md` and `README.ko.md` say the same things. Change both together.
