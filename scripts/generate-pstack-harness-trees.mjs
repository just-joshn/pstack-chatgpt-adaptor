#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "harness", "pstack");
const TREE = "chatgpt";
const ADAPTER = "docs/harness/chatgpt.md";
const GUIDE = "docs/guide";
const MANIFESTS = ["plugin.json"];
const BUNDLED_TEAM_KIT_SKILLS = ["control-ui", "control-cli", "deslop", "verify-this"];
const COMMAND = "node scripts/generate-pstack-harness-trees.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;
const ADAPTER_LINE =
  `In ChatGPT, read [the ChatGPT adapter](../../${ADAPTER}) once per session before you follow this skill. ` +
  "It maps the Cursor names in pstack skills to ChatGPT.";

const README = `# pstack harness tree

This folder is generated from \`pstack/skills\`, \`pstack/agents\`, \`pstack/${GUIDE}\`, \`pstack/README.md\`, \`pstack/LICENSE\`, \`pstack/plugin.json\`, \`${TREE}/${ADAPTER}\`, and four \`cursor-team-kit\` skills (\`${BUNDLED_TEAM_KIT_SKILLS.join("`, `")}\`). Do not edit generated skill files by hand.

Cursor uses \`pstack/\` directly, and ChatGPT uses \`${TREE}/\`. The tree leaves out the rest of \`pstack/\`, such as \`pstack/automations\` and \`pstack/assets\`. A relative link to a pstack file that the tree leaves out points at that file on GitHub \`main\` instead.

After editing upstream sources, run \`${COMMAND} --source <path-to-cursor-plugins>\` from the repository root and commit the result. To verify the checked-in tree, run \`${COMMAND} --check\`.
`;

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function parseSourceArg() {
  const index = process.argv.indexOf("--source");
  if (index !== -1 && process.argv[index + 1]) return resolvePath(process.argv[index + 1]);
  if (existsSync(join(ROOT, "pstack", "skills"))) return ROOT;
  return undefined;
}

