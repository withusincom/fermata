// versions.js, the file that keeps a spec's earlier versions, as version.mjs writes it and as it,
// check.mjs and export.mjs read it. Not a command: those scripts import it.
// It calls fermata.versions({ current, history }) once; then each version of history has a snapshot,
// the oldest first: that version's flows.js and screen files as they were, each in a block of its
// own between two marks. In a block `fermata` is the snapshot, so the file's one call adds to it,
// and the file's own top-level names stay in the block. A screen file that is the same as in an
// earlier version isn't written again: the snapshot reuses that version's.
//   /* @fermata-snapshot 2 start */
//   (() => {
//     const v = fermata._snapshot(2);
//     /* @fermata-flows 2 start */
//     { const fermata = v;
//   …flows.js…
//     }
//     /* @fermata-flows 2 end */
//     v.reuse(1, ["AUTH-01"]);
//     /* @fermata-screen 2 AUTH-02 start */
//     { const fermata = v;
//   …screens/AUTH-02.js…
//     }
//     /* @fermata-screen 2 AUTH-02 end */
//   })();
//   /* @fermata-snapshot 2 end */
// Node 18+, no dependencies.

import { loadSpecFile } from "./sandbox.mjs";

const isObject = (value) => value != null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = (value) => typeof value === "string" && value.trim() !== "";
const isVersion = (value) => Number.isInteger(value) && value >= 1;
export const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

// A name that reaches an object's prototype rather than its data, and the ids a screen may have.
export const isUnsafe = (name) => name === "__proto__" || name === "constructor" || name === "prototype";
export const isScreenId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id) && !isUnsafe(id);

// ---------- what the file says ----------

