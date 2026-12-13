# Changelog

All notable changes to `pstack-chatgpt-adaptor` are documented in this file.

## [0.15.51] - 2026-12-12

### Added

- Added the ChatGPT web adapter at `harness/pstack/chatgpt/docs/harness/chatgpt.md` mapping Cursor tools, subagent fields, model slugs, `setup-pstack`, paths, and Cursor-only features to ChatGPT.
- Generated the ChatGPT pstack tree under `harness/pstack/chatgpt/` with 60 pstack skills, 4 bundled `cursor-team-kit` skills (`control-cli`, `control-ui`, `deslop`, `verify-this`), 2 agents, 9 guide docs, `plugin.json`, `LICENSE`, and `README.md`.
- Added `scripts/generate-pstack-harness-trees.mjs` to regenerate `harness/pstack/chatgpt/` from a `cursor/plugins` checkout and validate the checked-in tree with `--check`.
- Added `scripts/check-pstack-docs.mjs`, `scripts/validate-plugins.mjs`, `scripts/check-new-plugin-pr.mjs`, and `scripts/test/check-new-plugin-pr.test.mjs` adapted for the ChatGPT harness tree.
- Updated root `README.md` with repository layout, ChatGPT Workspace Skills and Projects setup instructions, and verification commands.
