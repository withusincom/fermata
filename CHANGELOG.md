# Changelog

## 0.8.0 (2026-12-30)

- A draft, and a later change to the spec, now ends with a preview in chat of only what changed: the part of the screen it is on, as an image or, in a terminal, as lines of text, and under it the spec of the parts added, changed or removed. The questions still open show on their parts there, each with its choices and a recommendation, and the agent asks them as it stops, so you can answer in chat without opening the page. The draft itself is still written in `fermata/` first.
- `look.mjs fermata --screens CLUB-01 --parts 3,4` clips a screen's image around the parts with those numbers, into `fermata/.look/parts/`, and keeps the images already there. Name a state to clip it in that one (`--screens CLUB-01/full`); without one it takes the first state that shows any of them.

## 0.7.0 (2026-12-30)

- A sidebar, a top bar, a tab bar or a footer now always goes on a screen of its own under Shared (`COMM-01`, …), even in a draft of one screen, and no other screen numbers it.
- A page that does several jobs (search and filters, a list and its bulk actions, a detail or edit panel, tabs, dialogs) is now split into a screen for each, with its entry page's letters (`SEAT-01`, `SEAT-02`…), as soon as it is drafted, detailed or changed. A screen has at most 8 numbered parts, down from 12.
- The check warns when a screen has more than 8 numbered parts, and when two screens or more describe the same part with the same move, down from four, in a spec with `S-01`, `S-02`… too. It also warns when a screen numbers a sidebar, a top bar, a tab bar, a header or a footer of its own, by the part's name, in an `<aside>`, or in a `<nav>` that goes to another entry page's screens.

## 0.6.0 (2026-12-29)

- Spec page: the part you are reading is tinted on the wireframe, its number ringed and its row marked in the same amber: the row under the pointer or the keyboard's focus, or else the part picked, or the one you have scrolled to. A press goes through the tint, and it is not on paper, in exports or in Look's images.
- A screen's id now starts with the letters of its entry page, one for each of the app's top-level menus and each entry screen outside them (`HOME-01`, `SEAT-01`, `AUTH-01`), and no two entry pages share them. A screen that several features use has one id, under the entry page it mainly belongs to.
- `version.mjs --rename S-01=HOME-01 S-02=SEAT-01 …` changes the ids of a spec's screens in one run, two that change places too: the screen files, `index.html`, `flows.js`, every move, `context.md`, the page's talk and every version kept. It makes no new version, and with anything wrong, or notes from the page still waiting, it writes nothing. For a spec with `S-01`, `S-02`… the agent offers it once; say no and the spec keeps its ids.
- The check warns when two entry pages share their letters, when a spec mixes `S-01`, `S-02`… with the new ids, and when a screen's letters are no entry page's.

## 0.5.0 (2026-12-26)

- Spec page: the line at the top says what the colors on the page stand for, a dot and a word each (Added, Changed, Removed, Confirmed · Unbuilt, Planned): only those the screen or the overview shows now, and none where it shows none. In the overview, the counts of what is unbuilt and planned have their colors' dots too.
- Spec page: a part or a screen a version removed shows its name and what it did, and Details under them shows the rest of it, its rules, outcomes and so on. The PDF still prints all of it.
- Spec page: a screen with questions to confirm lists where they are at the top of its spec, its id for its own and the numbers of its parts, each with the "?" or "!" it has until it is answered. Press one to go to its question, with its part in view on the wireframe.
- Spec page: a state's button shows only what belongs to that state, on the wireframe, its numbers and the spec: pick Couldn't join and what is left is the Join button and what happens then. The first state has what a user meets and can make happen, and a part that a press opens comes with its row. The page tells it from the screens as they are; `states` on a part or an outcome, and `data-state` on an element of the wireframe, say it where it can't. A question to confirm, and a line of the overview, open the state they are in. The PDF still prints all of the spec, and Look's images and the SVGs still number all that shows.
- Spec page: where the spec is under the wireframe, it is as wide as the wireframe, their sides in line, or as the window where that is narrower. The box to write to the AI in stays as wide as the spec at most.
- What many screens share, such as a sidebar, a top bar or a tab bar, is now drawn and described once, on a screen of its own under Shared (`COMM-01`, `COMM-02`…), and the other screens leave it out of their table. A screen that holds a lot (tabs, panels, dialogs, several areas, more than 12 numbered parts) is written as several, by area.
- The check warns when four screens or more describe the same part with the same move, and when a screen has more than 12 numbered parts, and reports a `states` that isn't one of the screen's. A `COMM-` screen needs no way in or out, and its moves count as a way on from every screen. Specs with `S-01`, `S-02`… get no warning about parts described on several screens.

