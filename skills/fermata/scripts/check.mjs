#!/usr/bin/env node
// fermata check: checks a whole spec folder.
//   node <skill>/scripts/check.mjs [dir]      (dir defaults to ./fermata)
// Exit codes: 0 no errors, 1 errors, 2 the folder or its index.html can't be read.
// Node 18+, no dependencies. Screen files and flows.js run in a sandbox with a stub
// `fermata` (sandbox.mjs); `setup` is never run, only read as text.
// Screens the app has today (with `source`) are checked against the app's code: `source` and
// `from` paths are read from the folder that holds dir (usually the project root), and each
// message must be in the code near its `from`, with a warning when it is only part of a longer
// text there. A part marked `want` isn't in the app yet, so it needs no `from`, and neither do its
// outcomes. A move is checked against the target's `route` where the code writes that address
// out; one whose address the code puts together from pieces is only counted.
// A unit with no screen (device "none") is checked as a spec only: it may not have markup, setup,
// states, an address in the app or moves, nothing may move to it, and it is never counted as
// unreachable.
// An id that doesn't fit the unit's kind gets a warning: RULE- or JOB- on a screen, or any other on
// a unit with no screen. S-, which older specs give every unit (S-01), gets none.
// Any other capitals are an entry page's prefix (HOME-01, SEAT-02), each entry page's own: one warning
// when two start at screens of one prefix; one when a spec has S-NN screens beside prefixed ones; and,
// with two entry pages' prefixes or more and no S-NN, one for the screens whose prefix is no entry page's.
// COMM-01, COMM-02… are the parts many screens share (a sidebar, a top bar), drawn and described once
// on a screen of their own. Nothing need move to one or start there: the moves it writes count from
// the start, and stand for a way on or back on every screen it is on. Any other screen that numbers
// such a part gets a warning, even the only one of its spec: a part named as one (CHROME), one on or in
// an <aside>, or one on or in a <nav> that moves to a screen of another prefix (tabs within one entry
// page stay in it). Other screens, S-NN ones too, that describe the same part, with the same move, on
// MANY_SCREENS of them or more get one warning, and a screen with more than MOST_PARTS parts one of
// its own.
// A `wf-rough` box holds the place of what a screen has but the spec doesn't write exactly yet. It
// claims nothing, so it has no number and nothing in it is checked. A screen with no items is a
// skeleton, and must have one; a skeleton is never compared with the app, so a `seen` on it gets
// a warning. A screen with one may move from its rough places, which aren't
// written: it may go anywhere, and isn't reported as unreachable or with no way on or back.
// Notes the user sent from the page and the agent hasn't applied yet (dir/.serve/notes.json,
// kept by serve.mjs) get a warning, first among the warnings.
// How far the spec says what happens is counted, never warned about, so a spec written before
// `pre` and `process` reads as before: the buttons, fields, dropdowns and toggles whose outcomes
// only move, with no text, message or process, and the screens with items and no `pre`.
// A part's own `desc` (what the user does with it), `pre` (what must be true for it), `na` (the
// cases it can't have, each with why) and `example` are checked for their form. On the screens of a feature
// flows.js marks "detailed", each number is held to a functional spec's row, with a warning for
// what is missing: a part that processes something (a button, field, dropdown or toggle with a
// process, or an outcome that does more than move) with neither an outcome nor an na for one of
// success, failure, back, error and exception; a part with no desc; a list with no data, or with
// no empty outcome and no na.empty; a link with no go or text; a field with no rules; and numbers that
// skip (1, 2, 4). A unit with no screen isn't held to them, and a spec of other features reads as
// before. The page holds every screen's parts to the same rows (partGaps, the same in fermata.js):
// the number of a part with one of these left out is an open dashed circle, warned about or not.
// The `states` a part or an outcome is in must be keys of its screen's `states`.
// A screen's own `outcomes` (what happens as it opens) and `na` are checked as a part's, its ids
// apart from its parts' outcome ids; setup needn't run them. On a detailed feature's screens, a
// screen with a `pre` and neither an outcome of type exception nor an na.exception gets a warning;
// the page draws its id dashed (screenGaps, the same in fermata.js).
// What is marked `unbuilt` (confirmed, and not in the app yet) needs no `from` either: a screen with
// it, all of its parts and outcomes; a part, its outcomes with it; or an outcome alone. It is counted
// in the last line only when there is any, so a spec without it reads as before.
// versions.js, which version.mjs writes, is checked for its form and for its place in index.html. Its
// snapshots of earlier versions aren't held to today's code. A screen whose version went up by more
// than one since the last snapshot, or whose id was that of a screen taken out, gets a warning.

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSpecFile } from "./sandbox.mjs";
import { isDate, readVersions } from "./versions-file.mjs";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = resolve(process.argv[2] || "fermata");
const shown = `${relative(process.cwd(), dir) || "."}/`;

const read = (file) => { try { return readFileSync(file, "utf8"); } catch { return null; } };

const indexSource = read(join(dir, "index.html"));
if (indexSource == null) {
  console.error(`fermata check: can't read ${shown}index.html`);
  console.error("usage: node <skill>/scripts/check.mjs [dir]   (dir defaults to ./fermata)");
  process.exit(2);
}

// ---------- findings ----------

const findings = [];
const error = (where, text) => findings.push({ level: "ERROR", where, text });
const warn = (where, text) => findings.push({ level: "WARN", where, text });
const quote = (value) => JSON.stringify(value);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---------- the skill's runtime: version and value sets ----------

const firstLine = (file) => { const text = read(file); return text == null ? null : text.split(/\r?\n/, 1)[0].trim(); };
const versionOf = (line) => ((line || "").match(/^\/\*\s*fermata\s+(\S+)\s*\*\/$/) || [])[1] || "(no version)";

const skillJs = read(join(SKILL, "assets/runtime/fermata.js")) || "";
function valuesOf(name, fallback) {
  const block = skillJs.match(new RegExp(`\\b${name}: \\{([^}]*)\\}`));
  const keys = block ? [...block[1].matchAll(/(\w+):/g)].map((m) => m[1]) : [];
  return new Set(keys.length ? keys : fallback);
}
const KINDS = valuesOf("kind", ["input", "button", "link", "toggle", "select", "list", "item", "message", "display", "area"]);
const TYPES = valuesOf("type", ["success", "failure", "error", "exception", "loading", "empty", "other", "back", "info"]);
const STATUSES = new Set(["listed", "flow", "detailed"]);
// The cases a part that processes something is held to, in a functional spec's order, and what
// an `na` may say can't happen: those, and a list's empty.
const CASES = ["success", "failure", "back", "error", "exception"];
const NA_CASES = [...CASES, "empty"];
// The prefix a screen's id has of its entry page (SEAT of SEAT-01); null for one of a kind of its own
// (RULE, JOB, COMM), for S-NN, and for any other id.
const menuPrefix = (id) => {
  const prefix = (id.match(/^([A-Z]+)-\d+$/) || [])[1];
  return prefix && !["S", "RULE", "JOB", "COMM"].includes(prefix) ? prefix : null;
};
// The parts many screens share: COMM-01, COMM-02…
const COMMON = /^COMM-\d+$/;
// A part named as one of them, the whole name: Sidebar, Top bar, 하단 탭…
const CHROME = /^(?:(?:global|app|main|공통|전역)\s+)?(?:side\s*(?:bar|nav(?:igation)?|menu)|top\s*(?:bar|nav(?:igation)?)|(?:bottom\s*)?tab\s*bar|bottom\s*(?:bar|nav(?:igation)?|tabs?)|nav(?:igation)?\s*bar|header|footer|gnb|lnb|사이드\s*(?:바|메뉴|내비게이션)?|상단\s*(?:바|메뉴|헤더)|(?:하단\s*)?탭\s*바|하단\s*(?:바|탭|메뉴)|헤더|푸터|내비게이션\s*바)$/iu;
const MANY_SCREENS = 2;
const MOST_PARTS = 8;

// ---------- loading a file in a sandbox ----------

// What the file registered, as plain data: a screen's `setup` is its source text.
function load(file) {
  const { calls, failed, line } = loadSpecFile(file);
  return failed ? { calls, failed: `can't load: ${failed}${line ? ` (line ${line})` : ""}` } : { calls };
}

const isObject = (value) => value != null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = (value) => typeof value === "string" && value.trim() !== "";
// A string, or a non-empty list of strings: as a list, or null when it's neither.
const stringsOf = (value) => (nonEmpty(value) ? [value]
  : Array.isArray(value) && value.length > 0 && value.every(nonEmpty) ? value : null);
// An `unbuilt`: true, or what is left to build in words.
const isUnbuilt = (value) => value === true || stringsOf(value) !== null;
// An `unsure`'s question: a string, or { text, choices } with 2 to 4 different choices, and
// `risky: true` for one to answer before building (money, deletion, rights, what others see or
// get, the law), and no other key. Its text, or null when it's neither.
const questionText = (q) => (nonEmpty(q) ? q
  : isObject(q) && Object.keys(q).every((key) => key === "text" || key === "choices" || key === "risky")
    && (q.risky === undefined || q.risky === true) && nonEmpty(q.text)
    && Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 4 && q.choices.every(nonEmpty)
    && new Set(q.choices.map((choice) => choice.trim())).size === q.choices.length ? q.text : null);
// An `unsure`: a question, or a non-empty list of them: their texts, or null when it's neither.
const questionsOf = (value) => {
  const texts = Array.isArray(value) ? value.map(questionText) : [questionText(value)];
  return texts.length > 0 && texts.every((text) => text !== null) ? texts : null;
};

// ---------- existing screens: evidence in the app's code ----------

// `source` and `from` paths start at the folder that holds the spec folder.
const root = dirname(dir);
const rootShown = `${relative(process.cwd(), root) || "."}/`;

