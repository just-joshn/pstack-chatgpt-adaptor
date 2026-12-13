# pstack harness tree

This folder is generated from `pstack/skills`, `pstack/agents`, `pstack/docs/guide`, `pstack/README.md`, `pstack/LICENSE`, `pstack/plugin.json`, `chatgpt/docs/harness/chatgpt.md`, and four `cursor-team-kit` skills (`control-ui`, `control-cli`, `deslop`, `verify-this`). Do not edit generated skill files by hand.

Cursor uses `pstack/` directly, and ChatGPT uses `chatgpt/`. The tree leaves out the rest of `pstack/`, such as `pstack/automations` and `pstack/assets`. A relative link to a pstack file that the tree leaves out points at that file on GitHub `main` instead.

After editing upstream sources, run `node scripts/generate-pstack-harness-trees.mjs --source <path-to-cursor-plugins>` from the repository root and commit the result. To verify the checked-in tree, run `node scripts/generate-pstack-harness-trees.mjs --check`.
