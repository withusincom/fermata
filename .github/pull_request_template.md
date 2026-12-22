## What and why



Closes #

## Checks

- [ ] Targets `develop`, or `main` if it changes only docs, the website, tests or CI
- [ ] `node --test` passes
- [ ] `FERMATA_TEST_BROWSER=1 node --test` passes, if it changes the page or a script that opens a browser
- [ ] `README.md`, `README.ko.md` and `README.zh-CN.md` changed together
- [ ] A line under `## Unreleased` in `CHANGELOG.md`, if people will notice the change
