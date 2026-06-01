import { execFile } from 'node:child_process';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const PROJECTS = {
  main: { dir: '/home/ubuntu/', aliases: ['m'] },
  mealtracker: { dir: '/home/ubuntu/gitlab/meal-tracker', aliases: ['a', 'mt'] },
  blm: { dir: '/home/ubuntu/gitlab/blm', aliases: ['b'] },
  suaxe: { dir: '/home/ubuntu/gitlab/suaxe', aliases: ['c'] },
  myapp: { dir: '/home/ubuntu/gitlab/myapp', aliases: ['ma'] },
};

const ALIAS_MAP = new Map();
for (const [name, cfg] of Object.entries(PROJECTS)) {
  ALIAS_MAP.set(name, name);
  for (const alias of cfg.aliases) ALIAS_MAP.set(alias, name);
}

const TMUX_BIN = process.env.TMUX_BIN ?? 'tmux';
const DEFAULT_HOME = process.env.HOME ?? '/home/ubuntu';
const LOG_DIR = join(DEFAULT_HOME, '.dou-plugin', 'logs');
const STATE_ROOT = join(DEFAULT_HOME, '.dou-plugin');

export const AGENTS = {
  cl: {
    label: 'Claude',
    stateDir: join(STATE_ROOT, 'cl'),
    sessionPrefix: 'dou-cl',
    logFile: 'cl.log',
    command: process.env.CLAUDE_BIN ?? '/home/ubuntu/.nvm/versions/node/v24.15.0/bin/claude',
    interactiveFlag: '--permission-mode=default',
    dangerFlag: '--dangerously-skip-permissions',
    dangerAliases: new Set(['dangerous', 'yolo']),
  },
  co: {
    label: 'Codex',
    stateDir: join(STATE_ROOT, 'co'),
    sessionPrefix: 'dou-co',
    logFile: 'co.log',
    command: process.env.CODEX_BIN ?? '/home/ubuntu/.nvm/versions/node/v22.22.1/bin/codex',
    dangerFlag: '--dangerously-bypass-approvals-and-sandbox',
    dangerAliases: new Set(['dangerous', 'yolo']),
  },
};

export function projectList() {
  return Object.entries(PROJECTS)
    .map(([name, cfg]) => `  ${name} (aliases: ${cfg.aliases.join(', ')}) -> ${cfg.dir}`)
    .join('\n');
}

export function resolveProject(projectKey) {
  const canonical = ALIAS_MAP.get(String(projectKey || '').toLowerCase());
  if (!canonical) return null;
  return { name: canonical, ...PROJECTS[canonical] };
}

function shQuote(value) {
  return `'${String(value).replace(/'/g, `'"'"'`)}'`;
}

function exec(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      {
        cwd: options.cwd,
        timeout: options.timeout ?? 30_000,
        maxBuffer: options.maxBuffer ?? 4 * 1024 * 1024,
        env: { ...process.env },
      },
      (error, stdout, stderr) => {
        if (error) reject(new Error(stderr || error.message));
        else resolve(stdout);
      },
    );
  });
}

async function tmux(args, timeout = 30_000) {
  return exec(TMUX_BIN, args, { timeout });
}

function sessionName(agent, project) {
  return `${agent.sessionPrefix}-${project}`;
}

async function exists(agent, project) {
  try {
    await tmux(['has-session', '-t', sessionName(agent, project)]);
    return true;
  } catch {
    return false;
  }
}

async function writeState(agent, project, data) {
  await mkdir(agent.stateDir, { recursive: true });
  await writeFile(
    join(agent.stateDir, `${project}.json`),
    JSON.stringify({ project, ...data, updatedAt: new Date().toISOString() }, null, 2),
    'utf8',
  );
}

