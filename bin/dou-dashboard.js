#!/usr/bin/env node
import http from 'node:http';
import { URL } from 'node:url';
import { runAgentCommand, resolveProject, projectList } from '../src/live-session.js';

const HOST = process.env.DOU_DASHBOARD_HOST || '0.0.0.0';
const PORT = Number(process.env.DOU_DASHBOARD_PORT || 3099);

function htmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function send(res, status, body, type = 'text/html; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function page(projectKey) {
  const project = resolveProject(projectKey);
  if (!project) {
    return `<!doctype html><title>dou</title><pre>Unknown project: ${htmlEscape(projectKey)}\n\nAvailable projects:\n${htmlEscape(projectList())}</pre>`;
  }
  const safeProject = htmlEscape(project.name);
  const safeKey = htmlEscape(projectKey);
  const safeDir = htmlEscape(project.dir);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>dou dashboard - ${safeProject}</title>
  <style>
    :root { color-scheme: dark; --bg:#0d1117; --panel:#111827; --line:#263244; --text:#e5e7eb; --muted:#9ca3af; --accent:#7dd3fc; --danger:#fb7185; --tab:#151c2c; }
    * { box-sizing: border-box; }
    html, body { height:100%; overflow:hidden; }
    body { margin:0; background:radial-gradient(circle at top left,#172033,#0d1117 42%); color:var(--text); font:14px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; display:flex; flex-direction:column; }
    header { flex:0 0 auto; padding:14px 18px 0; border-bottom:1px solid var(--line); background:rgba(8,13,24,.72); backdrop-filter: blur(12px); }
    .head-row { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; padding-bottom:12px; }
    h1 { margin:0; font-size:18px; letter-spacing:.02em; }
    .muted { color:var(--muted); }
    .tabs { display:flex; gap:6px; align-items:flex-end; overflow:hidden; padding-top:2px; }
    .tab { border:1px solid var(--line); border-bottom:0; background:var(--tab); color:var(--muted); padding:10px 18px; border-radius:12px 12px 0 0; cursor:pointer; min-width:150px; text-align:left; position:relative; top:1px; }
    .tab strong { display:block; color:inherit; font-size:13px; }
    .tab span { font-size:11px; color:var(--muted); }
    .tab.active { background:rgba(17,24,39,.96); color:var(--text); border-color:#3b4a63; box-shadow:0 -10px 32px rgba(0,0,0,.2); }
    .tab.active strong { color:var(--accent); }
    main { flex:1 1 auto; min-height:0; padding:14px; overflow:hidden; }
    .pane { height:100%; min-width:0; background:rgba(17,24,39,.88); border:1px solid var(--line); border-radius:14px; overflow:hidden; display:none; flex-direction:column; box-shadow:0 18px 60px rgba(0,0,0,.28); }
    .pane.active { display:flex; }
    .toolbar { flex:0 0 auto; display:flex; align-items:center; gap:8px; padding:10px; border-bottom:1px solid var(--line); flex-wrap:wrap; overflow:hidden; }
    .title { font-weight:700; margin-right:auto; color:var(--accent); }
    button { background:#1f2937; border:1px solid #374151; color:var(--text); border-radius:8px; padding:7px 10px; cursor:pointer; font:inherit; }
    button:hover { border-color:var(--accent); }
    button.danger { color:#fecdd3; border-color:#7f1d1d; }
    textarea { flex:0 0 92px; width:100%; resize:none; background:#0b1220; color:var(--text); border:0; border-top:1px solid var(--line); padding:10px; outline:none; font:inherit; overflow:auto; }
    pre { margin:0; padding:12px; white-space:pre-wrap; overflow:auto; flex:1 1 auto; min-height:0; background:#05080f; }
    @media (max-width: 760px) { .head-row { gap:6px; padding-bottom:8px; } h1 { font-size:16px; } .muted { font-size:12px; } main { padding:10px; } .tab { min-width:0; flex:1; padding:9px 12px; } .tab span { display:none; } .toolbar { gap:6px; padding:8px; } button { padding:6px 8px; } textarea { flex-basis:82px; } }
  </style>
</head>
<body>
  <header>
    <div class="head-row">
      <div>
        <h1>dou dashboard / ${safeProject}</h1>
        <div class="muted">alias: ${safeKey} · ${safeDir}</div>
      </div>
      <div class="muted">manual refresh · port 3099</div>
    </div>
    <nav class="tabs" aria-label="Agent tabs">
      ${tab('cl', 'Claude CLI', 'planner / implementer', true)}
      ${tab('co', 'Codex CLI', 'reviewer / critic', false)}
    </nav>
  </header>
  <main>
    ${pane('cl', 'Claude CLI', true)}
    ${pane('co', 'Codex CLI', false)}
  </main>
  <script>
    const project = ${JSON.stringify(projectKey)};
    let activeAgent = localStorage.getItem('dou-active-agent') || 'cl';
    async function api(agent, action, message='') {
      const res = await fetch('/api/' + encodeURIComponent(project) + '/' + agent + '/' + action, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({message})
      });
      return res.text();
    }
    function selectTab(agent) {
      activeAgent = agent;
      localStorage.setItem('dou-active-agent', agent);
      for (const item of document.querySelectorAll('[data-agent]')) {
        item.classList.toggle('active', item.dataset.agent === agent);
      }
      refresh(agent);
    }
    async function refresh(agent = activeAgent) {
      const out = await api(agent, 'tail', '180');
      const el = document.getElementById(agent + '-out');
      el.textContent = out;
      el.scrollTop = el.scrollHeight;
    }
    async function act(agent, action) {
      const out = await api(agent, action);
      document.getElementById(agent + '-out').textContent = out;
      setTimeout(() => refresh(agent), 600);
    }
    async function send(agent) {
      const box = document.getElementById(agent + '-msg');
      const msg = box.value.trim();
      if (!msg) return;
      const out = await api(agent, 'send', msg);
      document.getElementById(agent + '-out').textContent = out;
      box.value = '';
      setTimeout(() => refresh(agent), 800);
    }
    for (const agent of ['cl','co']) document.getElementById(agent + '-msg').addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') send(agent);
    });
    selectTab(activeAgent);
  </script>
</body>
</html>`;
}

function tab(agent, label, subtitle, active) {
  return `<button class="tab${active ? ' active' : ''}" data-agent="${agent}" onclick="selectTab('${agent}')">
    <strong>${label}</strong><span>${subtitle}</span>
  </button>`;
}

function pane(agent, label, active) {
  return `<section class="pane${active ? ' active' : ''}" data-agent="${agent}">
    <div class="toolbar">
      <span class="title">${label}</span>
      <button onclick="act('${agent}','start')">Start</button>
      <button onclick="act('${agent}','dangerous')">Danger/Yolo</button>
      <button onclick="act('${agent}','status')">Status</button>
      <button onclick="refresh('${agent}')">Refresh</button>
      <button class="danger" onclick="act('${agent}','stop')">Stop</button>
    </div>
    <pre id="${agent}-out">loading...</pre>
    <textarea id="${agent}-msg" placeholder="Send prompt to ${label}... Ctrl/⌘+Enter to send"></textarea>
    <div class="toolbar"><button onclick="send('${agent}')">Send</button></div>
  </section>`;
}

async function handleApi(req, res, parts) {
  const [, projectKey, agent, action] = parts;
  if (!['cl', 'co'].includes(agent)) return send(res, 400, 'Unknown agent', 'text/plain; charset=utf-8');
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', async () => {
    try {
      let message = '';
      if (body) message = JSON.parse(body).message || '';
      const output = await runAgentCommand(agent, projectKey, action || 'status', message);
      send(res, 200, output, 'text/plain; charset=utf-8');
    } catch (err) {
      send(res, 500, err?.message ?? String(err), 'text/plain; charset=utf-8');
    }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'api') return handleApi(req, res, parts);
  const projectKey = parts[0] || 'c';
  return send(res, 200, page(projectKey));
});

server.listen(PORT, HOST, () => {
  console.log(`dou dashboard listening on http://${HOST}:${PORT}`);
});