// problems: what is wrong with the file, a line each; with any, the rest is what could be read.
// snapshots: version → { flows, screens }, with flows its list (undefined with no flows.js then)
// and screens id → { def, setup }, the reused ones among them, in the order of history's `order`.
export function readVersions(file, text) {
  const problems = [];
  const snapshots = new Map();
  const said = (value) => JSON.stringify(value) ?? "nothing";
  const { calls, failed, line } = loadSpecFile(file, text);
  const called = calls.versions.filter((entry) => entry.meta !== undefined);
  if (failed) problems.push(`can't load: ${failed}${line ? ` (line ${line})` : ""}`);
  else if (called.length !== 1) problems.push(called.length ? `calls fermata.versions ${called.length} times` : "doesn't call fermata.versions");
  if (!called.length) return { problems, current: null, history: [], snapshots };
  if (calls.screen.length || calls.flows.length) problems.push("registers a screen or flows of its own: only snapshots of earlier versions go here");
  const meta = isObject(called[0].meta) ? called[0].meta : {};
  const checkVersion = (entry, where) => {
    if (!isObject(entry)) { problems.push(`${where} must be { version, updated, note }, not ${said(entry)}`); return; }
    if (!isVersion(entry.version)) problems.push(`${where}: version must be a whole number from 1, not ${said(entry.version)}`);
    if (!isDate(entry.updated)) problems.push(`${where}: updated must be a date like 2026-12-26, not ${said(entry.updated)}`);
    if (entry.note !== undefined && !nonEmpty(entry.note)) problems.push(`${where}: note must be a non-empty string`);
  };
  checkVersion(meta.current, "current");
  if (!Array.isArray(meta.history)) problems.push("history must be a list of the earlier versions");
  const current = isObject(meta.current) ? meta.current : null;
  const history = (Array.isArray(meta.history) ? meta.history : []).filter((entry, i) => {
    checkVersion(entry, `history ${i + 1}`);
    return isObject(entry);
  });
  [...history, ...(current ? [current] : [])].map((entry) => entry.version).filter(isVersion).forEach((version, i, all) => {
    if (i && version <= all[i - 1]) problems.push(`version ${version} comes after ${all[i - 1]}: versions go up, the current one last`);
  });
  if (current?.unbuilt !== undefined && !(Array.isArray(current.unbuilt)
    && current.unbuilt.every((entry) => isObject(entry) && isScreenId(entry.screen) && nonEmpty(entry.text)))) {
    problems.push("current: unbuilt must be a list of { screen, text }: a screen taken out of the spec that the app still has, and what is left to do");
  }

  for (const taken of calls.versions.flatMap((entry) => entry.snapshots)) {
    const where = `snapshot ${said(taken.version)}`;
    if (!isVersion(taken.version)) { problems.push(`${where}: its version must be a whole number from 1`); continue; }
    if (snapshots.has(taken.version)) { problems.push(`${where} is there more than once`); continue; }
    if (taken.flows.length > 1 || taken.flows.some((list) => !Array.isArray(list))) problems.push(`${where}: fermata.flows must be called once, with a list`);
    const screens = new Map();
    const add = (id, screen) => {
      if (screens.has(id)) problems.push(`${where} has ${id} more than once`);
      else screens.set(id, screen);
    };
    for (const { id, def, setup } of taken.screens) {
      if (!isScreenId(id)) problems.push(`${where}: ${said(id)} can't be a screen's id`);
      else if (!isObject(def)) problems.push(`${where}: ${id} has no definition`);
      else add(id, { def, setup });
    }
    for (const reuse of taken.reuse) {
      const from = snapshots.get(reuse?.from);
      for (const id of Array.isArray(reuse?.ids) ? reuse.ids : [null]) {
        const screen = from?.screens.get(id);
        if (screen) add(id, screen);
        else problems.push(`${where} reuses ${said(id)} of version ${said(reuse?.from)}, which has no such screen before it`);
      }
    }
    snapshots.set(taken.version, { flows: Array.isArray(taken.flows[0]) ? taken.flows[0] : undefined, screens });
  }

  for (const { version, order } of history) {
    if (!isVersion(version)) continue;
    const snapshot = snapshots.get(version);
    if (!snapshot) { problems.push(`version ${version} has no snapshot`); continue; }
    if (order === undefined) continue;
    const { screens } = snapshot;
    if (!Array.isArray(order) || order.length !== screens.size || new Set(order).size !== order.length || !order.every((id) => screens.has(id))) {
      problems.push(`version ${version}: order must list each screen of its snapshot once`);
    } else snapshot.screens = new Map(order.map((id) => [id, screens.get(id)]));
  }
  for (const version of snapshots.keys()) {
    if (!history.some((entry) => entry.version === version)) problems.push(`snapshot ${version} isn't a version in history`);
  }
  return { problems, current, history, snapshots };
}

// ---------- its text ----------

// A spec file as a block holds it: \n line ends, without the last one, and with a mark's opening
// words, were they in the file, written so that only the file's own marks read as one.
export const blockSource = (text) => text.replace(/\r\n/g, "\n").replace(/\n$/, "").replaceAll("/* @fermata-", "/* \\x40fermata-");

// A value as versions.js writes it: { version: 1, order: ["AUTH-01"] }, what isn't given left out.
const literal = (value) => (Array.isArray(value) ? `[${value.map(literal).join(", ")}]`
  : isObject(value) ? `{ ${Object.keys(value).filter((key) => value[key] !== undefined).map((key) => `${key}: ${literal(value[key])}`).join(", ")} }`
    : JSON.stringify(value));

const mark = (what, edge) => `/* @fermata-${what} ${edge} */`;
const block = (what, name, source) => `  ${mark(what, "start")}\n  { const fermata = ${name};\n${source}\n  }\n  ${mark(what, "end")}\n`;
const snapshotText = ({ version, name, flows, reuse, screens }) => [
  `${mark(`snapshot ${version}`, "start")}\n(() => {\n  const ${name} = fermata._snapshot(${version});\n`,
  ...(flows === null ? [] : [block(`flows ${version}`, name, flows)]),
  ...reuse.map(({ from, ids }) => `  ${name}.reuse(${from}, ${literal(ids)});\n`),
  ...screens.map(({ id, source }) => block(`screen ${version} ${id}`, name, source)),
  `})();\n${mark(`snapshot ${version}`, "end")}\n`,
].join("");