export async function startAgent(agentKey, projectName, dir, dangerous = false) {
  const agent = AGENTS[agentKey];
  const session = sessionName(agent, projectName);
  if (await exists(agent, projectName)) return `${agent.label} live session already running: ${session}`;

  await mkdir(join(LOG_DIR, projectName), { recursive: true });
  const args = dangerous ? ` ${agent.dangerFlag}` : '';
  const interactiveFlag = agent.interactiveFlag ? ` ${agent.interactiveFlag}` : '';
  const launch = `cd ${shQuote(dir)} && ${shQuote(agent.command)}${args}${interactiveFlag}`;
  await tmux(['new-session', '-d', '-s', session, '-x', '140', '-y', '40', 'bash', '-lc', launch]);
  await writeState(agent, projectName, { dir, status: 'running', dangerous, session });
  return `Started ${agent.label} live session ${session}\nAttach: tmux attach -t ${session}`;
}

export async function stopAgent(agentKey, projectName) {
  const agent = AGENTS[agentKey];
  const session = sessionName(agent, projectName);
  if (!(await exists(agent, projectName))) return `${agent.label} live session is not running: ${session}`;
  await tmux(['kill-session', '-t', session]);
  await writeState(agent, projectName, { status: 'stopped', session });
  return `Stopped ${agent.label} live session ${session}`;
}

export async function tailAgent(agentKey, projectName, lines = 80) {
  const agent = AGENTS[agentKey];
  const session = sessionName(agent, projectName);
  if (!(await exists(agent, projectName))) return `${agent.label} live session is not running: ${session}`;
  const start = `-${Math.max(1, Math.min(Number(lines) || 80, 300))}`;
  return tmux(['capture-pane', '-t', session, '-p', '-S', start]);
}

export async function sendAgent(agentKey, projectName, message) {
  const agent = AGENTS[agentKey];
  const session = sessionName(agent, projectName);
  if (!(await exists(agent, projectName))) return `${agent.label} live session is not running. Start it first.`;
  await tmux(['send-keys', '-t', session, message, 'Enter']);
  return `Sent to ${agent.label} ${session}. Use tail to view output.`;
}

export async function statusAgent(agentKey, projectName) {
  const agent = AGENTS[agentKey];
  const session = sessionName(agent, projectName);
  return (await exists(agent, projectName)) ? `running: ${session}` : `stopped: ${session}`;
}

export async function runAgentCommand(agentKey, projectKey, action = 'status', rest = '') {
  const agent = AGENTS[agentKey];
  if (!agent) throw new Error(`Unknown agent: ${agentKey}`);

  const project = resolveProject(projectKey);
  if (!project) throw new Error(`Unknown project: "${projectKey}"\n\nAvailable projects:\n${projectList()}`);

  await access(project.dir);
  const normalized = String(action || 'status').toLowerCase();

  if (normalized === 'start') return startAgent(agentKey, project.name, project.dir, false);
  if (agent.dangerAliases.has(normalized)) return startAgent(agentKey, project.name, project.dir, true);
  if (normalized === 'stop' || normalized === 'kill') return stopAgent(agentKey, project.name);
  if (normalized === 'restart') {
    await stopAgent(agentKey, project.name);
    return startAgent(agentKey, project.name, project.dir, false);
  }
  if (normalized === 'status') return statusAgent(agentKey, project.name);
  if (normalized === 'tail') return tailAgent(agentKey, project.name, Number.parseInt(rest || '80', 10));
  if (normalized === 'send') {
    if (!rest) throw new Error(`Missing message. Usage: dou-${agentKey} <project> send <message>`);
    return sendAgent(agentKey, project.name, rest);
  }

  return sendAgent(agentKey, project.name, `${normalized}${rest ? ` ${rest}` : ''}`);
}

export function parseCliArgs(argv) {
  const [projectKey, actionOrFirstWord, ...restParts] = argv;
  if (!projectKey) return null;
  if (!actionOrFirstWord) return { projectKey, action: 'status', rest: '' };
  return { projectKey, action: actionOrFirstWord, rest: restParts.join(' ') };
}
