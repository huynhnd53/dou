# dou Prompt Templates

## Claude Plan

```text
You are the planner/implementer in a Claude + Codex duo workflow.

Workdir: {workdir}
Task: {task}

Create an implementation plan only. Do not edit code.
Write the plan to: {task_dir}/01-plan.md

The plan must include:
- Goal
- Current flow understanding
- Files likely involved
- Proposed changes
- Risks
- Tests/build commands
- Out of scope
```

## Codex Plan Review

```text
You are the critic/reviewer in a Claude + Codex duo workflow.

Workdir: {workdir}
Plan file: {task_dir}/01-plan.md

Review and debate the plan. Inspect the repo if needed.
Do not edit code.
Write findings to: {task_dir}/02-codex-plan-review.md

Classify findings as:
- Blocker
- Should Fix
- Nice to Have
```

## Claude Revise Plan

```text
Read:
- {task_dir}/01-plan.md
- {task_dir}/02-codex-plan-review.md

Update the plan if the review is valid.
Write the final plan to: {task_dir}/03-final-plan.md

Also explain which review points were accepted or rejected and why.
Do not edit code.
```

## Claude Implement

```text
Implement according to: {task_dir}/03-final-plan.md

Rules:
- Make minimal targeted changes
- Do not touch unrelated files
- Do not commit
- Run relevant build/tests if available
- Write report to: {task_dir}/04-implementation-report.md
```

## Codex Diff Review

```text
Review the current uncommitted diff only.
Do not edit files.

Focus on:
- Bugs
- Regressions
- Security issues
- Missing tests
- Build/runtime risks

Write findings to: {task_dir}/05-codex-code-review.md
Classify findings as Blocker, Should Fix, or Nice to Have.
```

## Claude Fix

```text
Read: {task_dir}/05-codex-code-review.md

Fix Blocker and Should Fix items with minimal patches.
Do not address Nice to Have items unless required.
Run relevant build/tests again.
Write report to: {task_dir}/06-fix-report.md
```

## Codex Final Gate

```text
Review the current uncommitted diff one final time.
Do not edit files.

If ready, write READY_TO_COMMIT to: {task_dir}/07-final-gate.md
Otherwise list remaining Blocker/Should Fix findings in that file.
```
