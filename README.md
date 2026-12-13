# pstack-chatgpt-adaptor

ChatGPT adapter and generated harness tree for [pstack](https://github.com/cursor/plugins/tree/main/pstack), including the four `cursor-team-kit` skills that pstack references (`control-cli`, `control-ui`, `deslop`, and `verify-this`).

## Structure

- [harness/pstack/chatgpt/](harness/pstack/chatgpt/) holds the generated pstack tree for ChatGPT (64 skills, 2 agents, 9 guide docs, `plugin.json`, and `README.md`).
- [harness/pstack/chatgpt/docs/harness/chatgpt.md](harness/pstack/chatgpt/docs/harness/chatgpt.md) maps every Cursor tool, subagent field, model slug, path, and Cursor-only feature to ChatGPT.
- [scripts/generate-pstack-harness-trees.mjs](scripts/generate-pstack-harness-trees.mjs) generates `harness/pstack/chatgpt/` from a `cursor/plugins` checkout and validates the checked-in tree.
- [scripts/check-pstack-docs.mjs](scripts/check-pstack-docs.mjs) checks `README.md` and `docs/guide/` against the skills, playbooks, and agents in `harness/pstack/chatgpt/`.
- [scripts/validate-plugins.mjs](scripts/validate-plugins.mjs) validates `harness/pstack/chatgpt/plugin.json`.

## Use in ChatGPT

- **Workspace Skills** (Business, Enterprise, Edu): upload the zipped skill folders from `harness/pstack/chatgpt/skills/` under **Plugins -> Skills -> Upload**.
- **ChatGPT Projects** (Free, Plus, Pro): create a Project, upload the files from `harness/pstack/chatgpt/` to **Files**, and add a Project instruction telling ChatGPT to read `docs/harness/chatgpt.md` once per session before following any `SKILL.md`.

## Verify or regenerate

```bash
node scripts/generate-pstack-harness-trees.mjs --check
node scripts/check-pstack-docs.mjs
node scripts/validate-plugins.mjs
node --test scripts/test/check-new-plugin-pr.test.mjs
```

To regenerate from a local clone of `cursor/plugins`:

```bash
node scripts/generate-pstack-harness-trees.mjs --source /path/to/cursor/plugins
```
