#!/usr/bin/env node
// Session Planner — tiny local server. Node built-ins only, no dependencies.
// Serves the frontend from ./public and persists all data to ../data.json.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.SP_PORT) || 7345;
const ROOT = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, '..', 'data.json');
const BACKUP_FILE = DATA_FILE + '.bak';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const DEFAULT_DATA = {
  legend: [
    { id: 'theory', color: '#3d7fc1', label: 'Theory' },
    { id: 'exercise', color: '#56a662', label: 'Exercise' },
    { id: 'discussion', color: '#d64f3f', label: 'Discussion/Debriefing' },
    { id: 'break', color: '#edc843', label: 'Break' },
  ],
  sessions: [],
};

function loadData() {
  let raw;
  try {
    raw = fs.readFileSync(DATA_FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      saveData(DEFAULT_DATA);
      return DEFAULT_DATA;
    }
    throw err;
  }
  // A corrupt file must surface as an error, never be silently replaced.
  return JSON.parse(raw);
}

function saveData(data) {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  if (fs.existsSync(DATA_FILE)) fs.copyFileSync(DATA_FILE, BACKUP_FILE);
  fs.renameSync(tmp, DATA_FILE);
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function handleApi(req, res, url) {
  if (url.pathname === '/api/ping') {
    return send(res, 200, '{"ok":true}');
  }
  if (url.pathname === '/api/data') {
    if (req.method === 'GET') {
      try {
        return send(res, 200, JSON.stringify(loadData()));
      } catch (err) {
        return send(res, 500, JSON.stringify({ error: 'data.json is unreadable: ' + err.message }));
      }
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 20 * 1024 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (!Array.isArray(data.sessions) || !Array.isArray(data.legend)) {
            return send(res, 400, '{"error":"malformed payload"}');
          }
          saveData(data);
          send(res, 200, '{"ok":true}');
        } catch (err) {
          send(res, 400, JSON.stringify({ error: err.message }));
        }
      });
      return;
    }
  }
  send(res, 404, '{"error":"not found"}');
}

function handleStatic(req, res, url) {
  let file = decodeURIComponent(url.pathname);
  if (file === '/') file = '/index.html';
  const full = path.normalize(path.join(ROOT, file));
  if (!full.startsWith(ROOT)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(full, (err, buf) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, buf, MIME[path.extname(full)] || 'application/octet-stream');
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  handleStatic(req, res, url);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Session Planner running at http://localhost:${PORT}`);
  console.log(`Data file: ${DATA_FILE}`);
});
