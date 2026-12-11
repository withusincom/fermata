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
- Changes come in by pull request, and merge once CI's "All checks" passes.
- Note each change people will notice on a line of its own under `## Unreleased`, at the top of `CHANGELOG.md`.
- A pull request that changes `skills/fermata/`, `.claude-plugin/` or `plugin.json` is a release. In it, run:

  ```sh
  node tools/release.mjs patch
  ```

  or `minor` for a new feature or a change in how fermata is used. It raises the version everywhere it is written, turns `## Unreleased` into the version's heading, updates the examples' runtime and runs the tests. Without it, CI's Version job fails. Plugin users get a change only when the version goes up, while the Skills CLI and the website take `main` as it is.
- Once it merges, the release workflow tags the version and makes its GitHub release, with that version's section of `CHANGELOG.md` as the notes.
- With Claude Code installed, `claude plugin validate . --strict` checks the two manifests in `.claude-plugin/`.
- The root `plugin.json` is the manifest Codex reads, and it holds the listing for OpenAI's plugin directory. The ZIP to upload there, named after the release:

  ```sh
  zip -r -X fermata-X.Y.Z.zip plugin.json skills docs/images/logo.svg docs/images/logo-dark.svg README.md LICENSE -x "*.DS_Store"
  ```

- `SKILL.md` has at most 500 lines, and its description at most 1024 characters.

## Docs

`README.md` and `README.ko.md` say the same things. Change both together.
