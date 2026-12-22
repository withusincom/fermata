// The Claude Code plugin's two manifests in .claude-plugin/: they parse, name the one plugin at the
// repository root, carry the release's version, and the READMEs give the line that installs it.
// Also Codex's: the root plugin.json, with the listing for OpenAI's plugin directory, and the skill's agents/openai.yaml.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { REPO, RUNTIME_VERSION, SKILL } from "./helpers.mjs";

const read = (...parts) => readFileSync(join(...parts), "utf8");
const linesOf = (text) => text.split(/\r?\n/);
const manifest = (name) => JSON.parse(read(REPO, ".claude-plugin", name));
// The manifest Codex reads, at the repository root.
const codexManifest = () => JSON.parse(read(REPO, "plugin.json"));
const chars = (text) => [...text].length;

// The version on a runtime file's first line, as init.mjs reads it.
const runtimeVersion = (name) => (linesOf(read(SKILL, "assets/runtime", name))[0]
  .match(/^\/\*\s*fermata\s+(\S+)\s*\*\/\s*$/) || [])[1];

// The name in SKILL.md's front matter.
const skillName = () => {
  const lines = linesOf(read(SKILL, "SKILL.md"));
  assert.equal(lines[0].trim(), "---", "SKILL.md starts with its front matter");
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === "---");
  assert.ok(end > 0, "SKILL.md's front matter has no end");
  const name = lines.slice(1, end).map((line) => line.match(/^name:\s*(.*?)\s*$/)).find(Boolean);
  return name && name[1].replace(/^(["'])(.*)\1$/, "$2");
};

// owner/repo of the plugin's repository on GitHub.
const githubRepo = (plugin) => {
  assert.ok(String(plugin.repository).startsWith("https://github.com/"), "plugin.json's repository is not on GitHub");
  return plugin.repository.slice("https://github.com/".length);
};

const readmesHave = (wanted) => {
  for (const readme of ["README.md", "README.ko.md", "README.zh-CN.md"]) {
    const text = read(REPO, readme);
    for (const line of wanted) assert.ok(text.includes(line), `${readme} doesn't have ${line}`);
  }
};

// The listing in the root plugin.json.
const listing = () => {
  const { extensions } = codexManifest();
  const ui = extensions && extensions["com.openai"] && extensions["com.openai"].interface;
  assert.ok(ui && typeof ui === "object", "the root plugin.json has no extensions[\"com.openai\"].interface");
  return ui;
};

test("plugin.json and marketplace.json are JSON objects", () => {
  for (const name of ["plugin.json", "marketplace.json"]) {
    let parsed;
    try { parsed = manifest(name); } catch (err) { assert.fail(`${name}: ${err.message}`); }
    assert.ok(parsed && typeof parsed === "object" && !Array.isArray(parsed), `${name} is not an object`);
  }
});

test("the marketplace lists one plugin, fermata, at the repository root, with no version or skills of its own", () => {
  const plugin = manifest("plugin.json");
  const { plugins } = manifest("marketplace.json");
  assert.equal(plugin.name, "fermata");
  assert.ok(Array.isArray(plugins), "marketplace.json has no plugins list");
  assert.equal(plugins.length, 1);
  const [entry] = plugins;
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.source, "./");
  // Written in both places, plugin.json's version wins and the validator warns.
  assert.ok(!("version" in entry), "the version belongs in plugin.json only");
  // Left out, the plugin finds the skill under skills/ by itself.
  assert.ok(!("skills" in entry), "the plugin entry lists no skills");
});

// Plugin users get a change only when plugin.json's version is raised, so it moves with the release.
// The changes not released yet sit under "## Unreleased" at the top of CHANGELOG.md, above the
// heading of the version they will follow.
test("plugin.json, the runtime's two files and the newest version heading in CHANGELOG.md carry the same version", () => {
  const version = manifest("plugin.json").version;
  assert.match(String(version), /^\d+\.\d+\.\d+/);
  const headings = linesOf(read(REPO, "CHANGELOG.md")).filter((line) => line.startsWith("## "));
  const heading = /^##\s+Unreleased\s*$/.test(headings[0] || "") ? headings[1] : headings[0];
  const others = {
    "fermata.js": RUNTIME_VERSION,
    "fermata.css": runtimeVersion("fermata.css"),
    "CHANGELOG.md": ((heading || "").match(/^##\s+(\S+)/) || [])[1],
  };
  for (const [file, found] of Object.entries(others)) assert.equal(found, version, file);
});

test("the marketplace describes the plugin in plugin.json's words", () => {
  const { description } = manifest("plugin.json");
  assert.ok(description, "plugin.json has no description");
  assert.equal(manifest("marketplace.json").plugins[0].description, description);
});

test("the skill the plugin finds under skills/ is named fermata", () => {
  assert.equal(skillName(), "fermata");
});

// Made from the manifests, so a renamed plugin, marketplace or repository fails here until the READMEs follow.
test("all three READMEs give the line that installs the plugin, and its name for update and removal", () => {
  const plugin = manifest("plugin.json");
  const market = manifest("marketplace.json");
  const [entry] = market.plugins;
  const repo = githubRepo(plugin);
  readmesHave([`/plugin install ${entry.name} --marketplace ${repo}`, `${entry.name}@${market.name}`]);
});

// The schema of the root plugin.json allows no other keys at the root.
const CODEX_KEYS = ["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"];

test("the root plugin.json says what .claude-plugin/plugin.json says, with only the keys its schema allows", () => {
  const codex = codexManifest();
  assert.equal(codex.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  for (const key of Object.keys(codex)) {
    assert.ok(CODEX_KEYS.includes(key), `the root plugin.json has ${key}, which its schema doesn't allow`);
  }
  const claude = manifest("plugin.json");
  for (const key of ["name", "version", "description", "author", "homepage", "repository", "license", "keywords"]) {
    assert.deepEqual(codex[key], claude[key], key);
  }
});

test(".claude-plugin/plugin.json names a square PNG icon of 512 to 2048 px under 2 MB", () => {
  const claude = manifest("plugin.json");
  assert.equal(claude.icon, "./.claude-plugin/icon.png");
  const iconFile = join(REPO, claude.icon);
  assert.ok(existsSync(iconFile), `${claude.icon} doesn't exist`);
  const bytes = readFileSync(iconFile);
  assert.ok(bytes.length > 0 && bytes.length < 2 * 1024 * 1024, `icon is ${bytes.length} bytes`);
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "icon is not a PNG");
  assert.equal(bytes.subarray(12, 16).toString("ascii"), "IHDR");
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.equal(width, height, `icon is ${width}x${height}, not square`);
  assert.ok(width >= 512 && width <= 2048, `icon is ${width}px, not 512 to 2048`);
});

test("both manifests point support and privacy links to the repository, and PRIVACY.md covers retention and --run", () => {
  const claude = manifest("plugin.json");
  const ui = listing();
  for (const url of [claude.supportUrl, claude.privacyPolicyUrl, ui.supportURL, ui.privacyPolicyURL]) {
    assert.ok(typeof url === "string" && url.startsWith(`${claude.repository}/`), `link outside repository: ${url}`);
  }
  assert.equal(claude.supportUrl, ui.supportURL);
  assert.equal(claude.privacyPolicyUrl, ui.privacyPolicyURL);
  assert.ok(claude.privacyPolicyUrl.endsWith("/PRIVACY.md"), claude.privacyPolicyUrl);
  const privacy = read(REPO, "PRIVACY.md");
  for (const topic of ["localStorage", "temporary", "--run", "fermata/.serve/app.log"]) {
    assert.ok(privacy.includes(topic), `PRIVACY.md doesn't mention ${topic}`);
  }
});

test("the listing in the root plugin.json keeps to the directory's limits", () => {
  const ui = listing();
  for (const [key, max] of [["displayName", 30], ["shortDescription", 30], ["longDescription", 4000]]) {
    assert.equal(typeof ui[key], "string", `${key} is not text`);
    assert.ok(ui[key].trim(), `${key} is empty`);
    assert.ok(chars(ui[key]) <= max, `${key} has ${chars(ui[key])} characters, more than ${max}`);
  }
  const prompts = ui.defaultPrompt;
  assert.ok(Array.isArray(prompts), "defaultPrompt is not a list");
  assert.ok(prompts.length >= 1 && prompts.length <= 3, `defaultPrompt has ${prompts.length} prompts, not 1 to 3`);
  for (const prompt of prompts) {
    assert.equal(typeof prompt, "string", "a prompt in defaultPrompt is not text");
    assert.ok(prompt.trim(), "a prompt in defaultPrompt is empty");
    assert.ok(chars(prompt) <= 128, `"${prompt}" has ${chars(prompt)} characters, more than 128`);
  }
  assert.equal(new Set(prompts).size, prompts.length, "defaultPrompt repeats a prompt");
  assert.match(String(ui.brandColor), /^#[0-9A-Fa-f]{6}$/, "brandColor is not #RRGGBB");
  for (const key of ["websiteURL", "supportURL", "privacyPolicyURL"]) {
    assert.ok(String(ui[key]).startsWith("https://"), `${key} is not an https address`);
  }
});

test("the listing's four icons are square SVGs in the repository, at least 48 wide", () => {
  const ui = listing();
  for (const key of ["composerIcon", "composerIconDark", "logo", "logoDark"]) {
    const path = ui[key];
    assert.ok(typeof path === "string" && path.startsWith("./") && !path.includes(".."),
      `${key} is not a path inside the plugin: ${path}`);
    assert.ok(existsSync(join(REPO, path)), `${key}: ${path} doesn't exist`);
    const svg = read(REPO, path);
    assert.ok(svg.includes("<svg"), `${key}: ${path} is not an SVG`);
    const box = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
    assert.ok(box, `${key}: ${path} has no viewBox="0 0 W H"`);
    const [width, height] = [Number(box[1]), Number(box[2])];
    assert.equal(width, height, `${key}: ${path} is not square`);
    assert.ok(width >= 48, `${key}: ${path} is ${width} wide, less than 48`);
  }
});

// Codex shows this short description for the skill, in place of SKILL.md's long one.
test("agents/openai.yaml names the skill as SKILL.md does, in a short description of 25 to 64 characters", () => {
  const yaml = read(SKILL, "agents/openai.yaml");
  const value = (key) => {
    const found = yaml.match(new RegExp(`^[ \\t]*${key}:[ \\t]*(.*?)[ \\t]*$`, "m"));
    return found && found[1].replace(/^(["'])(.*)\1$/, "$2");
  };
  assert.equal(value("display_name"), skillName());
  const short = value("short_description");
  assert.ok(short, "agents/openai.yaml has no short_description");
  assert.ok(chars(short) >= 25 && chars(short) <= 64, `short_description has ${chars(short)} characters, not 25 to 64`);
});

// Codex reads the marketplace in .claude-plugin/ too. Made from the manifests, as above.
test("all three READMEs give the lines that add, update and remove the Codex plugin", () => {
  const plugin = codexManifest();
  const market = manifest("marketplace.json");
  const id = `${plugin.name}@${market.name}`;
  readmesHave([
    `codex plugin marketplace add ${githubRepo(plugin)}`,
    `codex plugin add ${id}`,
    `codex plugin marketplace upgrade ${market.name}`,
    `codex plugin remove ${id}`,
  ]);
});
