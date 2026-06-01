# dou Dashboard

The Hermes `/dou` wrapper now auto-starts a web dashboard when invoked.

## URL

```text
http://0.0.0.0:3099/<folder-or-alias>
```

Example:

```text
/dou c cl status
```

Response includes:

```text
Dashboard: http://0.0.0.0:3099/c
```

The dashboard page now uses browser-style tabs in the top bar:

- Claude CLI (`cl`)
- Codex CLI (`co`)

Only the active terminal is shown. Each tab supports:

- Start
- Danger/Yolo
- Status
- Tail
- Stop
- Send prompt

## Implementation

- Dashboard server: `bin/dou-dashboard.js`
- Host: `0.0.0.0`
- Port: `3099`
- API endpoints: `/api/<project>/<cl|co>/<action>`

The server controls the same tmux sessions used by the CLI:

- Claude: `dou-cl-<project>`
- Codex: `dou-co-<project>`

## Notes

Current implementation is a simple unauthenticated dashboard. Put it behind a reverse proxy/auth layer before exposing it publicly.
