# Existing `sa` and `cdx` Plugin Analysis

Source plugins are in `/home/ubuntu/gitlab`:

- `/home/ubuntu/gitlab/sa-plugin`
- `/home/ubuntu/gitlab/codex-plugin`

## Shared Shape

Both plugins are OpenClaw plugins exporting a default function that registers a command:

- `sa` registers command name `sa`
- `cdx` registers command name `cdx`

Both use the same hardcoded project registry:

```ts
const PROJECTS = {
  main:        { dir: "/home/ubuntu/", aliases:["m"]},
  mealtracker: { dir: "/home/ubuntu/gitlab/meal-tracker", aliases: ["a", "mt"] },
  blm:         { dir: "/home/ubuntu/gitlab/blm", aliases: ["b"] },
  suaxe:       { dir: "/home/ubuntu/gitlab/suaxe", aliases: ["c"] },
  myapp:       { dir: "/home/ubuntu/gitlab/myapp", aliases: ["ma"] },
};
```

The command format is:

```text
/sa <project> <message>
/cdx <project> <message>
```

Aliases resolve through `ALIAS_MAP`, so `/sa c ...` and `/cdx c ...` target `/home/ubuntu/gitlab/suaxe`.

Both enforce a per-project mutex with `withLock(project, fn)` to avoid concurrent runs for the same agent/project.

Both return Telegram-safe truncated output with a 4000 char limit.

Both use a 15 minute timeout and 10MB max buffer.

## `sa` Details

File: `/home/ubuntu/gitlab/sa-plugin/index.ts`

Claude binary:

```ts
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "/home/ubuntu/.nvm/versions/node/v24.15.0/bin/claude";
```

Session persistence:

```text
~/.sa-plugin/<project>.session
```

Execution mode:

```text
claude --print --output-format json --resume <savedId> --dangerously-skip-permissions <message>
```

Fresh run:

```text
claude --print --output-format json --dangerously-skip-permissions <message>
```

Output parsing:

- JSON parse stdout
- return `result`
- save `session_id`

Important implication: current `sa` is not interactive PTY. It uses Claude print mode and persists/resumes session IDs.

## `cdx` Details

File: `/home/ubuntu/gitlab/codex-plugin/index.ts`

Codex binary:

```ts
const CODEX_BIN = process.env.CODEX_BIN ?? "/home/ubuntu/.nvm/versions/node/v22.22.1/bin/codex";
```

Session persistence:

```text
~/.codex-plugin/<project>.session
```

Execution mode with saved thread:

```text
codex exec resume <savedId> --json --dangerously-bypass-approvals-and-sandbox <message>
```

Fresh run:

```text
codex exec --json --dangerously-bypass-approvals-and-sandbox <message>
```

Output parsing:

- JSONL parse stdout
- `thread.started.thread_id` becomes saved session id
- collect `item.completed` where `item.type === "agent_message"`

Important implementation detail:

```ts
child.stdin?.end();
```

This prevents Codex from waiting forever for stdin.

## Implications for `dou`

The current `sa` and `cdx` are command routers, not web terminal managers.

Therefore `dou` v1 should call the same binaries/flags/session files or share extracted adapter code. If we literally call `/sa` and `/cdx` as commands inside OpenClaw, we need to confirm the OpenClaw API exposes command dispatch. If not, the cleanest path is to copy/extract the shared adapter logic into `dou` while preserving exact behavior and storage paths.

For compatibility, `dou` should preserve:

- same project aliases
- same binary env overrides: `CLAUDE_BIN`, `CODEX_BIN`
- same session files: `~/.sa-plugin`, `~/.codex-plugin`
- same dangerous defaults
- same timeout/maxBuffer
- same parsing behavior
- same per-agent/per-project locking

## Gap vs Web Dashboard Goal

Existing plugins do not create persistent interactive terminals. They run one-shot CLI commands and return final output.

To show live debate, `dou` can still stream pseudo-steps by:

1. running each `sa`/`cdx` step as a one-shot
2. writing start/end events to `.hermes/dou/<task>/transcript.md`
3. exposing a dashboard with per-step logs rather than a true interactive CLI terminal

If true terminal tabs are required, that is a separate mode that must spawn Claude/Codex interactive sessions directly or ask `sa`/`cdx` to add PTY/session APIs.
