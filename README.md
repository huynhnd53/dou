# dou

`dou` is a Hermes orchestration plugin concept for running Claude (`sa`) and Codex (`cdx`) as a paired development workflow.

The plugin should not reimplement Claude/Codex process handling. It delegates to the existing, working `sa` and `cdx` plugins, then adds:

- folder/workdir based sessions
- a two-tab live dashboard for Claude and Codex terminals
- start/stop/restart controls per agent
- markdown handoff files for plan/review/implementation/final-gate
- optional loop commands for Claude plan -> Codex review -> Claude implement -> Codex final review

## Initial Goal

Build a minimal supervisor around the existing commands:

- `sa` for Claude CLI
- `cdx` for Codex CLI

## Proposed Commands

```text
/dou <folder> open
/dou <folder> start
/dou <folder> stop claude|codex|all
/dou <folder> plan "task"
/dou <folder> review-plan
/dou <folder> implement
/dou <folder> review-diff
/dou <folder> fix
/dou <folder> final
/dou <folder> full "task"
```

## Handoff Layout

```text
.hermes/dou/<task-id>/01-plan.md
.hermes/dou/<task-id>/02-codex-plan-review.md
.hermes/dou/<task-id>/03-final-plan.md
.hermes/dou/<task-id>/04-implementation-report.md
.hermes/dou/<task-id>/05-codex-code-review.md
.hermes/dou/<task-id>/06-fix-report.md
.hermes/dou/<task-id>/07-final-gate.md
.hermes/dou/<task-id>/transcript.md
```
