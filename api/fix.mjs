// BanglaFix fixer API — Vercel serverless function.
// POST /api/fix { "text": "..." } runs the SAME shared fixer the web
// app uses in the browser, so the ASI:One agent (hosted on Agentverse)
// and the web app can never disagree.
import { fixText } from '../shared/fixer.mjs';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    res.status(200).json({ ok: true, service: 'banglafix', version: '0.1.0' });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const text = body && typeof body.text === 'string' ? body.text : '';
  if (text.length > 100000) {
    res.status(413).json({ error: 'Text too long' });
    return;
  }

  res.status(200).json(fixText(text));
}