function classify(skillsDir, skill, allSkills) {
  const dir = join(skillsDir, skill);
  const others = allSkills.filter((name) => name !== skill).join("|");
  const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
  const linksToSkill = (line, name) => line.includes(`(../${name}/`);
  const namesBareSkill = (line) =>
    [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
  const usesCursorNames = new Set();
  for (const path of walk(dir).filter((path) => path.endsWith(".md"))) {
    const text = readFileSync(path, "utf8");
    for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
    if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
  }
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  const wrap = usesCursorNames.size > 0 && /^# /m.test(text);
  return { usesCursorNames, wrap };
}

function validateSkills(skillsDir, adapterPath, checkAdapterLine) {
  const skills = readdirSync(skillsDir)
    .filter((name) => existsSync(join(skillsDir, name, "SKILL.md")))
    .sort();
  const classes = new Map(skills.map((skill) => [skill, classify(skillsDir, skill, skills)]));
  const problems = [];
  const users = new Map();
  for (const [skill, { usesCursorNames, wrap }] of classes) {
    const skillFile = join(skillsDir, skill, "SKILL.md");
    const body = readFileSync(skillFile, "utf8");
    if (usesCursorNames.size > 0 && !wrap) problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
    if (checkAdapterLine && wrap && !body.includes(ADAPTER_LINE)) {
      problems.push(`skills/${skill}/SKILL.md uses Cursor names but is missing the ChatGPT adapter line`);
    }
    for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
    const frontmatter = body.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
    if (!SKILL_NAME.test(skill) || skill.length > 64) {
      problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
    }
  }
  const adapter = readFileSync(adapterPath, "utf8");
  for (const [key, using] of users) {
    if (!adapter.includes(key)) problems.push(`ChatGPT adapter has no row for ${key}, used by ${using.join(", ")}`);
  }
  return { skills, classes, problems };
}

function resolveRelative(baseDir, from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
  const path = posix.join(posix.dirname(from), target).replace(/\/$/, "");
  return existsSync(join(baseDir, path)) ? path : undefined;
}

function has(files, path) {
  return files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
}

function adaptReadmeForChatGPT(text) {
  let out = text.replace(
    /in claude code:[\s\S]*?ci fails while the generated copy is out of date\./,
    [
      "in chatgpt:",
      "",
      "- **workspace skills** (business, enterprise, edu): upload the zipped `harness/pstack/chatgpt/` skill packages under **plugins -> skills -> upload**.",
      "- **chatgpt projects** (free, plus, pro): create a project, upload the files from `harness/pstack/chatgpt/` as project knowledge, and tell project instructions to read `docs/harness/chatgpt.md` and follow the requested `SKILL.md`.",
      "",
      "the [chatgpt adapter](./docs/harness/chatgpt.md) maps every cursor name to chatgpt. in chatgpt, `/setup-pstack` outputs a model preference block to paste into project instructions or custom instructions, and a step that needs a cursor-only feature, such as bugbot or automations, is skipped with a one-line note.",
      "",
      "chatgpt uses the generated tree in [`harness/pstack/chatgpt/`](./), which bundles `control-ui`, `control-cli`, `deslop`, and `verify-this` from `cursor-team-kit`. after changing upstream sources, run `node scripts/generate-pstack-harness-trees.mjs --source <path-to-cursor-plugins>` from the repository root and commit the result.",
    ].join("\n"),
  );
  const bundledRows = [
    "| [`/control-cli`](./skills/control-cli/SKILL.md) | bundled from `cursor-team-kit`. build or adapt a local harness to drive, inspect, and profile an interactive cli or tui. |",
    "| [`/control-ui`](./skills/control-ui/SKILL.md) | bundled from `cursor-team-kit`. build or adapt a local browser/cdp harness to drive and inspect a web, ide, or electron ui. |",
    "| [`/deslop`](./skills/deslop/SKILL.md) | bundled from `cursor-team-kit`. remove ai-generated code slop and clean up code style before commit. |",
    "| [`/verify-this`](./skills/verify-this/SKILL.md) | bundled from `cursor-team-kit`. verify a claim with fresh local evidence: baseline, treatment, and verdict. |",
  ].join("\n");
  out = out.replace(
    "| [`/technical-writing`](./skills/technical-writing/SKILL.md) | layered doc standard (Diátaxis + Google developer style + STE + Global English) for docs, RFCs, readmes, PR descriptions, commit messages. |",
    `$&\n${bundledRows}`,
  );
  out = out.replace(
    "- `/deslop` and the `deslop` skill ship in the `cursor-team-kit` plugin.\n- `control-cli` (for CLIs and TUIs) and `control-ui` (for browser, Electron, web) ship in `cursor-team-kit` too.",
    "- `/deslop`, `control-cli`, `control-ui`, and `verify-this` from `cursor-team-kit` are bundled directly in this ChatGPT tree under `skills/`.",
  );
  return out;
}

function adaptSetupGuideForChatGPT(text) {
  return text.replace(
    /In Claude Code, run `\/plugin marketplace add cursor\/plugins`, then `\/plugin install pstack@cursor-plugins`\.[\s\S]*?The \[Claude Code adapter\]\(\.\.\/harness\/claude-code\.md\) covers the other differences\./,
    "In ChatGPT, upload the skills from `harness/pstack/chatgpt/` to Workspace Skills (Business, Enterprise, Edu) or to a ChatGPT Project's Files panel, and point Project instructions at [the ChatGPT adapter](../harness/chatgpt.md). `/setup-pstack` outputs a model preference block to paste into Project instructions or Custom Instructions. The [ChatGPT adapter](../harness/chatgpt.md) covers the other differences.",
  );
}

function adaptPotetoHelpForChatGPT(text) {
  return text.replace(
    /pstack is built for Cursor, and it also installs in Claude Code[\s\S]*?skipped with a one-line note\./,
    "pstack is built for Cursor, and this tree adapts it for ChatGPT via Workspace Skills or ChatGPT Projects. The [ChatGPT adapter](../../docs/harness/chatgpt.md) maps every Cursor name, and a step that needs a Cursor-only feature, such as Bugbot or Automations, is skipped with a one-line note.",
  );
}

const sourceRoot = parseSourceArg();
const checkOnly = process.argv.includes("--check");

if (!sourceRoot) {
  const treeRoot = join(OUT, TREE);
  const skillsDir = join(treeRoot, "skills");
  const adapterPath = join(treeRoot, ADAPTER);
  if (!existsSync(treeRoot) || !existsSync(adapterPath)) {
    console.log(`FAIL ${treeRoot} or ${adapterPath} does not exist. Pass --source <path-to-cursor-plugins> to generate.`);
    process.exit(1);
  }
  const { skills, problems } = validateSkills(skillsDir, adapterPath, true);
  for (const bundled of BUNDLED_TEAM_KIT_SKILLS) {
    if (!existsSync(join(skillsDir, bundled, "SKILL.md"))) {
      problems.push(`harness/pstack/${TREE}/skills/${bundled}/SKILL.md is missing`);
    }
  }
  const files = new Map(walk(treeRoot).map((path) => [relative(treeRoot, path), file(path)]));
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const target = href.replace(/[#?].*/, "");
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      const normalized = posix.normalize(posix.join(posix.dirname(path), target)).replace(/\/$/, "");
      if (normalized.startsWith("..")) {
        if (!existsSync(resolvePath(treeRoot, normalized))) {
          problems.push(`harness/pstack/${TREE}/${path} links to ${href}, which does not exist`);
        }
        continue;
      }
      if (!has(files, normalized)) {
        problems.push(`harness/pstack/${TREE}/${path} links to ${href}, which is not in the tree`);
      }
    }
  }
  for (const problem of problems) console.log(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`harness/pstack/${TREE} is valid (${skills.length} skills).`);
  process.exit(0);
}

const PSTACK = join(sourceRoot, "pstack");
const SKILLS = join(PSTACK, "skills");
const TEAM_KIT_SKILLS = join(sourceRoot, "cursor-team-kit", "skills");
const adapterSource = existsSync(join(OUT, TREE, ADAPTER))
  ? join(OUT, TREE, ADAPTER)
  : join(PSTACK, ADAPTER);

if (!existsSync(adapterSource)) {
  console.log(`FAIL missing ChatGPT adapter at ${adapterSource}`);
  process.exit(1);
}

const { skills, classes, problems } = validateSkills(SKILLS, adapterSource, false);
for (const bundled of BUNDLED_TEAM_KIT_SKILLS) {
  if (!existsSync(join(TEAM_KIT_SKILLS, bundled, "SKILL.md"))) {
    problems.push(`missing bundled cursor-team-kit skill ${bundled} in ${TEAM_KIT_SKILLS}`);
  }
}
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

function render() {
  const copies = [
    ...walk(SKILLS),
    ...walk(join(PSTACK, "agents")),
    ...walk(join(PSTACK, GUIDE)),
    join(PSTACK, "README.md"),
  ];
  const files = new Map(copies.map((path) => [relative(PSTACK, path), file(path)]));
  files.set(ADAPTER, file(adapterSource));
  for (const bundled of BUNDLED_TEAM_KIT_SKILLS) {
    const dir = join(TEAM_KIT_SKILLS, bundled);
    for (const path of walk(dir)) {
      files.set(join("skills", bundled, relative(dir, path)), file(path));
    }
  }
  for (const [skill, { wrap }] of classes) {
    const path = `skills/${skill}/SKILL.md`;
    const text = files.get(path).bytes.toString("utf8");
    if (wrap) files.get(path).bytes = Buffer.from(text.replace(/^(# .*)\n+/m, `$1\n\n${ADAPTER_LINE}\n\n`));
  }
  files.set("README.md", {
    bytes: Buffer.from(adaptReadmeForChatGPT(files.get("README.md").bytes.toString("utf8"))),
    executable: false,
  });
  const setupGuide = `${GUIDE}/01-setup.md`;
  files.set(setupGuide, {
    bytes: Buffer.from(adaptSetupGuideForChatGPT(files.get(setupGuide).bytes.toString("utf8"))),
    executable: false,
  });
  const potetoHelp = "skills/poteto-help/SKILL.md";
  files.set(potetoHelp, {
    bytes: Buffer.from(adaptPotetoHelpForChatGPT(files.get(potetoHelp).bytes.toString("utf8"))),
    executable: false,
  });
  files.set("LICENSE", file(join(PSTACK, "LICENSE")));
  for (const manifest of MANIFESTS) files.set(manifest, file(join(PSTACK, "plugin.json")));
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const target = resolveRelative(PSTACK, path, href);
      if (!target || target.split("/")[0] === ".." || has(files, target)) return link;
      const kind = statSync(join(PSTACK, target)).isDirectory() ? "tree" : "blob";
      return `](${GITHUB}/${kind}/main/pstack/${target}${href.slice(href.search(/[#?]|$/))})`;
    });
    entry.bytes = Buffer.from(text);
  }
  return files;
}

const files = render();
const rendered = new Map([["README.md", { bytes: Buffer.from(README), executable: false }]]);
const dangling = [];
for (const [path, entry] of files) {
  rendered.set(`${TREE}/${path}`, entry);
  if (!path.endsWith(".md")) continue;
  for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
    const target = resolveRelative(PSTACK, path, href);
    if (target && !has(files, target)) dangling.push(`harness/pstack/${TREE}/${path} links to ${href}, which is not in the tree`);
  }
}
for (const link of dangling) console.log(`FAIL ${link}`);
if (dangling.length > 0) process.exit(1);

if (checkOnly) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...rendered.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [rendered.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`harness/pstack/${path}`);
  if (drifted.length > 0) {
    console.log(`harness/pstack is out of date. Run \`${COMMAND} --source <path-to-cursor-plugins>\` and commit the result.`);
    process.exit(1);
  }
  console.log("harness/pstack is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  const wrapped = [...classes.values()].filter(({ wrap }) => wrap).length;
  console.log(`${skills.length + BUNDLED_TEAM_KIT_SKILLS.length} skills (${BUNDLED_TEAM_KIT_SKILLS.length} bundled from cursor-team-kit), ${wrapped} SKILL.md files with the adapter line`);
}