## 0.4.0 (2026-12-26)

- The spec now keeps its versions. Before the agent changes a spec, `version.mjs` keeps it as it is in `fermata/versions.js`, and the change is the next version (v2, v3…). Pick an earlier version beside the spec's title to open its screens as they were, clicks included, to read only; it works opened by double-click too. A spec with no versions kept looks and works as before.
- Spec page: what a version changed since the one before is marked, on the wireframe's numbers, in the spec, on the tabs and cards, and in a list in the overview: added in green, changed in blue with the earlier text, and removed in red and struck through. A removed screen still opens. The Changes button beside the version hides the marks, and a part whose number only moved isn't marked.
- A draft you confirm and leave to build later ("The draft is confirmed, build it later", "시안 확정, 구현은 나중에") is marked Confirmed · Unbuilt, in purple, until it is built (`unbuilt` in the screen files), and so is a part left out of a build. The overview and the check count them.
- Building a draft no longer raises the `version` of its screens, so what the draft changed stays marked once it is built.
- Export: the PDF and the SVGs carry the marks, and a PDF of the whole spec ends with the removed screens. The file `--html` makes has the earlier versions in it too, removed text included, and the command says so.
- The check covers `versions.js` and `unbuilt`, and warns when a screen was changed twice with no version kept in between, or has the id of a screen removed earlier.
- Wireframes now tell sample data from final wording: a made-up value, such as a book's title, a date or a count, is gray with a dotted underline (`wf-sample`) and says "Sample text" when you point at it. The SVGs draw the dotted line too, and the agent builds a place for the real data instead of that text.

## 0.3.0 (2026-12-23)

- Spec page: the page now fits the window. The menus stay at its top, and under them the spec and the wireframe each scroll on their own, the wireframe going along as you read. Where the spec is under the wireframe, in a narrow window or with the wireframe at 100%, it is a floating panel at the window's bottom that never covers the wireframe, and the handle at its top folds it to one line.
- Spec page: hover over a number on the wireframe to see its part's description in a tooltip beside it, your changes included, even while the spec is folded. A long one fades out at its bottom; press the number to read it all in the spec.
- Screen ids now show what each one is, where all of them used to be `S-01`, `S-02`…: an area's letters and a number for a screen (`AUTH-01`, `SEAT-01`, `CLUB-01`), `RULE-01` for the shared rules, and `JOB-01`, `JOB-02`… for work with no screen. A spec that has `S-01`, `S-02`… keeps its ids and works as before. The check warns about an id that doesn't fit its unit, such as `JOB-01` on a screen; exporting every screen's SVG removes the files of screens and states that are gone under the new ids too; and the examples use the new ids.

## 0.2.0 (2026-12-22)

