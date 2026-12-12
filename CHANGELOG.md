# Changelog

## Unreleased

- The skill tells the agent to run each of its scripts as one plain command and to write files with its file tools, not through the shell, so Claude Code's permission prompts show commands you can read and allow once.
- README: a draft measured on a larger app, how many permission prompts to expect on first use, and how to allow the scripts.
- Exporting SVGs of every screen no longer deletes your own files in `export/svg/`: it removes only files named as a screen's or a state's.
- Export and Look give each state its own file when state names are in another script (오류, 로딩) or differ only in case; such states used to write over each other's SVG and image.
- When detailing a feature, the skill marks it "detailed" before running the check, so the check reviews the rows just written instead of skipping them.

## 0.1.0 (2026-12-11)

- First release.