// Why a cited file can't show what the app does, or null: notes (README, plans, CLAUDE.md…) say
// what someone meant, and the spec is what is being checked.
function notEvidence(path) {
  if (/\.(md|mdx|markdown|txt)$/i.test(path)) return "is a note: notes aren't evidence of what the app does; cite the code";
  const rel = relative(dir, path);
  if (rel === "" || !(rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel))) {
    return "is in the spec folder, which isn't evidence of what the app does; cite the code";
  }
  return null;
}

// Code text as it reads on screen, for finding a message or an address in it: escapes undone
// (\' \n \u2019 \u{2019} \xe9…), HTML entities undone (&apos; &rsquo; &#8217; &#x2019;…), strings
// joined with a spaced + made one ("Couldn't " + "load" reads Couldn't load), and each run of
// spaces and line breaks made one space. With `words`, inline tags (<b>, <span class="x">,
// <br>…) and JSX's {" "} give way to what the screen shows; addresses are read without it, since
// an href sits in a tag. lines[i] is text[i]'s line; joins holds each index of text where strings
// joined with + meet.
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ",
  lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bdquo: "„",
  laquo: "«", raquo: "»", lsaquo: "‹", rsaquo: "›", hellip: "…", ndash: "–", mdash: "—",
  middot: "·", bull: "•", prime: "′", Prime: "″", copy: "©", reg: "®", trade: "™", times: "×",
  divide: "÷", plusmn: "±", deg: "°", larr: "←", rarr: "→", uarr: "↑", darr: "↓",
  euro: "€", pound: "£", yen: "¥", cent: "¢", sect: "§", para: "¶",
};
// An inline tag, only as markup writes one: the name, then > or />, or attributes after a space
// (name, name="…", name='…', name={…} with one more {…} inside, an unquoted value, {...spread});
// a closing tag is the name and >. So code such as x<a && y>b, i<b;i++){…}=> or n<i) isn't one,
// and a > inside {() => go()} doesn't end one.
const INLINE_NAME = "(?:a|b|strong|em|i|u|span|small|mark|br|wbr)";
const ATTRIBUTE = String.raw`(?:[A-Za-z_:@][\w:.-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}|[^\s"'=<>\x60{}]+))?|\{\s*\.\.\.[^{}]*\})`;
const INLINE_TAG = new RegExp(String.raw`^(?:<\/${INLINE_NAME}\s*>|<${INLINE_NAME}(?:\s+${ATTRIBUTE})*\s*\/?>)`, "i");
function plain(source, words) {
  let text = "";
  const lines = [];
  const joins = new Set();
  let line = 1;
  let gap = false;
  const put = (ch) => {
    if (/\s/.test(ch)) { gap = true; return; }
    if (gap && text) { text += " "; lines.push(line); }
    gap = false;
    text += ch;
    for (let k = 0; k < ch.length; k++) lines.push(line); // a character past U+FFFF is two units
  };
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    let m = null;
    let out = null; // what source[i…] reads as, when it isn't ch itself
    let used = ""; // the source it takes
    let join = false;
    if (ch === "\\" && next !== undefined) {
      m = source.slice(i, i + 11).match(/^\\(?:u\{([0-9a-fA-F]{1,6})\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2}))/);
      const code = m && parseInt(m[1] || m[2] || m[3], 16);
      if (m && code <= 0x10ffff) { out = m[2] ? String.fromCharCode(code) : String.fromCodePoint(code); used = m[0]; }
      else if (next === "n" || next === "t") { out = " "; used = ch + next; } // not \r \f \v: as in C:\files, often text
      else if (!/[\p{L}\p{N}\s]/u.test(next)) { out = next; used = ch + next; }
    } else if (ch === "&" && (m = source.slice(i, i + 12).match(/^&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z]+));/))) {
      const code = m[3] ? null : parseInt(m[1] || m[2], m[1] ? 10 : 16);
      out = m[3] ? (Object.hasOwn(ENTITIES, m[3]) ? ENTITIES[m[3]] : null) : code <= 0x10ffff ? String.fromCodePoint(code) : null;
      if (out != null) used = m[0];
    } else if ("'\"`".includes(ch) && (m = source.slice(i, i + 200).match(/^['"`]\s+\+\s+['"`]/))) {
      out = ""; // the end of one string, +, the start of the next; spaced, so a quoted '+' stays
      used = m[0];
      join = true;
    } else if (words && ch === "{" && (m = source.slice(i, i + 12).match(/^\{\s*(['"`]) \1\s*\}/))) {
      out = " ";
      used = m[0];
    } else if (words && ch === "<" && (m = source.slice(i, i + 300).match(INLINE_TAG))) {
      out = /^<br\b/i.test(m[0]) ? " " : ""; // a line break reads as a space; the others as nothing
      used = m[0];
    }
    if (out == null) {
      put(ch);
      if (ch === "\n") line++;
      continue;
    }
    put(out);
    if (join) joins.add(text.length);
    line += used.split("\n").length - 1;
    i += used.length - 1;
  }
  return { text, lines, joins };
}

// An app file, read once: its line count, its text as the screen reads it (text, lines), and its
// text for finding addresses (code), or null when it isn't a file. Text is compared in NFC, so a
// Korean file saved decomposed (NFD, as macOS may) reads the same.
const appFiles = new Map();
function appFile(path) {
  if (!appFiles.has(path)) {
    let source = null;
    try { if (statSync(path).isFile()) source = readFileSync(path, "utf8"); } catch { /* no such file */ }
    const nfc = source == null ? null : source.normalize("NFC");
    appFiles.set(path, source == null ? null : {
      count: source === "" ? 0 : source.split(/\r?\n/).length - (/\n$/.test(source) ? 1 : 0),
      ...plain(nfc, true),
      code: plain(nfc, false),
    });
  }
  return appFiles.get(path);
}

// A message or route cut into the fixed pieces between its placeholders, each with its spaces tidied.
const PLACEHOLDER = /\{[\p{L}\p{N}_]+\}/u;
const ROUTE_PARAM = /:[\p{L}\p{N}_]+|\[[^\]]*\]|\{[^}]*\}|\*/u;
const piecesOf = (text, cut) => text.split(cut).map((piece) => piece.replace(/\s+/g, " ").trim()).filter(Boolean);

// The first index in a file's nondecreasing `lines` at or past a line.
function indexAtLine(lines, line) {
  let lo = 0;
  let hi = lines.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid] < line) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Where the pieces end when they are all in text[from, to), in order; -1 when they aren't.
function endOf(text, pieces, from, to) {
  let at = from;
  for (const piece of pieces) {
    const i = text.indexOf(piece, at);
    if (i < 0 || i + piece.length > to) return -1;
    at = i + piece.length;
  }
  return at;
}

// Whether the pieces are in text[from, to), in order.
const inOrder = (text, pieces, from, to) => endOf(text, pieces, from, to) >= 0;

// The text within 5 lines of a cited line: [from, to).
const around = (lines, line) => [indexAtLine(lines, line - 5), indexAtLine(lines, line + 6)];

// Whether the pieces are within 5 lines of a cited line, in a file's text or its code.
const near = ({ text, lines }, line, pieces) => inOrder(text, pieces, ...around(lines, line));

// A tag as markup writes one, of any name, or a JSX fragment's (<>, </>): where a text on the
// screen starts or ends. tagAt is the length of the one at text[i], 0 when there is none.
const TAG = new RegExp(String.raw`^(?:<\/?>|<\/[A-Za-z][\w.:-]*\s*>|<[A-Za-z][\w.:-]*(?:\s+${ATTRIBUTE})*\s*\/?>)`);
const tagAt = (text, i) => (text.slice(i, i + 300).match(TAG) || [""])[0].length;

// The text that text[start, end) sits in, as the code writes it: from the quote or tag before it
// to the quote or tag after it, passing over {…} (a template's ${…}, JSX's {…}) and over a '
// between two letters (Couldn't), unless the one before is Python's f, r, b or u (f'…'). A ' or "
// string ends at its line, but where strings were joined with +; a ` string, and a text between
// tags, may go on over lines. { before, after, whole, at }: the text before and after, all of it
// and the line it starts on; or null when no such ends hold it on both sides, as on a line of a
// .properties file or of unquoted YAML.
function textAround({ text, lines, joins }, start, end) {
  const isQuote = (i) => text[i] === '"' || text[i] === "`" || (text[i] === "'"
    && !(/\p{L}/u.test(text[i - 1] || "") && /\p{L}/u.test(text[i + 1] || "")
      && !/(?:^|[^\p{L}\p{N}_])[bfru]{1,2}$/iu.test(text.slice(Math.max(0, i - 3), i))));
  // The brace that closes (step 1) or opens (step -1) the one at i, within 500 characters; -1 when none.
  const pair = (i, step) => {
    let depth = 0;
    for (let k = i; k >= 0 && k < text.length && Math.abs(k - i) <= 500; k += step) {
      if (text[k] === text[i]) depth++;
      else if ("{}".includes(text[k]) && --depth === 0) return k;
    }
    return -1;
  };
  const oneLine = (a, b) => {
    for (let k = a + 1; k <= b; k++) if (lines[k] !== lines[k - 1] && !joins.has(k)) return false;
    return true;
  };
  let from = start - 1;
  for (; from >= 0; from--) {
    const k = text[from] === "}" ? pair(from, -1) : -1;
    if (k >= 0) from = k;
    else if (text[from] === "<" || text[from] === ">" || isQuote(from)) break;
  }
  let to = end;
  for (; to < text.length; to++) {
    const k = text[to] === "{" ? pair(to, 1) : -1;
    if (k >= 0) to = k;
    else if (text[to] === "<" || text[to] === ">" || isQuote(to)) break;
  }
  const lt = from >= 0 && text[from] === ">" ? text.lastIndexOf("<", from) : -1;
  const opens = from >= 0 && (text[from] === "`"
    || (text[from] === ">" ? lt >= 0 && tagAt(text, lt) === from - lt + 1 : text[from] !== "<" && oneLine(from, start)));
  const closes = to < text.length && (text[to] === "`"
    || (text[to] === "<" ? tagAt(text, to) > 0 : text[to] !== ">" && oneLine(end - 1, to)));
  if (!opens || !closes) return null;
  let first = from + 1;
  while (text[first] === " ") first++;
  return { before: text.slice(from + 1, start), after: text.slice(end, to), whole: text.slice(first, to).trim(), at: lines[first] };
}

// Code that puts a value into a text, where a message has a placeholder: ${x}, {x}, {{x}}, #{x},
// %{x}, $x, :x, %d, %1$s, %(x)s, and Swift's \(x), read as (x).
const SLOT = String.raw`(?:[$#%]?\{(?:[^{}]|\{[^{}]*\})*\}|\$[A-Za-z_]\w*|:[A-Za-z_]\w*|%(?:\d+\$|\([\w.]+\))?[-+ 0#]*\d*(?:\.\d+)?[A-Za-z@]|\([\w.]+\))`;
const SLOTS_AT_END = new RegExp(String.raw`(?:${SLOT}\s*)+$`, "u");
const SLOTS_AT_START = new RegExp(String.raw`^(?:\s*${SLOT})+`, "u");
const wordy = (text) => /[\p{L}\p{N}]/u.test(text);

// Where the pieces sit near the cited lines only as part of a longer text, with letters or digits
// before or after them in the same string or between the same tags: the first such place; null
// when they are somewhere whole, or in no text that ends as textAround reads it. Before a message
// that starts with a placeholder, the code that puts its value in is passed over, and after one
// that ends with one.
function partOf(cites, pieces, slotFirst, slotLast) {
  let part = null;
  for (const cite of cites) {
    const { text, lines } = cite.file;
    const [from, to] = around(lines, cite.line);
    for (let i = text.indexOf(pieces[0], from); i >= 0; i = text.indexOf(pieces[0], i + 1)) {
      const end = endOf(text, pieces, i, to);
      if (end < 0) break;
      const held = textAround(cite.file, i, end);
      const cut = held && (wordy(slotFirst ? held.before.replace(SLOTS_AT_END, "") : held.before)
        || wordy(slotLast ? held.after.replace(SLOTS_AT_START, "") : held.after));
      if (!cut) return null;
      if (!part) part = { cite, ...held };
    }
  }
  return part;
}

// Where the pieces start elsewhere in the file: within 11 lines if they are anywhere, else spread
// further apart; 0 when they aren't in the file.
function lineOf(file, pieces) {
  const { text, lines } = file;
  for (let i = text.indexOf(pieces[0]); i >= 0; i = text.indexOf(pieces[0], i + 1)) {
    if (inOrder(text, pieces, i, indexAtLine(lines, lines[i] + 11))) return lines[i];
  }
  const i = text.indexOf(pieces[0]);
  return i >= 0 && inOrder(text, pieces, i, text.length) ? lines[i] : 0;
}

// An address cut at its parameters: its fixed parts, with "" where it starts or ends with one.
const partsOf = (route) => route.split(ROUTE_PARAM);
// Whether an address points at one place: its fixed text has a letter or a digit, and a / or #.
// "#:stage" has no letter, so any "#…" (a color) would fit it; a name such as "Login" is as often
// a title or a label.
const pointsAtOne = (route) => {
  const fixed = partsOf(route).join("");
  return /[\p{L}\p{N}]/u.test(fixed) && /[/#]/.test(fixed);
};
// Whether a string is the whole address, each parameter standing for text with no space or quote.
const wholeRes = new Map();
function isWhole(value, route) {
  if (!route) return false;
  if (!wholeRes.has(route)) {
    wholeRes.set(route, new RegExp(`^${partsOf(route).map(escapeRe).join("[^\\s'\"`]+")}$`, "u"));
  }
  return wholeRes.get(route).test(value);
}

// Whether the string from start to end (its quotes included) is compared (==, ===, !=, !==, case)
// or joined with + to more text: then it isn't the address the code goes to, or not all of it.
const lead = (text, i) => text.slice(Math.max(0, i - 8), i).trimEnd();
const tail = (text, i) => text.slice(i, i + 8).trimStart();
const compared = (text, start, end) => /(==|!=|\bcase)$/.test(lead(text, start)) || /^(==|!=)/.test(tail(text, end));
const joined = (text, start, end) => lead(text, start).endsWith("+") || tail(text, end).startsWith("+");

// The strings in text[from, to) that could be a whole address: quoted with no space inside, and
// neither compared nor joined; or an attribute's unquoted value.
function addressesIn(text, from, to) {
  const found = [];
  for (let i = from; i < to; i++) {
    const q = text[i];
    if (q !== "'" && q !== '"' && q !== "`") continue;
    const end = text.indexOf(q, i + 1);
    if (end < 0 || end >= to) continue;
    const value = text.slice(i + 1, end);
    if (value && !/\s/.test(value) && !compared(text, i, end + 1) && !joined(text, i, end + 1)) found.push(value);
  }
  for (const m of text.slice(from, to).matchAll(/(?<=\s[\w-]+=)[^\s'"`<>]+(?=[\s>]|$)/g)) found.push(m[0]);
  return found;
}

// Where a file's code writes an address out for one screen: its fixed parts in order within 11
// lines, the first opening a string (right after a quote, or after an attribute's =) and, when the
// address ends in fixed text, the last ending it (a closing quote not followed by +, or a query ?).
// Not where the code compares with it or defines it (path: "/login"), and not on a line `shared`
// says writes other screens' addresses too (a router, a menu, an address helper): those say
// nothing about one move. So #1 isn't found in "#1b1b1b", "#1/…", "#1" + rest or a CSS color.
// 0 when it isn't written out.
function writtenAt({ text, lines }, route, shared) {
  const parts = partsOf(route);
  const pieces = parts.filter(Boolean);
  if (parts[0] === "") return 0;
  for (let i = text.indexOf(pieces[0]); i >= 0; i = text.indexOf(pieces[0], i + 1)) {
    const q = text[i - 1];
    const attr = q === "=" && /\s[\w-]+$/.test(text.slice(Math.max(0, i - 41), i - 1));
    if (q !== "'" && q !== '"' && q !== "`" && !attr) continue;
    if (/\bpath["']?\s*[:=]$/.test(lead(text, i - (attr ? 0 : 1)))) continue;
    const end = indexAtLine(lines, lines[i] + 11);
    let at = i;
    if (!pieces.every((piece) => { const k = text.indexOf(piece, at); at = k + piece.length; return k >= 0 && at <= end; })) continue;
    const closed = /^['"`]/.test(text[at] || "");
    if (parts[parts.length - 1] !== "") {
      const ends = attr ? /^(\s|>|$)/.test(text.slice(at, at + 1)) : (closed && !tail(text, at + 1).startsWith("+")) || text[at] === "?";
      if (!ends) continue;
    }
    if (!attr && compared(text, i - 1, closed ? at + 1 : at)) continue;
    if (shared(lines[i])) continue;
    return lines[i];
  }
  return 0;
}

function checkSource(id, value) {
  const list = stringsOf(value);
  if (!list) { error(id, "source must be a file path, or a list of them"); return; }
  for (const entry of list) {
    const path = resolve(root, entry);
    const why = notEvidence(path);
    if (why) error(id, `source ${quote(entry)} ${why}`);
    else if (!appFile(path)) error(id, `source ${quote(entry)}: no such file (paths start at ${rootShown})`);
  }
}

// `from`: "path:line", or a list of them. Returns the ones that point at a line of an app file.
function checkFrom(id, label, value) {
  const list = stringsOf(value);
  if (!list) { error(id, `${label}: from must be "path:line", or a list of them`); return []; }
  const cites = [];
  for (const entry of list) {
    const m = entry.trim().match(/^(.+):(\d+)$/);
    if (!m || Number(m[2]) < 1) { error(id, `${label}: from ${quote(entry)} must be path:line, e.g. src/pages/login.js:12`); continue; }
    const path = resolve(root, m[1]);
    const why = notEvidence(path);
    const file = why ? null : appFile(path);
    if (why) error(id, `${label}: from ${quote(entry)} ${why}`);
    else if (!file) error(id, `${label}: from ${quote(entry)}: no such file (paths start at ${rootShown})`);
    else if (Number(m[2]) > file.count) error(id, `${label}: from ${quote(entry)}: ${m[1]} has ${plural(file.count, "line")}`);
    else cites.push({ entry, name: m[1], line: Number(m[2]), file });
  }
  return cites;
}

// An answer from the page names its question by its text, so a question asked twice in one place
// gets a warning.
function checkNotes(id, label, part) {
  const where = label ? `${label}: ` : "";
  if (part.want !== undefined && !nonEmpty(part.want)) error(id, `${where}want must be a non-empty string`);
  if (part.unbuilt !== undefined && !isUnbuilt(part.unbuilt)) error(id, `${where}unbuilt must be true, or a non-empty string or a list of them: what is confirmed and still to build`);
  if (part.want !== undefined && part.unbuilt !== undefined) {
    warn(id, `${where}has both want and unbuilt: a change that is confirmed and still to build is unbuilt, one not confirmed yet a want`);
  }
  if (part.unsure === undefined) return;
  const texts = questionsOf(part.unsure);
  if (!texts) error(id, `${where}unsure must be a question, or { text, choices } with 2 to 4 different choices (and risky: true for one to answer before building), or a list of them`);
  for (const text of new Set((texts || []).filter((text, i) => texts.indexOf(text) !== i))) {
    warn(id, `${where}unsure asks ${quote(text)} more than once: an answer from the page names its question by its text`);
  }
}

// An `na` (a part's, or the screen's own): each case that can't happen there, with why.
function checkNa(id, where, na) {
  if (!isObject(na)) {
    error(id, `${where}: na must be an object of case: why it can't happen here, e.g. { failure: "takes no input" }`);
    return;
  }
  for (const [name, why] of Object.entries(na)) {
    if (!NA_CASES.includes(name)) error(id, `${where}: na ${quote(name)} isn't one of ${NA_CASES.join(", ")}`);
    else if (!nonEmpty(why)) error(id, `${where}: na.${name} must say why it can't happen here`);
  }
}

// A message must be in the code near one of its `from`s, word for word between its placeholders.
// A `from` means the code says it, `want` or not; a planned message that isn't in the code yet
// should drop its `from`. A message found there only as part of a longer text ("saved" where the
// app says "Not saved") gets a warning with the whole text; not an error, as an app may put a
// sentence together from pieces.
function checkMessage(id, o, cites) {
  const message = String(o.message).normalize("NFC");
  const pieces = piecesOf(message, PLACEHOLDER);
  if (!pieces.length) return;
  const found = cites.filter((cite) => near(cite.file, cite.line, pieces));
  if (found.length) {
    const ends = message.split(PLACEHOLDER).map((piece) => piece.trim());
    const part = partOf(found, pieces, ends[0] === "", ends[ends.length - 1] === "");
    if (part) warn(id, `outcome ${quote(o.id)}: message is only part of what ${part.cite.name}:${part.at} says: ${quote(part.whole)}`);
    return;
  }
  for (const cite of cites) {
    const at = lineOf(cite.file, pieces);
    if (at) { warn(id, `outcome ${quote(o.id)}: message is at line ${at} now, not near ${cite.entry}`); return; }
  }
  const fix = o.want !== undefined || o.unbuilt !== undefined ? " (a planned message takes no from: remove from, or write the code's message)" : "";
  error(id, `outcome ${quote(o.id)}: message not found in ${[...new Set(cites.map((c) => c.name))].join(" or ")}: ${quote(o.message)}${fix}`);
}

const tally = { existing: 0, checked: 0, want: 0, unsure: 0, unbuilt: 0 };
// The parts that act (buttons, fields, dropdowns, toggles) and those of them that only move, with
// no text, message or process; the units with items, and those with no `pre`.
const ACTING = new Set(["button", "input", "select", "toggle"]);
const detail = { acting: 0, bare: 0, units: 0, noPre: 0, texts: 0, long: 0 };
// The texts the page shows a sentence a line (a screen's purpose and pre, a part's desc, pre,
// rules, default, data, process and example, an outcome's text, want, unbuilt and unsure), each line of a list on its own, and
// those of them longer than LONG characters. An `unsure` question counts by its text, not its choices.
const LONG = 120;
const countTexts = (part, fields) => {
  for (const field of fields) {
    for (const text of [].concat(part[field] ?? []).map((v) => (field === "unsure" && isObject(v) ? v.text : v)).filter(nonEmpty)) {
      detail.texts++;
      if (Array.from(text).length > LONG) detail.long++;
    }
  }
};
const countNotes = (part) => {
  if (nonEmpty(part.want)) tally.want++;
  if (isUnbuilt(part.unbuilt)) tally.unbuilt++;
  tally.unsure += (questionsOf(part.unsure) || []).length;
};
const routes = new Map(); // screen id → route
const moves = []; // moves on existing screens, checked against the target's route once all are read
const gos = []; // moves to written units, checked for units with no screen once all are read
const specs = new Map(); // screen id → { def, items }, held to a functional spec's rows once flows.js says which are detailed

// ---------- index.html ----------

const index = indexSource.replace(/<!--[\s\S]*?-->/g, "");
const scripts = [...index.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)].map((m) => m[1].replace(/^\.\//, ""));
const runtimeAt = scripts.indexOf("runtime/fermata.js");
const hasFlows = existsSync(join(dir, "flows.js"));
const flowsAt = scripts.indexOf("flows.js");

if (!/<link\b[^>]*\bhref\s*=\s*["'](\.\/)?runtime\/fermata\.css["'][^>]*>/i.test(index)) {
  error("index.html", "doesn't link runtime/fermata.css");
}
if (runtimeAt < 0) error("index.html", "doesn't load runtime/fermata.js");
if (hasFlows && flowsAt < 0) error("index.html", "doesn't load flows.js");
if (hasFlows && flowsAt >= 0 && runtimeAt >= 0 && flowsAt !== runtimeAt + 1) {
  error("index.html", "loads flows.js, but not right after runtime/fermata.js");
}
if (!hasFlows && flowsAt >= 0) error("index.html", "loads flows.js, but there is no flows.js");

const hasVersions = existsSync(join(dir, "versions.js"));
const versionsAt = scripts.indexOf("versions.js");
if (hasVersions && versionsAt < 0) error("index.html", "doesn't load versions.js: version.mjs puts it there");
if (!hasVersions && versionsAt >= 0) error("index.html", "loads versions.js, but there is no versions.js");
if (hasVersions && versionsAt >= 0) {
  if (scripts.lastIndexOf("versions.js") !== versionsAt) error("index.html", "loads versions.js more than once");
  const firstScreen = scripts.findIndex((src) => src.startsWith("screens/"));
  if (versionsAt < runtimeAt || versionsAt < flowsAt || (firstScreen >= 0 && firstScreen < versionsAt)) {
    error("index.html", `loads versions.js, but not after ${hasFlows ? "flows.js" : "runtime/fermata.js"} and before the screens`);
  }
}

const screenDir = join(dir, "screens");
const files = existsSync(screenDir) ? readdirSync(screenDir).filter((name) => name.endsWith(".js")).sort() : [];
const written = new Set(files.map((name) => name.slice(0, -3)));
const lines = scripts.filter((src) => /^screens\/[^/]+\.js$/.test(src));
const seen = new Map();
lines.forEach((src, i) => {
  seen.set(src, (seen.get(src) || 0) + 1);
  if (seen.get(src) === 2) error("index.html", `loads ${src} more than once`);
  if (seen.get(src) === 1 && !written.has(src.slice(8, -3))) error("index.html", `loads ${src}, but the file is missing`);
  if (seen.get(src) === 1 && runtimeAt >= 0 && scripts.indexOf(src) < runtimeAt) error("index.html", `loads ${src} before runtime/fermata.js`);
});
for (const name of files) {
  if (!seen.has(`screens/${name}`)) error("index.html", `doesn't load screens/${name}`);
}
for (const placeholder of new Set(index.match(/\{\{[^{}]*\}\}/g) || [])) {
  error("index.html", `still has the placeholder ${placeholder}`);
}

// ---------- runtime ----------

// A command to run from here: init.mjs replaces the runtime files that differ from the skill's.
// Paths relative to here, or absolute when that is shorter.
const pathArg = (path) => {
  const rel = relative(process.cwd(), path) || ".";
  const text = rel.length <= path.length ? rel : path;
  return /^[\w./:@%+=,-]+$/.test(text) ? text : `"${text}"`;
};
const refresh = `run node ${pathArg(join(SKILL, "scripts/init.mjs"))} ${pathArg(dir)}`;
const runtimeJs = join(dir, "runtime/fermata.js");
const runtimeCss = join(dir, "runtime/fermata.css");
const skillLine = firstLine(join(SKILL, "assets/runtime/fermata.js"));
const skillCssLine = firstLine(join(SKILL, "assets/runtime/fermata.css"));
const ownLine = firstLine(runtimeJs);
const ownCssLine = firstLine(runtimeCss);
if (ownLine == null || ownCssLine == null) {
  error("runtime", `${ownLine == null ? "runtime/fermata.js" : "runtime/fermata.css"} is missing: ${refresh}`);
} else if (skillLine != null && ownLine !== skillLine) {
  error("runtime", `runtime is ${versionOf(ownLine)}, the skill has ${versionOf(skillLine)}: ${refresh}`);
} else if (skillCssLine != null && ownCssLine !== skillCssLine) {
  error("runtime", `runtime/fermata.css is ${versionOf(ownCssLine)}, the skill has ${versionOf(skillCssLine)}: ${refresh}`);
}

// ---------- notes the user sent from the page, which serve.mjs keeps until the agent is done ----------

const notesText = read(join(dir, ".serve", "notes.json"));
if (notesText != null) {
  let waiting = null;
  let why = "it should hold { \"notes\": [...] }";
  try {
    const value = JSON.parse(notesText);
    if (value && Array.isArray(value.notes)) waiting = value.notes.length;
  } catch (err) {
    why = err.message;
  }
  // As run from the folder that holds dir (the project root): the skill's path inside it, or a
  // placeholder when the skill is outside it, so the line names none of the user's own folders.
  let root = dirname(dir);
  let serve = join(SKILL, "scripts/serve.mjs");
  try { root = realpathSync(root); serve = realpathSync(serve); } catch { /* as written */ }
  const rel = relative(root, serve);
  const inside = rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
  const path = inside ? rel.split(sep).join("/") : "<path to the fermata skill>/scripts/serve.mjs";
  const command = `node ${inside && /\s/.test(path) ? `"${path}"` : path} --notes ${basename(dir)}`;
  if (waiting === null) warn("notes", `can't read ${shown}.serve/notes.json (${why}); ${command} says more`);
  else if (waiting) warn("notes", `${plural(waiting, "note")} from the page wait${waiting === 1 ? "s" : ""}: ${command}`);
}

// ---------- versions.js: the spec's earlier versions, as version.mjs keeps them ----------

const versions = hasVersions ? readVersions(join(dir, "versions.js")) : { problems: [], current: null, history: [], snapshots: new Map() };
for (const text of versions.problems) error("versions.js", text);
if (Array.isArray(versions.current?.unbuilt)) tally.unbuilt += versions.current.unbuilt.length;
const kept = versions.history.filter(({ version }) => versions.snapshots.has(version))
  .map(({ version }) => ({ version, screens: versions.snapshots.get(version).screens }));

// A screen as it is now, against the snapshots: changed more than once since the last, which should
// be a version a change; or a new screen under the id of one taken out, which the page would read as
// that screen changed.
function checkKept(id, def) {
  const last = kept[kept.length - 1];
  const was = last?.screens.get(id)?.def.version;
  if (Number.isInteger(def.version) && Number.isInteger(was) && def.version - was >= 2) {
    warn(id, `version is ${def.version}, but was ${was} when v${last.version} was kept: run version.mjs before each change, so that each is a version of its own`);
  }
  const before = kept.filter(({ screens }) => screens.has(id)).pop();
  if (before && before !== last) {
    warn(id, `is the id of a screen of v${before.version} that was taken out after it: give a new screen a new id (only the same screen brought back keeps it)`);
  }
}

// ---------- screens ----------

const numbersIn = (text) => [...text.matchAll(/\bdata-n\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'`]+))/g)]
  .map((m) => m[1] ?? m[2] ?? m[3])
  .filter((value) => !value.includes("${"));
// The numbers on or in each <tag>…</tag> of some markup.
const numbersWithin = (text, tag) => numbersIn(
  (text.match(new RegExp(`<${tag}\\b[^<>]*>(?:(?!<${tag}\\b)[\\s\\S])*?</${tag}\\s*>`, "gi")) || []).join("\n"));
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const graph = new Map(); // screen id → go targets
const broken = new Set(); // screens that couldn't be read
const unscreened = new Set(); // units with no screen (device "none")
// A wf-rough box: its class in a tag's class attribute, as the runtime finds it.
const ROUGH = /\bclass\s*=\s*["'][^"']*\bwf-rough\b/;
const tagsIn = (text) => text.match(/<[a-zA-Z][^<>]*>/g) || [];
const rough = { skeleton: new Set(), part: new Set() }; // screens with wf-rough: no items, or some
// What a unit with no screen can't have, and why.
const NO_SCREEN = {
  html: "has no screen to draw",
  setup: "has no screen to run it on",
  states: "has no screen to show them",
  url: "has no screen to open in the app",
  seen: "has no screen to check in the app",
};
const NO_SCREEN_OUTCOME = {
  show: "has no screen to show it on",
  how: "has no screen to try it on",
  go: "moves nowhere",
  states: "has no screen to show them",
};

for (const name of files) {
  const id = name.slice(0, -3);
  const { calls, failed } = load(join(screenDir, name));
  if (failed) { error(id, failed); broken.add(id); continue; }
  if (calls.screen.length !== 1) {
    error(id, calls.screen.length ? `calls fermata.screen ${calls.screen.length} times` : "doesn't call fermata.screen");
    if (!calls.screen.length) { broken.add(id); continue; }
  }
  const { id: registered, def, setup: setupSource } = calls.screen[0];
  if (String(registered) !== id) error(id, `registers ${quote(String(registered))}, but the file is ${name}`);
  if (!isObject(def)) { error(id, "fermata.screen needs a definition object"); broken.add(id); continue; }

  // A unit with no screen shows only its spec: nothing to draw, press or compare with the app.
  const none = def.device === "none";
  if (none) unscreened.add(id);
  if (!none && /^(RULE|JOB)-\d+$/.test(id)) {
    warn(id, 'RULE- and JOB- are for units with device "none": name a screen after its area, e.g. AUTH-01');
  } else if (none && !/^(RULE|JOB|S)-\d+$/.test(id)) {
    warn(id, "a unit with no screen should be named RULE-01 (the app's shared rules) or JOB-NN (work with no screen)");
  }
  for (const field of none ? ["name", "purpose"] : ["name", "purpose", "html"]) {
    if (!nonEmpty(def[field])) error(id, `${field} must be a non-empty string`);
  }
  if (def.device !== undefined && def.device !== "phone" && def.device !== "desktop" && !none) {
    error(id, `device must be "phone", "desktop" or "none", not ${quote(def.device)}`);
  }
  if (none) {
    for (const [field, why] of Object.entries(NO_SCREEN)) {
      if (def[field] !== undefined) error(id, `has ${field}, but device "none" ${why}: remove ${field}`);
    }
  }
  if (!Number.isInteger(def.version) || def.version < 1) error(id, `version must be a whole number from 1, not ${quote(def.version)}`);
  if (!isDate(def.updated)) {
    error(id, `updated must be a date like 2026-10-28, not ${quote(def.updated)}`);
  }
  checkKept(id, def);

  // What the app has today: its files, how it opens, when it was checked in the app.
  const existing = def.source != null;
  if (existing) checkSource(id, def.source);
  if (def.route !== undefined && !nonEmpty(def.route)) error(id, `route must be a non-empty string, not ${quote(def.route)}`);
  if (nonEmpty(def.route)) routes.set(id, def.route.normalize("NFC")); // as app files are read
  if (!none && def.url !== undefined && !(typeof def.url === "string" && def.url.startsWith("/"))) {
    error(id, `url must start with /, e.g. /#/seats/3, not ${quote(def.url)}`);
  }
  if (!none && def.seen !== undefined && !isDate(def.seen)) error(id, `seen must be a date like 2026-11-02, not ${quote(def.seen)}`);
  if (!none && def.seen !== undefined && !existing) warn(id, "has seen but no source: say which files draw it");
  if (def.pre !== undefined && !stringsOf(def.pre)) error(id, "pre must be a non-empty string, or a list of them");
  if (def.na !== undefined) checkNa(id, "the screen", def.na);
  checkNotes(id, "", { want: def.want, unbuilt: def.unbuilt, unsure: def.unsure });
  countNotes({ want: def.want, unbuilt: def.unbuilt, unsure: def.unsure });
  countTexts(def, ["purpose", "pre", "want", "unbuilt", "unsure"]);
  if (existing) { tally.existing++; if (!none && isDate(def.seen)) tally.checked++; }

  const html = typeof def.html === "string" ? def.html : "";
  const setup = setupSource ?? "";
  if (def.items !== undefined && !isObject(def.items)) error(id, "items must be an object keyed by number");
  const items = isObject(def.items) ? def.items : {};
  const keys = Object.keys(items);
  if (none && (def.items === undefined || (isObject(def.items) && !keys.length))) {
    error(id, `has no items, but device "none" shows only its spec: give it items 1, 2, 3… in reading order`);
  }

  // How far the screen is written: a skeleton (wf-rough, no items), in part (wf-rough and items),
  // or whole. A screen with no items and no wf-rough says nothing, not even where its parts are.
  if (!none && ROUGH.test(html)) (keys.length ? rough.part : rough.skeleton).add(id);
  if (rough.skeleton.has(id) && def.seen !== undefined) {
    warn(id, "has seen, but a skeleton is never compared with the app: remove seen");
  }
  if (!none && !keys.length && !ROUGH.test(html) && (def.items === undefined || isObject(def.items))) {
    error(id, "has no items: number its parts in items, or hold the places not written exactly yet with wf-rough boxes (a skeleton)");
  }
  if (!none) {
    for (const tag of tagsIn(`${html}\n${setup}`).filter((t) => ROUGH.test(t))) {
      const n = numbersIn(tag)[0];
      if (n !== undefined) error(id, `a wf-rough has data-n="${n}": a rough place has no number; write the part exactly to number it`);
    }
  }

  // Numbers, both ways. A unit with no screen has no markup to number.
  if (!none) {
    const used = new Set([...numbersIn(html), ...numbersIn(setup)]);
    for (const n of [...used].sort((a, b) => a - b || a.localeCompare(b))) {
      if (!keys.includes(n)) error(id, `data-n="${n}" has no item`);
    }
    for (const key of keys) {
      if (!used.has(key)) error(id, `item ${key} has no data-n in the markup`);
    }
  }

  if (!none && keys.length > MOST_PARTS) {
    warn(id, `has ${keys.length} parts, more than ${MOST_PARTS}: split it by feature or area into screens of their own, each numbering only its own parts, and describe what many screens share once, on COMM-01 (see A screen that holds a lot in references/format.md)`);
  }

  // Shared chrome numbered here rather than on a COMM screen: each such part's number → how it was
  // told, "" by its name.
  const chrome = new Map();
  if (!none && !COMMON.test(id)) {
    const within = (tag) => new Set([html, setup].flatMap((text) => numbersWithin(text, tag)));
    const inAside = within("aside");
    const inNav = within("nav");
    const prefixOf = (sid) => sid.replace(/-\d+$/, "");
    for (const key of keys.filter((k) => isObject(items[k]))) {
      const { name, outcomes: list } = items[key];
      const away = (Array.isArray(list) ? list.filter(isObject) : [])
        .find((o) => o.go != null && o.type !== "back" && prefixOf(String(o.go)) !== prefixOf(id));
      if (nonEmpty(name) && CHROME.test(name.trim())) chrome.set(key, "");
      else if (inAside.has(key)) chrome.set(key, " (in an <aside>)");
      else if (inNav.has(key) && away) chrome.set(key, ` (in a <nav>, goes to ${away.go})`);
    }
    if (chrome.size) {
      const parts = [...chrome].map(([key, how]) => `${key}${nonEmpty(items[key].name) ? ` ${quote(items[key].name.trim())}` : ""}${how}`);
      warn(id, `numbers shared chrome: ${parts.join(", ")}. Describe it once, on COMM-01 under the entry page Shared, even when this is the only screen, and draw it here with no number (see Shared parts in references/format.md)`);
    }
  }

  // The states a part or an outcome is in, of the screen's.
  const checkStates = (label, value) => {
    if (value === undefined) return;
    const known = isObject(def.states) ? Object.keys(def.states) : [];
    const named = stringsOf(value);
    if (!named) { error(id, `${label}: states must be a key of the screen's states, or a list of them`); return; }
    for (const key of named.filter((k) => !known.includes(k))) {
      error(id, `${label}: state ${quote(key)} isn't one of the screen's states${known.length ? ` (${known.join(", ")})` : ": it has none"}`);
    }
  };

  // Items and outcomes: the screen's own outcomes (what happens as it opens), then its parts'. An
  // id is the screen's own, whichever list it is in.
  const outcomes = [];
  const ids = new Set();
  const checkOutcomes = (list, where, wanted) => {
    if (!Array.isArray(list)) { error(id, `${where}: outcomes must be a list`); return; }
    for (const o of list) {
      if (!isObject(o)) { error(id, `${where}: an outcome must be an object`); continue; }
      const label = nonEmpty(o.id) ? `outcome ${quote(o.id)}` : `${where}: an outcome`;
      if (!nonEmpty(o.id)) error(id, `${where}: an outcome has no id`);
      else if (ids.has(o.id)) error(id, `outcome ${quote(o.id)} is used more than once`);
      else ids.add(o.id);
      if (o.type !== undefined && !TYPES.has(o.type)) error(id, `${label}: type ${quote(o.type)} isn't one of ${[...TYPES].join(", ")}`);
      if (none) {
        for (const [field, why] of Object.entries(NO_SCREEN_OUTCOME)) {
          if (o[field] !== undefined) error(id, `${label} has ${field}, but device "none" ${why}: remove ${field}`);
        }
      } else {
        if (o.show != null && !keys.includes(String(o.show))) error(id, `${label}: show ${o.show} isn't an item`);
        checkStates(label, o.states);
      }
      const cites = o.from === undefined ? [] : checkFrom(id, label, o.from);
      checkNotes(id, label, o);
      countNotes(o);
      countTexts(o, ["text", "want", "unbuilt", "unsure"]);
      if (existing) {
        // A part with a want or an unbuilt of its own (wanted) is new or changed as a whole, its
        // outcomes with it; so is all of a screen with an unbuilt of its own.
        if (o.from === undefined && o.want === undefined && o.unbuilt === undefined && o.unsure === undefined && !wanted) {
          error(id, `${label} has no from, want or unsure: say where the code does it, mark it as planned (want), or ask`);
        }
        if (nonEmpty(o.message) && cites.length) checkMessage(id, o, cites);
        if (!none && o.go != null && o.type !== "back" && cites.length) moves.push({ id, o, cites });
      }
      outcomes.push(o);
    }
  };
  const allUnbuilt = def.unbuilt !== undefined;
  if (def.outcomes !== undefined) checkOutcomes(def.outcomes, "the screen", allUnbuilt);
  // Setup needn't run the screen's own: what happens as it opens may happen in another's place.
  const screenOwn = new Set(outcomes);
  for (const key of keys) {
    const item = items[key];
    if (!isObject(item)) { error(id, `item ${key} must be an object`); continue; }
    if (item.kind !== undefined && !KINDS.has(item.kind)) {
      error(id, `item ${key}: kind ${quote(item.kind)} isn't one of ${[...KINDS].join(", ")}`);
    }
    if (item.from !== undefined) checkFrom(id, `item ${key}`, item.from);
    if (item.process !== undefined && !stringsOf(item.process)) error(id, `item ${key}: process must be a non-empty string, or a list of them`);
    if (item.desc !== undefined && !nonEmpty(item.desc)) error(id, `item ${key}: desc must be a non-empty string: what the user does with it, in one line`);
    if (item.pre !== undefined && !stringsOf(item.pre)) error(id, `item ${key}: pre must be a non-empty string, or a list of them`);
    if (item.example !== undefined && !stringsOf(item.example)) error(id, `item ${key}: example must be a non-empty string, or a list of them`);
    if (item.na !== undefined) checkNa(id, `item ${key}`, item.na);
    if (!none) checkStates(`item ${key}`, item.states);
    else if (item.states !== undefined) error(id, `item ${key} has states, but device "none" has no screen to show them: remove states`);
    checkNotes(id, `item ${key}`, item);
    countNotes(item);
    countTexts(item, ["desc", "pre", "rules", "default", "data", "process", "want", "unbuilt", "unsure", "example"]);
    const described = ["rules", "default", "data", "process"].some((field) => item[field] != null && item[field] !== "");
    const wanted = item.want !== undefined || item.unbuilt !== undefined || allUnbuilt;
    if (existing && described && item.from === undefined && !wanted && item.unsure === undefined) {
      error(id, `item ${key} has rules, default, data or process but no from, want or unsure: say where the code does it, mark it as planned (want), or ask`);
    }
    // A part that acts and only moves, saying nothing of what it does.
    if (!none && ACTING.has(item.kind)) {
      detail.acting++;
      const own = Array.isArray(item.outcomes) ? item.outcomes.filter(isObject) : [];
      const bare = own.length > 0 && own.every((o) => o.go != null && !nonEmpty(o.text) && !nonEmpty(o.message));
      if (bare && item.process === undefined) detail.bare++;
    }
    if (item.outcomes !== undefined) checkOutcomes(item.outcomes, `item ${key}`, wanted);
  }

  if (keys.length) {
    detail.units++;
    if (def.pre === undefined) detail.noPre++;
  }

  // A unit without `source` is new as a whole, and the page marks it so: a `want` on it, the
  // screen's own or on its items and outcomes, says nothing more.
  if (!existing) {
    const parts = [def, ...(Array.isArray(def.outcomes) ? def.outcomes.filter(isObject) : [])];
    for (const item of keys.map((key) => items[key]).filter(isObject)) {
      parts.push(item);
      if (Array.isArray(item.outcomes)) parts.push(...item.outcomes.filter(isObject));
    }
    const planned = parts.filter((part) => part.want !== undefined).length;
    if (planned) warn(id, `has want on ${plural(planned, "part")}, but no source: a new screen is all new, so it needs no want`);
  }

  // The rest is about a screen: what setup runs, message slots, moves, markup and states.
  if (none) continue;
  specs.set(id, { def, items, chrome });

  // What setup runs. A non-literal argument (e.g. screen.outcome(screen.state)) hides the rest.
  const literal = [...setup.matchAll(/\.outcome\(\s*(["'`])((?:(?!\1)[^\\$]|\\.)*)\1\s*[,)]/g)].map((m) => m[2]);
  const dynamic = (setup.match(/\.outcome\(/g) || []).length > literal.length;
  for (const oid of new Set(literal)) {
    if (!ids.has(oid)) error(id, `setup runs outcome ${quote(oid)}, which doesn't exist`);
  }
  if (!dynamic) {
    for (const o of outcomes) {
      if (nonEmpty(o.id) && !screenOwn.has(o) && !literal.includes(o.id)) warn(id, `outcome ${quote(o.id)} is never run in setup`);
    }
  }

  // Messages: written once, shown in a slot that starts hidden.
  const checkedSlots = new Set();
  for (const o of outcomes) {
    const hasMessage = nonEmpty(o.message);
    if (hasMessage && o.message.trim().length > 1 && setup.includes(o.message)) {
      warn(id, `setup writes the message ${quote(o.message)}; run outcome ${quote(o.id)} instead`);
    }
    if (o.show == null || checkedSlots.has(String(o.show))) continue;
    checkedSlots.add(String(o.show));
    const slot = new RegExp(`<[a-zA-Z][^<>]*\\bdata-n\\s*=\\s*["']?${escapeRe(String(o.show))}(?=["'\\s/>])[^<>]*>`);
    const tag = (html.match(slot) || setup.match(slot) || [])[0];
    if (tag && !/\shidden(?=[\s=/>])/.test(tag)) warn(id, `message slot ${o.show} doesn't start hidden`);
  }

  // Moves.
  const targets = new Set();
  for (const o of outcomes) {
    if (o.go == null) continue;
    const target = String(o.go);
    if (!written.has(target)) { warn(id, `outcome ${quote(o.id)} goes to ${target}, which isn't written yet`); continue; }
    gos.push({ id, o, target });
    if (target !== id) targets.add(target);
  }
  graph.set(id, targets);

  // Markup that doesn't belong in a grayscale offline wireframe.
  const markup = `${html}\n${setup}`;
  if (/<img\b/i.test(markup)) warn(id, "uses <img>; use a wf-area that says what the picture is");
  if (/\bhttps?:\/\//i.test(markup)) warn(id, "has an external address (http…); the page must work offline");
  for (const m of markup.matchAll(/\bstyle\s*=\s*(["'])([^"']*)\1/gi)) {
    if (/(color|background)\s*:/i.test(m[2])) warn(id, `style sets a color: ${quote(m[2])}`);
  }

  // States.
  if (def.states !== undefined) {
    if (!isObject(def.states)) {
      error(id, "states must be an object of key: label");
    } else {
      const stateKeys = Object.keys(def.states);
      for (const key of stateKeys) {
        if (!nonEmpty(def.states[key])) error(id, `state ${quote(key)} needs a label`);
      }
      if (stateKeys.length === 1) warn(id, `has only one state (${quote(stateKeys[0])}), so no state buttons show`);
      if (stateKeys.length === 0) warn(id, "states is empty, so no state buttons show");
    }
  }
}

// A part many screens describe, of one name and kind, moving to the same screen: once is enough, on
// a COMM screen. Back moves aside, and units with no screen; and a part each of those screens already
// has a warning for as shared chrome.
{
  const parts = new Map(); // a part's name and kind → a target → the screens it moves there from → whether warned about there
  for (const [id, { items, chrome }] of specs) {
    if (/^(RULE|JOB|COMM)-\d+$/.test(id)) continue;
    for (const [n, item] of Object.entries(items)) {
      if (!isObject(item) || !nonEmpty(item.name)) continue;
      const key = JSON.stringify([item.name.trim(), item.kind ?? null]);
      for (const o of Array.isArray(item.outcomes) ? item.outcomes.filter(isObject) : []) {
        if (o.go == null || o.type === "back") continue;
        if (!parts.has(key)) parts.set(key, new Map());
        const targets = parts.get(key);
        targets.set(String(o.go), (targets.get(String(o.go)) ?? new Map()).set(id, chrome.has(n)));
      }
    }
  }
  const repeated = [...parts].map(([key, targets]) => ({
    name: JSON.parse(key)[0],
    on: [...targets.values()].filter((on) => on.size >= MANY_SCREENS && [...on.values()].includes(false)).sort((a, b) => b.size - a.size)[0],
  })).filter(({ on }) => on);
  if (repeated.length) {
    warn("screens", `${repeated.map(({ name, on }) => `${quote(name)} on ${on.size} (${[...on.keys()].join(", ")})`).join("; ")}: the same part, with the same move, on ${MANY_SCREENS} screens or more. Describe it once, on COMM-01 under the entry page Shared, and draw it on the others with no number (see Shared parts in references/format.md)`);
  }
}

// Nothing moves to a unit with no screen. Checked once every file is read, since the unit may be
// read after the screen; such a move doesn't count for reach.
for (const { id, o, target } of gos) {
  if (!unscreened.has(target)) continue;
  error(id, `outcome ${quote(o.id)} goes to ${target}, which has no screen: nothing moves to a unit with no screen`);
  graph.get(id).delete(target);
}

// A move on an existing screen, against the target's route. It matches when the route's fixed parts
// are within 5 lines of a `from`. Otherwise it warns only on evidence of a mistake: the code that
// runs on from a cited line writes another screen's whole address, or a cited file writes the
// route out elsewhere. An app that puts its addresses together from pieces writes neither, so
// those moves can't be matched; they are counted, not warned about, as no warning could say what
// to fix.
const moveTally = { matched: 0, unmatched: 0 };
// Screens whose address points at one place, the most specific first.
const others = [...routes.keys()]
  .filter((sid) => !unscreened.has(sid) && pointsAtOne(routes.get(sid)))
  .sort((a, b) => partsOf(routes.get(b)).join("").length - partsOf(routes.get(a)).join("").length || a.localeCompare(b));
// The lines that run on from a cited line: it and up to 5 after it, until a blank line, a line
// that starts new markup (<…), or the end of the block the cited line opens or sits in. The lines
// before it, and past those, often go to other screens (a menu, the next handler).
function runFrom({ text, lines }, line) {
  const lineText = (l) => text.slice(indexAtLine(lines, l), indexAtLine(lines, l + 1));
  const span = [];
  let depth = 0;
  let opened = false;
  for (let l = line; l <= line + 5; l++) {
    const seg = lineText(l);
    if (l > line && (!seg.trim() || seg.trimStart().startsWith("<"))) break;
    span.push(l);
    depth += (seg.match(/[{([]/g) || []).length - (seg.match(/[})\]]/g) || []).length;
    if (depth > 0) opened = true;
    if (depth < 0 || (opened && depth <= 0)) break;
  }
  return span;
}

// The whole addresses of screens other than `skip` that a line of code writes, each with its screen.
function namedOn({ text, lines }, line, skip) {
  const named = new Map();
  for (const value of addressesIn(text, indexAtLine(lines, line), indexAtLine(lines, line + 1))) {
    if (named.has(value) || skip.some((sid) => isWhole(value, routes.get(sid)))) continue;
    const sid = others.find((s) => !skip.includes(s) && isWhole(value, routes.get(s)));
    if (sid) named.set(value, sid);
  }
  return named;
}
for (const { id, o, cites } of moves) {
  const target = String(o.go);
  if (unscreened.has(target)) continue; // already an error above
  const route = routes.get(target);
  const pieces = route ? piecesOf(route, ROUTE_PARAM) : [];
  if (!pieces.length) continue;
  if (cites.some((cite) => near(cite.file.code, cite.line, pieces))) { moveTally.matched++; continue; }

  // Only one other screen, as code that names several (a ternary, an address helper) doesn't say
  // which this move takes. The screen's own address is where it is now.
  const named = cites.map((cite) => new Set(runFrom(cite.file.code, cite.line)
    .flatMap((line) => [...namedOn(cite.file.code, line, [target, id]).values()]))).find((sids) => sids.size === 1);
  if (named) {
    const [other] = named;
    warn(id, `outcome ${quote(o.id)}: the cited code names ${other}'s route ${routes.get(other)}, not ${target}'s route ${route}`);
    continue;
  }

  const elsewhere = pointsAtOne(route) && cites
    .map((cite) => ({ cite, at: writtenAt(cite.file.code, route, (line) => namedOn(cite.file.code, line, [target]).size > 0) }))
    .find(({ at }) => at);
  if (elsewhere) {
    warn(id, `outcome ${quote(o.id)}: ${target}'s route ${route} isn't near ${elsewhere.cite.entry}; it is at line ${elsewhere.at}`);
    continue;
  }
  moveTally.unmatched++;
}

// ---------- flows.js ----------

let roots = null;
const detailed = new Set(); // the screens of the features flows.js marks "detailed"
const starts = new Map(); // an entry page's prefix → the entry pages that start at a screen of it, each { entry, start }
if (hasFlows) {
  const { calls, failed } = load(join(dir, "flows.js"));
  const list = calls.flows[0];
  if (failed) error("flows.js", failed);
  else if (calls.flows.length !== 1) error("flows.js", calls.flows.length ? `calls fermata.flows ${calls.flows.length} times` : "doesn't call fermata.flows");
  if (!failed && calls.flows.length >= 1) {
    if (!Array.isArray(list)) {
      error("flows.js", "fermata.flows needs a list of entry pages");
    } else {
      const listed = new Set();
      const unwritten = new Set();
      roots = [];
      list.forEach((entry, i) => {
        if (!isObject(entry)) { error("flows.js", `entry page ${i + 1} must be an object`); return; }
        const entryName = nonEmpty(entry.name) ? quote(entry.name) : `${i + 1}`;
        if (!nonEmpty(entry.name)) error("flows.js", `entry page ${i + 1} has no name`);
        if (!Array.isArray(entry.features)) { error("flows.js", `entry page ${entryName} has no features list`); return; }
        // Where clicking starts: the entry page's first written unit that has a screen of its own.
        let root = null;
        // Where the entry page starts: the first screen of its first feature with screens. A feature
        // that starts at a unit with no screen starts where nothing is clicked, so it is left out; so
        // is one of the parts many screens share, which are on no page of their own.
        let start = null;
        entry.features.forEach((feature, j) => {
          if (!isObject(feature)) { error("flows.js", `entry page ${entryName}: feature ${j + 1} must be an object`); return; }
          const featureName = nonEmpty(feature.name) ? quote(feature.name) : `${j + 1} of entry page ${entryName}`;
          if (!nonEmpty(feature.name)) error("flows.js", `entry page ${entryName}: feature ${j + 1} has no name`);
          if (!STATUSES.has(feature.status)) {
            error("flows.js", `feature ${featureName}: status must be listed, flow or detailed${feature.status === undefined ? "" : `, not ${quote(feature.status)}`}`);
          }
          if (feature.goal !== undefined && !nonEmpty(feature.goal)) {
            error("flows.js", `feature ${featureName}: goal must be a non-empty string: what the user gets from it, in one line`);
          }
          if (!Array.isArray(feature.screens) || !feature.screens.every((sid) => typeof sid === "string")) {
            error("flows.js", `feature ${featureName}: screens must be a list of screen ids`);
            return;
          }
          const first = feature.screens[0];
          if (first !== undefined && !unscreened.has(first) && !COMMON.test(first)) {
            if (start === null) start = first;
            else if (first !== start) warn("flows.js", `feature ${featureName} starts at ${first}, not at ${start} where entry page ${entryName} starts`);
          }
          for (const sid of feature.screens) {
            listed.add(sid);
            if (feature.status === "detailed") detailed.add(sid);
            if (!written.has(sid)) unwritten.add(sid);
            else if (!root && !unscreened.has(sid) && !COMMON.test(sid)) root = sid;
          }
        });
        if (root) roots.push(root);
        const prefix = start === null ? null : menuPrefix(start);
        if (prefix) starts.set(prefix, [...(starts.get(prefix) ?? []), { entry: entryName, start }]);
      });
      for (const [prefix, at] of starts) {
        if (new Set(at.map(({ start }) => start)).size < 2) continue;
        warn("flows.js", `entry pages ${at.map(({ entry, start }) => `${entry} (${start})`).join(", ")} start at screens of one prefix, ${prefix}-: give each entry page a prefix of its own, and its screens ids with it (version.mjs --rename)`);
      }
      for (const sid of unwritten) warn("flows.js", `lists ${sid}, which isn't written yet`);
      for (const sid of written) {
        if (!listed.has(sid)) error("flows.js", `${sid} isn't in any feature`);
      }
    }
  }
}

// ---------- the screens' ids, by entry page ----------

{
  const old = [...specs.keys()].filter((id) => /^S-\d+$/.test(id));
  const prefixed = [...specs.keys()].filter(menuPrefix);
  if (old.length && prefixed.length) {
    warn("screens", `${old.join(", ")} beside ${prefixed.join(", ")}: two kinds of ids in one spec. Give the S-NN ones their entry page's prefix too, all in one run of version.mjs --rename (see The screen file in references/format.md)`);
  } else if (!old.length && starts.size >= 2) {
    const strays = prefixed.filter((id) => !starts.has(menuPrefix(id)));
    if (strays.length) {
      warn("screens", `${strays.join(", ")}: ${strays.length === 1 ? "its prefix is" : "their prefixes are"} no entry page's (${[...starts.keys()].join(", ")}). Give ${strays.length === 1 ? "it" : "each"} the prefix of the entry page it mainly belongs to (version.mjs --rename), or add its entry page to flows.js`);
    }
  }
}

// ---------- detailed features: each number a functional spec's row ----------

// What a part's row of a functional spec leaves out (format.md, A number is a row): "desc"; each
// of the five cases a part that processes something has in neither its outcomes nor its `na`; a
// list's "data" and "empty"; a link's "go", when no outcome says where it goes, by a go or in its
// text; a field's "rules". None: the row is whole.
// fermata.js has the same function, word for word, and draws the number of a part with any of
// them as an open dashed circle, on every screen; tests/part-gaps.test.mjs keeps the two the same.
function partGaps(item) {
  const said = (v) => typeof v === "string" && v.trim() !== "";
  const lines = (v) => said(v) || (Array.isArray(v) && v.length > 0 && v.every(said));
  const isMap = (v) => v != null && typeof v === "object" && !Array.isArray(v);
  if (!isMap(item)) return [];
  const outcomes = Array.isArray(item.outcomes) ? item.outcomes.filter(isMap) : [];
  const na = isMap(item.na) ? item.na : {};
  const settled = (type) => outcomes.some((o) => o.type === type) || said(na[type]);
  // An outcome that only moves: back, or a go with no message, slot or text.
  const onlyMoves = (o) => o.type === "back" || (o.go != null && !said(o.message) && o.show == null && !said(o.text));
  const acts = ["button", "input", "select", "toggle"].includes(item.kind);
  const processes = acts && (lines(item.process) || outcomes.some((o) => !onlyMoves(o)));
  return [
    !said(item.desc) && "desc",
    ...(processes ? ["success", "failure", "back", "error", "exception"].filter((type) => !settled(type)) : []),
    item.kind === "list" && !lines(item.data) && "data",
    item.kind === "list" && !settled("empty") && "empty",
    item.kind === "link" && !outcomes.some((o) => o.go != null || said(o.text)) && "go",
    item.kind === "input" && !lines(item.rules) && "rules",
  ].filter(Boolean);
}

// What a screen's own block leaves out (format.md, A number is a row): "exception", when it has a
// `pre` and neither an outcome of its own of type exception nor an `na.exception`, so what
// happens when it opens while that isn't true goes unsaid. None: the block is whole.
// fermata.js has the same function, word for word, and draws the id of such a screen dashed, on
// every screen; tests/part-gaps.test.mjs keeps the two the same.
function screenGaps(def) {
  const said = (v) => typeof v === "string" && v.trim() !== "";
  const lines = (v) => said(v) || (Array.isArray(v) && v.length > 0 && v.every(said));
  const isMap = (v) => v != null && typeof v === "object" && !Array.isArray(v);
  if (!isMap(def) || !lines(def.pre)) return [];
  const outcomes = Array.isArray(def.outcomes) ? def.outcomes.filter(isMap) : [];
  const na = isMap(def.na) ? def.na : {};
  return outcomes.some((o) => o.type === "exception") || said(na.exception) ? [] : ["exception"];
}

// What the screens of a detailed feature leave out, a warning a part (or, for numbers and the
// screen's own block, a screen).
function checkRows(id, { def, items }) {
  if (screenGaps(def).includes("exception")) {
    warn(id, "has pre, but no outcome of its own or na for exception: say what happens when it opens while its pre isn't true (an outcome of type exception), or in na why that can't happen");
  }
  const keys = Object.keys(items);
  const numbers = new Set(keys.filter((key) => /^\d+$/.test(key)).map(Number));
  const skipped = [];
  for (let n = 1; n < Math.max(0, ...numbers); n++) if (!numbers.has(n)) skipped.push(n);
  if (skipped.length) warn(id, `numbers skip ${skipped.join(", ")}: number the parts 1, 2, 3… with none left out`);
  for (const key of keys) {
    const gaps = partGaps(items[key]);
    if (gaps.includes("desc")) warn(id, `item ${key} has no desc: say in one line what the user does with it`);
    const missing = CASES.filter((name) => gaps.includes(name));
    if (missing.length) {
      warn(id, `item ${key} has no outcome or na for ${missing.join(", ")}: add an outcome for each case that can happen, or say in na why it can't`);
    }
    const list = [
      gaps.includes("data") && ["data", "what it shows, in what order"],
      gaps.includes("empty") && ["empty outcome or na.empty", "what shows when it has nothing in it"],
    ].filter(Boolean);
    if (list.length) warn(id, `item ${key} is a list with no ${list.map(([what]) => what).join(" and no ")}: say ${list.map(([, why]) => why).join(", and ")}`);
    if (gaps.includes("go")) warn(id, `item ${key} is a link with no go or text: add an outcome that goes to the screen it opens or, when that screen isn't in the spec or is outside the app, one whose text says where it goes`);
    if (gaps.includes("rules")) warn(id, `item ${key} is a field with no rules: say whether it is required, its format and its length limit`);
  }
}
for (const [id, spec] of specs) if (detailed.has(id)) checkRows(id, spec);

// ---------- reach ----------

// Units with no screen are left out: nothing clicks to them, and they move nowhere. The parts many
// screens share are on those screens, so their moves can be made from the start.
const shared = [...written].filter((sid) => COMMON.test(sid) && !unscreened.has(sid));
const firstInIndex = lines.map((src) => src.slice(8, -3)).find((sid) => written.has(sid) && !unscreened.has(sid) && !COMMON.test(sid));
const fromWhere = roots ? "an entry page" : "the first screen";
if (!roots) roots = firstInIndex ? [firstInIndex] : [];
roots.push(...shared);
// A screen that couldn't be read may go anywhere: don't blame the screens behind it. Nor may a
// screen with wf-rough, whose moves may sit in its rough places; and a move into it may sit in
// another screen's, so it isn't blamed either.
for (const sid of broken) graph.set(sid, new Set(written));
const roughly = new Set([...rough.skeleton, ...rough.part]);
for (const sid of roughly) graph.set(sid, new Set([...(graph.get(sid) || []), ...written]));
const reached = new Set(roots);
const queue = [...roots];
while (queue.length) {
  for (const next of graph.get(queue.shift()) || []) {
    if (!reached.has(next)) { reached.add(next); queue.push(next); }
  }
}
const blamed = (sid) => !broken.has(sid) && !unscreened.has(sid) && !roughly.has(sid) && !shared.includes(sid);
if (roots.length) {
  for (const sid of written) {
    if (!reached.has(sid) && blamed(sid)) warn(sid, `can't be reached by clicking from ${fromWhere}`);
  }
}
// A shared part that moves on is a way on from every screen, which doesn't describe it.
if (written.size - unscreened.size > 1 && !shared.some((sid) => graph.get(sid)?.size)) {
  for (const sid of written) {
    if (blamed(sid) && graph.has(sid) && graph.get(sid).size === 0) warn(sid, "has no way on or back (no go to another written screen)");
  }
}

// ---------- report ----------

// Waiting notes come first among the warnings: they are the user's requests.
const order = (where) => ({ notes: -1, runtime: 0, "index.html": 1, "flows.js": 2, "versions.js": 3 }[where] ?? 4);
const sorted = findings
  .map((f, i) => ({ ...f, i }))
  .sort((a, b) => (a.level === b.level ? 0 : a.level === "ERROR" ? -1 : 1)
    || order(a.where) - order(b.where)
    || (order(a.where) === 4 ? a.where.localeCompare(b.where) : 0)
    || a.i - b.i);
const errors = findings.filter((f) => f.level === "ERROR").length;
const warnings = findings.length - errors;
const runtimeLabel = ownLine == null ? "no runtime" : `runtime ${versionOf(ownLine)}`;

console.log(`fermata check: ${shown} — ${plural(written.size, "screen")}, ${hasFlows ? "flows.js" : "no flows.js"}, ${runtimeLabel}`);
for (const f of sorted) console.log(`${f.level.padEnd(5)}  ${f.where}  ${f.text}`);
console.log(`${plural(errors, "error")}, ${plural(warnings, "warning")}`);
if (moveTally.unmatched) {
  console.log(`moves: ${moveTally.matched} match the cited code, ${moveTally.unmatched} can't be matched (the cited code doesn't write their address out)`);
}
// Only with screens that hold places with wf-rough: a spec without them reads as before.
if (roughly.size) {
  console.log(`screens with wf-rough: ${plural(rough.skeleton.size, "skeleton")} (no items), ${rough.part.size} written in part`);
}
// Only when some part or screen says little, or a text runs long: a count, not a warning on each.
const thin = [
  detail.bare && `${detail.bare} of ${detail.acting} buttons, fields, dropdowns and toggles only ${detail.bare === 1 ? "moves" : "move"}, with no text or process`,
  detail.noPre && `${detail.noPre} of ${plural(detail.units, "screen")} ${detail.noPre === 1 ? "has" : "have"} no pre`,
  detail.long && `${detail.long} of ${plural(detail.texts, "text")} ${detail.long === 1 ? "is" : "are"} longer than ${LONG} characters`,
].filter(Boolean);
if (thin.length) console.log(`detail: ${thin.join(" · ")}`);
if (tally.existing) {
  console.log(`existing screens: ${tally.existing} (checked in the app ${tally.checked}, from code only ${tally.existing - tally.checked})`
    + ` · planned changes ${tally.want} · to confirm ${tally.unsure}${tally.unbuilt ? ` · unbuilt ${tally.unbuilt}` : ""}`);
} else if (tally.unbuilt) console.log(`unbuilt: ${tally.unbuilt}`);
// exitCode, not process.exit(): exiting right away after vm contexts can crash Node (seen on 24.7).
process.exitCode = errors ? 1 : 0;
