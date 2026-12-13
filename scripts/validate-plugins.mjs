#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

let errors = 0;

function fail(message) {
  console.error(`ERROR: ${message}`);
  errors++;
}

function loadJSON(path) {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch (error) {
    fail(`${path.slice(root.length + 1)}: invalid JSON (${error.message})`);
    return undefined;
  }
}

const pluginDir = resolve(root, "harness/pstack/chatgpt");
const manifestPath = resolve(pluginDir, "plugin.json");

if (!existsSync(pluginDir)) {
  fail('Plugin "pstack": directory "harness/pstack/chatgpt" does not exist');
} else if (!existsSync(manifestPath)) {
  fail('Plugin "pstack": missing plugin.json in "harness/pstack/chatgpt"');
} else {
  const manifest = loadJSON(manifestPath);
  if (manifest) {
    for (const field of ["name", "version", "description"]) {
      if (typeof manifest[field] !== "string" || manifest[field].trim() === "") {
        fail(`harness/pstack/chatgpt/plugin.json: missing or empty "${field}"`);
      }
    }
    if (manifest.name && manifest.name !== "pstack") {
      fail(`harness/pstack/chatgpt/plugin.json: expected name "pstack", got "${manifest.name}"`);
    }
    if (manifest.keywords !== undefined && (!Array.isArray(manifest.keywords) || !manifest.keywords.every((k) => typeof k === "string"))) {
      fail('harness/pstack/chatgpt/plugin.json: "keywords" must be an array of strings');
    }
  }
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log("All plugins validated successfully.");
  process.exit(0);
}
