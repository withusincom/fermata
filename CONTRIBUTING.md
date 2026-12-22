# Contributing

For a large change, open an issue first.

Code of conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Tests

Run them from the repository root, with Node 18.8 or later and nothing to install:

```sh
node --test
FERMATA_TEST_BROWSER=1 node --test
```

The second runs the browser tests too, with Chrome, Chromium, Edge or Brave. For another browser, set `FERMATA_BROWSER` to its program.

## Code

- The scripts use only Node's built-in modules, with no dependencies, and run on Node 18 or later.
- With Claude Code installed, `claude plugin validate . --strict --profile directory` checks the two manifests in `.claude-plugin/` and the local plugin directory requirements.
- The root `plugin.json` is the manifest Codex reads, and it holds the listing for OpenAI's plugin directory. The ZIP to upload there, named after the release:

  ```sh
  zip -r -X fermata-X.Y.Z.zip plugin.json skills docs/images/logo.svg docs/images/logo-dark.svg README.md PRIVACY.md LICENSE -x "*.DS_Store"
  ```

- `SKILL.md` has at most 500 lines, and its description at most 1024 characters.

## Branches and releases

`main` is what people have: the Skills CLI, the plugin and the website take it as it is. `develop` gathers the next release.

- One change is one issue, and one release is one milestone, named `vX.Y.Z`. What goes out is decided by putting issues in the milestone.
- Pull requests for features and fixes go to `develop` and merge by squash. Note each change people will notice on a line of its own under `## Unreleased`, at the top of `CHANGELOG.md`.
- A change to the docs, the website, the tests or CI that leaves `skills/fermata/`, `.claude-plugin/` and `plugin.json` alone can go straight to `main`. Then merge `main` into `develop`.
- Pull requests merge once CI's "All checks" passes.

To release, once the milestone's issues are done:

1. Branch `release/X.Y.Z` from `develop`, and in it run:

   ```sh
   node tools/release.mjs minor
   ```

   That is for a new feature or a change in how fermata is used; when the release only fixes things, run it with `patch`, or with the version itself. It raises the version everywhere it is written, turns `## Unreleased` into the version's heading, updates the examples' runtime and runs the tests.
2. Open a pull request into `main`, and merge it with a merge commit. The release workflow then tags the version and makes its GitHub release, with that version's section of `CHANGELOG.md` as the notes.
3. Merge `main` into `develop`, with a merge commit.

For a hotfix, branch `hotfix/<name>` from `main`, fix it there and run `node tools/release.mjs patch`. Open a pull request into `main` and merge it with a merge commit, then merge `main` into `develop`.

Releases, hotfixes and merges of `main` back into `develop` take a merge commit, never a squash: a squash leaves `develop` out of `main`'s history.

CI's Version job checks pull requests into `main`: when `skills/fermata/`, `.claude-plugin/` or `plugin.json` changed since the last tag, the version must be higher. Plugin users get a change only when the version goes up.

## Docs

`README.md`, `README.ko.md` and `README.zh-CN.md` say the same things. Change them together.
