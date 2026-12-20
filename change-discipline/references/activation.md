# Activation

How to make the rules reach the model in every session, and in every subagent where the tool allows it (Claude Code and Codex).

## Contents

- Why hooks
- Install
- The core script
- Inside SPECDIVIDE
- Hooks per tool: Claude Code, Codex, Copilot CLI, Cursor, Gemini CLI, Antigravity, OpenCode
- Always-on file fallback
- One-line fallback
- Check that it loaded

## Why hooks

A skill that waits for the model to pick it may never load. In JetBrains' test, a passively installed skill activated in 0 of 10 sessions, and injecting its ruleset into the context was "the only configuration that produces measurable results". A `SessionStart` hook fires whatever the model decides: in ponytail's own benchmark, its hook fired even in the baseline arm ([evidence.md](evidence.md)). This skill therefore keeps its rules in one core block that hooks inject.

Three routes, the most reliable first:

1. **A hook** runs `scripts/core.mjs`, which reads the installed SKILL.md at every session start. `npx skills update` takes effect in the next session.
2. **An always-on file** holds a pasted copy of the core block itself, not a pointer to it. Paste it again after an update.
3. **A one-line pointer** in CLAUDE.md or AGENTS.md. It is the cheapest route and the least reliable one, because the model still has to choose to load the skill.

## Install

```bash
npx skills add b4r7x/agent-skills@change-discipline -g -a claude-code -a codex -a github-copilot -a cursor -a gemini-cli -a antigravity -a opencode -y
```

A global install keeps the canonical copy in `~/.agents/skills/change-discipline/`, and the other agents get links to it. The hook commands below use that path. For a project install, use `.agents/skills/change-discipline/` from the project root. The hooks need `node` on the PATH that the tool sees.

This repo ships no plugin manifest, so you add the hooks by hand from the snippets below.

## The core script

```bash
node ~/.agents/skills/change-discipline/scripts/core.mjs                        # plain text
node ~/.agents/skills/change-discipline/scripts/core.mjs --json                 # {"additionalContext": …}
node ~/.agents/skills/change-discipline/scripts/core.mjs --cursor               # {"additional_context": …}
node ~/.agents/skills/change-discipline/scripts/core.mjs --event SubagentStart  # {"hookSpecificOutput": {"hookEventName": "SubagentStart", "additionalContext": …}}
```

The core block is about 5,500 characters (measured 2026-09-29). That fits every cap below: 10,000 characters in Claude Code, about 2,500 tokens in Codex. If SKILL.md loses its core block, or the script gets an unknown flag, it exits with 1 and one line on stderr, so a hook never sends a JSON-only host plain text by accident.

## Inside SPECDIVIDE

No hook is needed. SPECDIVIDE finds the global install in `~/.agents/skills`. Select the skill with `/skills change-discipline` in the TUI, or with `--skills change-discipline` on `start`, `resume` or `continue`. SPECDIVIDE inlines each selected skill into the prompt of every seat (planner, implementer and reviewer), inside a 16,000-character budget that all selected skills share.

That budget takes the SKILL.md bodies first, then each `references/*.md` file whole while it fits; a file that does not fit is skipped and named, and the next one is tried. Selected alone, this skill fills about 15,970 of the 16,000 characters with its body and `examples.md` (measured 2026-12-20), and SPECDIVIDE names `activation.md`, `evidence.md` and `rationalizations.md` as not inlined. With other skills selected, `examples.md` may not fit, and the smaller `rationalizations.md` may take its place. The body alone is about 9,440 characters: when the skills selected before this one have bodies of more than about 6,560 characters, SPECDIVIDE names this whole skill by path instead of inlining it.

If a tool that SPECDIVIDE runs as a seat also fires the session hooks below, it gets the rules twice. The two copies are identical, so the only cost is tokens.

## Hooks per tool

| Tool | Hook file | What fires | Always-on file |
|---|---|---|---|
| Claude Code | `~/.claude/settings.json` | `SessionStart` (plain), `SubagentStart` (`--event`) | `CLAUDE.md` |
| Codex | `~/.codex/hooks.json` | `SessionStart`, `SubagentStart` (plain) | `AGENTS.md` |
| Copilot CLI | `~/.copilot/hooks/change-discipline.json` | `sessionStart` (`--json`) | `copilot-instructions.md` |
| Cursor | `~/.cursor/hooks.json` | `sessionStart` (`--cursor`) | `.cursor/rules/*.mdc`, `alwaysApply: true` |
| Gemini CLI | `~/.gemini/settings.json` | `SessionStart` (`--event`) | `GEMINI.md` |
| Antigravity | no hook adds session context | none | `.agents/rules/*.md`, `trigger: always_on` |
| OpenCode | experimental plugin | `experimental.chat.system.transform` | `AGENTS.md` |

Merge each snippet into the file's existing `hooks` object; do not replace the file.

### Claude Code

`~/.claude/settings.json` (or `.claude/settings.json` for one project):

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|compact|fork",
        "hooks": [
          { "type": "command", "command": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\"" }
        ]
      }
    ],
    "SubagentStart": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\" --event SubagentStart" }
        ]
      }
    ]
  }
}
```

- `SessionStart` adds plain stdout to the context, capped at 10,000 characters.
- `SessionStart` context never reaches subagents. `SubagentStart` does, but only in the JSON form that `--event SubagentStart` prints.

### Codex

`~/.codex/hooks.json` (or `[hooks]` tables in `~/.codex/config.toml`, or `.codex/hooks.json` in a repo):

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|compact",
        "hooks": [
          { "type": "command", "command": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\"" }
        ]
      }
    ],
    "SubagentStart": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\"" }
        ]
      }
    ]
  }
}
```

