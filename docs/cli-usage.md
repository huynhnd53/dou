# dou CLI Usage

The core live-session logic is now CLI-first. Hermes, OpenClaw, Telegram, or a web dashboard can call these scripts without knowing how Claude/Codex auth works.

## Commands

```bash
/home/ubuntu/github/dou/bin/dou-cl.js <project> <action> [message]
/home/ubuntu/github/dou/bin/dou-co.js <project> <action> [message]
/home/ubuntu/github/dou/bin/dou.js <cl|co> <project> <action> [message]
```

## Project Aliases

- `c` / `suaxe` -> `/home/ubuntu/gitlab/suaxe`
- `m` / `main` -> `/home/ubuntu/`
- `ma` / `myapp` -> `/home/ubuntu/gitlab/myapp`
- `a` / `mt` / `mealtracker` -> `/home/ubuntu/gitlab/meal-tracker`
- `b` / `blm` -> `/home/ubuntu/gitlab/blm`

## Claude Examples

```bash
/home/ubuntu/github/dou/bin/dou-cl.js c start
/home/ubuntu/github/dou/bin/dou-cl.js c dangerous
/home/ubuntu/github/dou/bin/dou-cl.js c send "/status"
/home/ubuntu/github/dou/bin/dou-cl.js c "dung superpower len plan cho task X"
/home/ubuntu/github/dou/bin/dou-cl.js c tail 120
/home/ubuntu/github/dou/bin/dou-cl.js c stop
```

## Codex Examples

```bash
/home/ubuntu/github/dou/bin/dou-co.js c start
/home/ubuntu/github/dou/bin/dou-co.js c yolo
/home/ubuntu/github/dou/bin/dou-co.js c send "review docs/plan.md"
/home/ubuntu/github/dou/bin/dou-co.js c "review va debate plan trong docs/abc.md"
/home/ubuntu/github/dou/bin/dou-co.js c tail 120
/home/ubuntu/github/dou/bin/dou-co.js c stop
```

## Session Names

```text
dou-cl-<project>
dou-co-<project>
```

Manual attach:

```bash
tmux attach -t dou-cl-suaxe
tmux attach -t dou-co-suaxe
```

## State And Logs

```text
~/.dou-plugin/cl/<project>.json
~/.dou-plugin/co/<project>.json
~/.dou-plugin/logs/<project>/cl.log
~/.dou-plugin/logs/<project>/co.log
```

## Wrapper Plugins

`cl-plugin` and `co-plugin` are now thin OpenClaw wrappers that call the CLI scripts:

- `/home/ubuntu/github/dou/bin/dou-cl.js`
- `/home/ubuntu/github/dou/bin/dou-co.js`

This keeps the core reusable by Hermes directly.
