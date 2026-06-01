# dou Design Notes

## Principle

`dou` is a conductor, not a replacement for existing agent plugins.

It must call the existing `sa` and `cdx` plugin paths so it inherits:

- authentication already configured on the VPS
- resume behavior
- dangerous/yolo mode behavior
- workdir/folder mapping
- process/session behavior
- VPS-specific PATH and CLI workarounds

## Components

### 1. Folder Registry

Maps a short folder id to a safe whitelisted path.

Example:

```json
{
  "folders": {
    "suaxe-v2": {
      "path": "/home/ubuntu/suaxe/V2"
    }
  }
}
```

### 2. Command Adapter

Small layer that invokes existing commands:

```text
sa <folder> <prompt>
cdx <folder> <prompt>
```

The exact invocation should match the currently working Hermes plugin APIs.

### 3. Web Dashboard

URL shape:

```text
https://agent.huynhnd.id.vn/<folder-id>
```

Required tabs:

- Claude terminal: session created/controlled via `sa`
- Codex terminal: session created/controlled via `cdx`

Required controls:

- start Claude
- stop Claude
- resume Claude
- start Codex
- stop Codex
- run Codex workspace-write/yolo mode via existing `cdx` options
- stop all

### 4. Handoff Files

Each automated loop writes durable markdown files under the target repo:

```text
.hermes/dou/<task-id>/
```

These files are the protocol between Claude and Codex.

### 5. Orchestration Loop

Default full loop:

1. Claude creates plan via `sa`.
2. Codex reviews plan via `cdx`.
3. Claude revises plan via `sa`.
4. Claude implements via `sa`.
5. Codex reviews uncommitted diff via `cdx`.
6. Claude fixes blockers/should-fix via `sa`.
7. Codex performs final gate via `cdx`.

## MVP Scope

Phase 1:

- create folder registry
- create command adapter placeholders
- define handoff prompt templates
- document CLI/web API shape

Phase 2:

- implement dashboard with two tabs
- connect tabs to existing plugin sessions
- add stop/restart controls

Phase 3:

- implement automated loop commands
- add transcript and Telegram checkpoint summaries