- A new rule, message or state now gets a draft even when the request or the project's notes give its numbers ("Lock the login after 5 wrong passwords" with the policy in `CLAUDE.md`) or the project has no `fermata/` folder yet, and the agent no longer offers skipping the draft as a choice.
- Look no longer warns that a state looks the same as another when it only changes where a press goes: it presses in both states and says where the press goes instead (`same image as Logged in · Free (ok): 6 goes to S-01, not S-05`). A state that changes nothing is still marked.
- A walk can start in a state, for a `how` that picks a state and then presses: `look.mjs fermata --walk S-04/loggedout --press 6`.
- Spec page: the spec scrolls with the window, and the wireframe stays in view beside it; no part of the page scrolls in a box of its own. In a laptop's window a desktop screen's wireframe is shown smaller beside the spec instead of under a panel that covered its right side; the button before + says how much ("82%"), and pressing it shows the wireframe at its own size above the spec.
- Spec page: a wireframe taller than the window shows its top first; as you read down the spec, or pick a part, it moves just enough to show that part's number.
- Spec page: the spec's title is first on the line at the top of the window, and opens an overview: how many screens, planned changes and questions there are, the planned changes and the questions by screen, each opening its screen at its part, and a table of every screen. Once a screen's head has scrolled away, its id and name stay at the line's right end.
- Spec page: easier to read: text on 22px lines; every field's text on a screen starts on one line; outcomes in two columns, only the condition bold and the message as a light chip; no full stop at the end of a line, which comes back while you change the text and on paper; a part with nothing but its name on a low row; and gray text dark enough to read on every ground.
- Spec page: a screen entered from more than five screens lists five and a line that shows the others where they are; whether a screen was checked in the app stands beside its version.
- Spec page: `<html lang="zh">` (and `zh-CN`, …) shows Chinese table and overview labels; Chinese sentences ending in `。`, `！` or `？` split onto their own lines without spaces after them (with a line's trailing `。` hidden on screen and kept in the text and PDF), and `目前` or `现在` marks today's behavior in a `want` or `unsure`.
- Export: `export.mjs fermata --html` packs the clickable spec page, its runtime, flows and screens into one self-contained HTML file in `fermata/export/` to send or share, with no browser needed to build it.

## 0.1.2 (2026-12-14)

- A message that counts something no longer shows "Try again in 1 minutes.": the draft words it to read right for every number, and Build fixes one that doesn't before building it.
- The notes file that waits in `fermata/` is now kept out of git: `serve.mjs` adds `notes.md` to `fermata/.gitignore`, so `git add -A` no longer takes in what you wrote on the page.
- Spec page: with + on, what you write for a new number and don't send stays with its element: pressing another element gives that one the next number in an empty box, and the first keeps its number, dashed, and your words, after the page reloads too; a number being sent is no longer given again to the next element you press.

## 0.1.1 (2026-12-13)

- The skill tells the agent to run each of its scripts as one plain command and to write files with its file tools, not through the shell, so Claude Code's permission prompts show commands you can read and allow once.
- When detailing a feature, the skill marks it "detailed" before running the check, so the check reviews the rows just written instead of skipping them.
- The check warns when a message is only part of a longer text in the app's code, such as "saved" where the app says "Not saved", and shows the whole text; such a message used to pass.
- Exporting SVGs of every screen no longer deletes your own files in `export/svg/`: it removes only files named as a screen's or a state's.
- Export and Look give each state its own file when state names are in another script (오류, 로딩) or differ only in case; such states used to write over each other's SVG and image.
- Look asks the browser once more, in the same tab, for an image it didn't give within 15 s, instead of failing that shot; seen on Windows on an app's page that keeps a request open.
- `serve.mjs` moves on to the next port when the system won't let it listen on one from 1024 up (EACCES, which Windows can give for a port another program holds or one it keeps reserved), as it does for a port in use, instead of stopping with "can't listen on 127.0.0.1".
- Spec page: in a narrow window, the bar for your changes to the table no longer comes up over the talk box's Send, and Send takes one press while you are still changing a text in the table.
- Spec page: what you wrote in a talk box and didn't send is still there after the page reloads as the agent finishes, in the boxes you had closed and on other screens too.
- Spec page: a question in the talk box that your agent hasn't read a few seconds after you sent it says so, with what to tell it in chat, in place of the three dots; one it finished without answering gets a small check; and an answer that came while the page was cut off from the server shows once it is back.
- Spec page: in a low window the talk box keeps its line to write in and Send inside it; the line takes no more than a memo holds, instead of cutting a longer one as it is sent; a send that fails while you write more keeps both texts; the talk stays where you are reading as answers come; a part's number in the table and the screen's id open the box from the keyboard; a question sent from another tab waits with the dots in every tab; and an answer that comes before the server's word on a send is no longer dropped.
- README: a draft measured on a larger app, how many permission prompts to expect on first use, and how to allow the scripts.

## 0.1.0 (2026-12-11)

- First release.
