# pstack in ChatGPT

pstack skills use Cursor names. In ChatGPT, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the uploaded pstack folder, Project files, or skill package that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never invent a tool call or local file path that ChatGPT does not have.

## Tools

| Cursor | ChatGPT |
| --- | --- |
| `Task` | ChatGPT has no subagent tool. Run the delegated step sequentially in the current chat, or give the user a self-contained prompt to run in a separate ChatGPT tab and paste the result back. |
| `AskQuestion` | Ask directly in plain text with numbered options. |
| Open a todolist, or copy steps into the todolist tool | Keep a markdown checklist in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` from Project files, uploaded files, or the active Workspace Skill package and follow it. When you tell the user to trigger a skill, write the skill name or `/name`. |
| `/deslop`, `control-cli`, or `control-ui` from `cursor-team-kit` | This tree bundles them, plus `verify-this`, under `skills/`. Read them like any other pstack skill. ChatGPT web has no local shell or local Chromium CDP access, so use the Python sandbox for reproducible scripts, Agent mode's browser for web checks, or give the user exact local commands to run when local access is required. |
| `Grep`, `Glob` | Search uploaded files or Project files with the Python sandbox (`python` or `rg` if present) or the GitHub connector when connected. |

## Subagent fields

| Cursor | ChatGPT |
| --- | --- |
| `subagent_type: generalPurpose` | No subagent tool. Run the task inline in this chat or give the user a standalone prompt for a separate ChatGPT chat. |
| `poteto-agent`, `comment-sicko` | Read `<pstack>/agents/poteto-agent.md` or `<pstack>/agents/comment-sicko.md` and adopt that role for the step, or paste the agent file and brief into a separate ChatGPT chat to preserve review separation. |
| The `model:` line in `poteto-agent`'s file | Ignore the Cursor slug. ChatGPT runs on the model and reasoning mode selected in the chat UI. |
| `readonly: true` | Inspect without changing files or proposing edits. Leave uploaded inputs untouched in the Python sandbox and Canvas. |
| `readonly: false` | Edit in Canvas, generate downloadable files in the Python sandbox, or output patches for the user to apply locally. |
| `environment: "cloud"` | ChatGPT runs in a hosted web session with no local git worktree. Use the Python sandbox for isolated execution or ask the user to run git worktree commands locally. |
| `environment: "local"` | Omit. ChatGPT web has no direct access to the user's local machine. |
| `cloud_base_branch: <b>` | Ask the user to check out `<b>` locally or point the GitHub connector at branch `<b>`. |
| `run_in_background: true` | Omit. ChatGPT runs turns synchronously in the active chat. For parallel work, give the user prompts to run in separate ChatGPT tabs. |
| `resume` | Continue in the same ChatGPT chat, or paste the prior summary and artifact into a new chat. |
| `file_attachments` | Reference files uploaded to the chat or Project files, or ask the user to attach them. |

## Models

| Cursor | ChatGPT |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`, `grok-*`, or `gemini-*` slugs | ChatGPT runs OpenAI models only. Treat non-OpenAI slugs as `inherit-parent` and tell the user which ChatGPT model or reasoning mode fits the step. |
| `gpt-*` slugs, or OpenAI reasoning tiers | ChatGPT cannot switch models mid-turn. Tell the user which ChatGPT model and mode (`Instant`, `Thinking`, or `Pro`) to pick in the model selector when a switch matters. |
| `auto` or `inherit-parent` | Use the model currently selected in the ChatGPT session. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | Store model and budget preferences in ChatGPT **Project instructions** (or **Custom Instructions**). ChatGPT cannot read `~/.cursor/rules/pstack-models.mdc`. |
| Multi-model panels (`arena`, `interrogate`) | ChatGPT cannot spawn other vendors' models. Run distinct review angles sequentially, or ask the user to run a second opinion in another chat or provider and paste the result back. |

## setup-pstack

ChatGPT has no local `~/.cursor/rules/` folder, so `setup-pstack` outputs a Project instructions block instead of writing a file on disk. Follow its steps with these changes:

- Detect. ChatGPT cannot query an entitled-models API from inside chat. Ask the user which ChatGPT plan and modes they have (`Instant`, `Thinking`, `Pro`, and any `gpt-*` models in their picker).
- Defaults. Map Cursor budgets to ChatGPT modes: `large` (`xhigh`) maps to `Pro` or `Thinking` at highest reasoning, `medium` (`high`) maps to `Thinking`, and `small` (`medium`) maps to `Thinking` (standard) or `Instant` for routine steps. Use `inherit-parent` for every role when the user prefers to stay on their active chat model.
- Write. Output a copy-pasteable `pstack-models` block for the user to paste into their ChatGPT **Project instructions** (or **Custom Instructions**), with the `# defaults: 3` line, the `# budget` line, and one line per role.

## Paths

| Cursor | ChatGPT |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | Uploaded Workspace Skills (Business, Enterprise, Edu) or uploaded `SKILL.md` files in a ChatGPT Project's **Files** panel. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | The pstack ChatGPT tree (`harness/pstack/chatgpt/`) uploaded to a ChatGPT Project or Workspace Skills, with `plugin.json` at the bundle root. |
| `.cursor/rules/*.mdc`, always-applied rules | ChatGPT **Project instructions** (per-project, overrides global) or **Custom Instructions** (account-wide). ChatGPT never reads `.mdc` files. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file is present in Project files or the uploaded skill bundle. Read the uploaded copy first. Give the user the GitHub URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | ChatGPT has no local transcript folder. Use ChatGPT conversation history, Project chats, or an exported `conversations.json` uploaded to the chat when running `/recall`, `/reflect`, or `/automate-me`. |

## Cursor-only features

ChatGPT has no Cursor Automations, Bugbot, Cursor cloud agents, local shell access, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in ChatGPT: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL, diff, or test output, leave a placeholder or ask the user to paste the local result, and name it in the line.

| Cursor | ChatGPT |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | If the user pastes PR review comments or connects GitHub, triage them as ordinary review threads. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot comment. |
| Cursor cloud agents | Skip with the line. ChatGPT web cannot launch Cursor cloud agents or manage remote machines. |
| A built-in PR tool | ChatGPT cannot run `gh pr create` locally. Draft the PR title and body in Canvas or markdown, and give the user the exact `gh pr create` command. That is not a skip, so write no line. |
