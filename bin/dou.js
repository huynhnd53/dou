#!/usr/bin/env node
import { projectList, runAgentCommand } from '../src/live-session.js';

const args = process.argv.slice(2);
const [first, second, third, ...restParts] = args;

if (!first || !second) {
  console.log(`Usage:
  dou <project> <cl|co> <message-or-action>
  dou <cl|co> <project> <action> [message]   # legacy

Examples:
  dou c cl start
  dou c cl dùng superpower lên plan
  dou c co review plan trong docs/abc.md
  dou cl c tail 120

Available projects:
${projectList()}`);
  process.exit(0);
}

function isAgent(value) {
  return ['cl', 'co'].includes(String(value || '').toLowerCase());
}

let agentKey;
let projectKey;
let action;
let rest;

if (isAgent(first)) {
  // Legacy shape: dou <cl|co> <project> <action> [message]
  agentKey = first.toLowerCase();
  projectKey = second;
  action = third || 'status';
  rest = restParts.join(' ');
} else if (isAgent(second)) {
  // Preferred shape: dou <project> <cl|co> <message-or-action>
  projectKey = first;
  agentKey = second.toLowerCase();
  action = third || 'status';
  rest = restParts.join(' ');
} else {
  console.error(`Usage: dou <project> <cl|co> <message-or-action>`);
  process.exit(1);
}

try {
  const output = await runAgentCommand(agentKey, projectKey, action, rest);
  console.log(output.trim() || '(no output)');
} catch (err) {
  console.error(err?.message ?? String(err));
  process.exit(1);
}