- Codex runs a hook only after you trust it. Open `/hooks` and trust both entries.
- Plain stdout becomes developer context, for the session and for each subagent.
- Each hook output is limited to about 2,500 tokens by default, and the core block fits. Above the limit, Codex saves the text to a file and shows the model a head-and-tail preview. Set `"additionalContextLimit"` on the handler only if you extend the block.

### Copilot CLI

`~/.copilot/hooks/change-discipline.json` (or `.github/hooks/change-discipline.json` in a repo):

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "type": "command",
        "bash": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\" --json",
        "timeoutSec": 10
      }
    ]
  }
}
```

- `sessionStart` is the only injection point. Copilot drops the output of command hooks on `userPromptSubmitted`.

### Cursor

`~/.cursor/hooks.json`:

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      { "command": "node ../.agents/skills/change-discipline/scripts/core.mjs --cursor" }
    ]
  }
}
```

- User hooks run from `~/.cursor/`, so the path is relative to it. Project hooks in `.cursor/hooks.json` run from the project root.
- Cursor reads JSON only, with the snake_case key `additional_context`. It keeps the value on the conversation and sends it with every request.
- It does not reach subagents: the output of `subagentStart` has no context field.
- Cursor 3.1.15 dropped this context: a bug [reported on the Cursor forum](https://forum.cursor.com/t/sessionstart-hook-additional-context-is-never-injected-into-agents-initial-system-context/158452) in April 2026, where a Cursor team member replied "This is a bug on our side". Ponytail verified the injection on Cursor 3.20.17. If a new chat cannot quote §3, use the rule file:

```bash
{ printf -- '---\ndescription: change-discipline core rules\nalwaysApply: true\n---\n\n'; node ~/.agents/skills/change-discipline/scripts/core.mjs; } > .cursor/rules/change-discipline.mdc
```

### Gemini CLI

`~/.gemini/settings.json` (or `.gemini/settings.json` for one project):

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "name": "change-discipline",
            "type": "command",
            "command": "node \"$HOME/.agents/skills/change-discipline/scripts/core.mjs\" --event SessionStart"
          }
        ]
      }
    ]
  }
}
```

- Stdout must be JSON only.
- The entry has no matcher, so it fires on every start source (`startup`, `resume`, `clear`).
- An interactive session gets the context as its first turn. A non-interactive run gets it in front of the prompt.

### Antigravity

Antigravity has hooks (`PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, `Stop`), but none of them adds session context: `PreInvocation` can only inject conversation steps. Use an always-on rule instead, in the workspace (`.agents/rules/`) or globally (`~/.gemini/config/rules/`):

```bash
{ printf -- '---\ntrigger: always_on\n---\n\n'; node ~/.agents/skills/change-discipline/scripts/core.mjs; } > .agents/rules/change-discipline.md
```

- Antigravity reads only the direct `.md` children of `rules/`, not subfolders.
- It injects `always_on` rules in full on every turn. All of them share a 20,000-token budget, and it truncates any one rule file above 24,000 bytes.

### OpenCode

The reliable route is `AGENTS.md`: the project's, or `~/.config/opencode/AGENTS.md` for every project. OpenCode V2 reads `AGENTS.md` only (there is no `CLAUDE.md` fallback), and its `instructions` config key does not load files yet.

```bash
node ~/.agents/skills/change-discipline/scripts/core.mjs >> ~/.config/opencode/AGENTS.md
```

Experimental: OpenCode loads plugins from `~/.config/opencode/plugins/` at startup, and a plugin can append the core block to the system prompt through `experimental.chat.system.transform`. Ponytail's OpenCode plugin uses this hook. An OpenCode issue ([#17100](https://github.com/anomalyco/opencode/issues/17100), March 2026, closed as not planned) reported that changes made in it never reached the model. Run the check at the end of this page before you rely on it.

```js
// ~/.config/opencode/plugins/change-discipline.js
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const core = execFileSync('node', [`${homedir()}/.agents/skills/change-discipline/scripts/core.mjs`], { encoding: 'utf8' });

export const ChangeDiscipline = async () => ({
  'experimental.chat.system.transform': async (_input, output) => {
    if (output.system.length === 0) output.system.push(core);
    else output.system[output.system.length - 1] += `\n\n${core}`;
  },
});
```

The plugin appends to the last system entry, as ponytail's does, because some strict backends reject a second system message.

## Always-on file fallback

Where a tool has no usable hook, paste the core block itself into its always-on file:

| Tool | Project file | Global file |
|---|---|---|
| Claude Code | `CLAUDE.md` | `~/.claude/CLAUDE.md` |
| Codex | `AGENTS.md` | `~/.codex/AGENTS.md` |
| Copilot CLI | `.github/copilot-instructions.md` | `~/.copilot/copilot-instructions.md` |
| Cursor | `.cursor/rules/change-discipline.mdc` with `alwaysApply: true` | none |
| Gemini CLI | `GEMINI.md` | `~/.gemini/GEMINI.md` |
| Antigravity | `.agents/rules/change-discipline.md` with `trigger: always_on` | `~/.gemini/config/rules/change-discipline.md` |
| OpenCode | `AGENTS.md` | `~/.config/opencode/AGENTS.md` |

```bash
node ~/.agents/skills/change-discipline/scripts/core.mjs >> AGENTS.md
```

A pasted copy does not follow `npx skills update`. Paste it again after an update.

## One-line fallback

```text
Before changing code, load change-discipline and run its §9 check on your diff before hand-back.
```

## Check that it loaded

Start a fresh session and ask: "Without opening any file or skill, what does change-discipline §3 say?" A hooked session answers with the chokepoint rule. Ask the same inside a subagent. A session that has to open SKILL.md to answer did not get the hook.
