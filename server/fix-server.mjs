// BanglaFix fix server — POST /api/fix runs the SAME shared fixer the
// web app uses in the browser, so the ASI:One agent can never disagree
// with the web app. Run: node server/fix-server.mjs  (PORT env, default 8787)
import http from 'node:http';
import { fixText } from '../shared/fixer.mjs';

const PORT = Number(process.env.PORT || 8787);

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true, service: 'banglafix', version: '0.1.0' });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/fix') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      try {
        const { text } = JSON.parse(body || '{}');
        if (typeof text !== 'string') {
          sendJson(res, 400, { error: 'Expected JSON body { "text": "..." }' });
          return;
        }
        sendJson(res, 200, fixText(text));
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON body' });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found. Use POST /api/fix or GET /health.' });
});

server.listen(PORT, () => {
  console.log(`BanglaFix fix server listening on http://localhost:${PORT}`);
  console.log(`  POST /api/fix  { "text": "..." } -> { fixed, detected, steps, changes }`);
});