// The whole file. A snapshot: { version, name, flows, reuse: [{ from, ids }], screens: [{ id, source }] },
// where name is the snapshot's own name in the file's code, and flows and source are files as
// blockSource gives them (flows null with no flows.js).
export function versionsText({ current, history, snapshots }) {
  const head = ({ version, updated, note, unbuilt, order }) => literal({ version, updated, note, unbuilt, order });
  return `fermata.versions({\n  current: ${head(current)},\n  history: [\n${history.map((entry) => `    ${head(entry)}`).join(",\n")}\n  ]\n});\n${
    snapshots.map(snapshotText).join("")}`;
}

// The snapshots in the file's text, as versionsText takes them; null when they aren't as it wrote
// them, so writing them again could lose something.
const SNAPSHOT = /\/\* @fermata-snapshot (\d+) start \*\/\n\(\(\) => \{\n {2}const (\w+) = fermata\._snapshot\(\1\);\n([\s\S]*?)\}\)\(\);\n\/\* @fermata-snapshot \1 end \*\/\n/g;
const BLOCK = / {2}\/\* @fermata-(flows|screen) \d+(?: ([\w-]+))? start \*\/\n {2}\{ const fermata = \w+;\n([\s\S]*?)\n {2}\}\n {2}\/\* @fermata-\1 [^*]* end \*\/\n/g;
const REUSE = /^ {2}\w+\.reuse\((\d+), \[(.*)\]\);$/gm;
export function snapshotsIn(text) {
  const written = text.replace(/\r\n/g, "\n");
  const start = written.indexOf("/* @fermata-snapshot ");
  const body = start < 0 ? "" : written.slice(start);
  const snapshots = [...body.matchAll(SNAPSHOT)].map(([, version, name, inside]) => {
    const blocks = [...inside.matchAll(BLOCK)].map(([, kind, id, source]) => ({ kind, id, source }));
    return {
      version: Number(version),
      name,
      flows: blocks.find(({ kind }) => kind === "flows")?.source ?? null,
      reuse: [...inside.replace(BLOCK, "").matchAll(REUSE)].map(([, from, ids]) => ({ from: Number(from), ids: [...ids.matchAll(/"([^"]*)"/g)].map((m) => m[1]) })),
      screens: blocks.filter(({ kind }) => kind === "screen").map(({ id, source }) => ({ id, source })),
    };
  });
  return snapshots.map(snapshotText).join("") === body ? snapshots : null;
}

// ---------- whether two versions say the same ----------

// Whether two versions of a screen's definition, of a field of it or of the list of flows say the
// same. What only says when it was written, where the app has it or what is still to build doesn't
// count, nor do spaces, an empty value left out, or a text written as a list of one.
// fermata.js has the same function, word for word, for what it marks as changed;
// tests/check-versions-unbuilt.test.mjs keeps the two the same.
function sameSpecContent(a, b) {
  const aside = ["version", "updated", "seen", "source", "route", "url", "from", "want", "unbuilt"];
  const read = (value, name) => {
    const text = typeof value === "function" ? String(value) : value;
    if (typeof text === "string") return text.replace(/\s+/g, " ").trim() || null;
    if (value == null || typeof value !== "object") return value == null ? null : value;
    if (Array.isArray(value)) {
      const list = value.map((item) => read(item)).filter((item) => item !== null);
      if (!list.length) return null;
      return list.length === 1 && typeof list[0] === "string" ? list[0] : list;
    }
    // The keys of states and na are names of their own, and the first of the states is the default.
    const keys = Object.keys(value).filter((key) => name === "states" || name === "na" || !aside.includes(key));
    if (name !== "states") keys.sort();
    const pairs = keys.map((key) => [key, read(value[key], key)]).filter((pair) => pair[1] !== null);
    return pairs.length ? pairs : null;
  };
  return JSON.stringify(read(a)) === JSON.stringify(read(b));
}
export { sameSpecContent };
