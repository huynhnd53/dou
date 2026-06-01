# Live Plugin Plan: `/cl` and `/co`

We cloned the working plugins into this repo so experimental live behavior will not affect production commands:

- source `/home/ubuntu/gitlab/sa-plugin` -> `/home/ubuntu/github/dou/cl-plugin`
- source `/home/ubuntu/gitlab/codex-plugin` -> `/home/ubuntu/github/dou/co-plugin`

Renamed command/plugin identities:

- `/sa` becomes `/cl`
- `/cdx` becomes `/co`

## Implemented MVP

`/cl` and `/co` now start persistent tmux-backed live CLI sessions per project.

They preserve the same project aliases used by `/sa` and `/cdx`:

- `c` / `suaxe` -> `/home/ubuntu/gitlab/suaxe`
- `m` / `main` -> `/home/ubuntu/`
- `ma` / `myapp` -> `/home/ubuntu/gitlab/myapp`
- `a` / `mt` / `mealtracker` -> `/home/ubuntu/gitlab/meal-tracker`
- `b` / `blm` -> `/home/ubuntu/gitlab/blm`

## `/cl` Commands

```text
/cl <project> start
/cl <project> dangerous
/cl <project> stop
/cl <project> kill
/cl <project> restart
/cl <project> status
/cl <project> tail [lines]
/cl <project> send <message>
/cl <project> <message>
```

Default unknown actions are treated as a message and sent into the live Claude session.

Examples:

```text
/cl c start
/cl c send /status
/cl c dùng superpower lên plan cho task X
/cl c tail 120
/cl c stop
```

## `/co` Commands

```text
/co <project> start
/co <project> yolo
/co <project> dangerous
/co <project> stop
/co <project> kill
/co <project> restart
/co <project> status
/co <project> tail [lines]
/co <project> send <message>
/co <project> <message>
```

Default unknown actions are treated as a message and sent into the live Codex session.

Examples:

```text
/co c start
/co c review docs/plan.md and debate it
/co c tail 120
/co c stop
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

## State Files

```text
~/.dou-plugin/cl/<project>.json
~/.dou-plugin/co/<project>.json
```

## Logs

```text
~/.dou-plugin/logs/<project>/cl.log
~/.dou-plugin/logs/<project>/co.log
```

## Dashboard Goal

The future `/dou` dashboard reads the two live sessions and exposes:

- Claude tab from `/cl`
- Codex tab from `/co`
- stop/restart controls
- live tail/transcript

## Compatibility Rule

Do not modify `/home/ubuntu/gitlab/sa-plugin` or `/home/ubuntu/gitlab/codex-plugin` while experimenting here.
