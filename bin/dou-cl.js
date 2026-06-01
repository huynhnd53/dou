#!/usr/bin/env node
import { parseCliArgs, projectList, runAgentCommand } from '../src/live-session.js';

const parsed = parseCliArgs(process.argv.slice(2));
if (!parsed) {
  console.log(`Usage: dou-cl <project> <start|dangerous|stop|restart|status|tail|send> [message]\n\nAvailable projects:\n${projectList()}`);
  process.exit(0);
}

try {
  const output = await runAgentCommand('cl', parsed.projectKey, parsed.action, parsed.rest);
  console.log(output.trim() || '(no output)');
} catch (err) {
  console.error(err?.message ?? String(err));
  process.exit(1);
}
