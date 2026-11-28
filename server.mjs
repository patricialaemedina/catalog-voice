import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

let webhook;
try {
  webhook = new URL(process.env.N8N_WEBHOOK_URL);
  if (!['https:', 'http:'].includes(webhook.protocol)) throw new Error();
} catch {
  console.error('Set N8N_WEBHOOK_URL to your n8n production webhook before starting.');
  process.exit(1);
}

const page = await readFile(new URL('./voice.html', import.meta.url));
const port = Number(process.env.PORT || 3000);
const maxBytes = 16 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const server = createServer(async (req, res) => {
  function fail(code, message) {
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(message);
  }
  try {
    const url = new URL(req.url, 'http://app.invalid');
    if (req.method === 'GET' && ['/', '/voice.html'].includes(url.pathname)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(page);
      return;
    }
    if (url.pathname !== '/api/voice') return fail(404, 'Page not found.');
    if (req.method !== 'POST') return fail(405, 'Use POST.');
    const sessionId = url.searchParams.get('sessionId');
    if (!uuid.test(sessionId || '')) return fail(400, 'A valid session ID is required.');
    const type = req.headers['content-type'] || '';
    if (!/^multipart\/form-data\s*;/i.test(type)) return fail(415, 'Send a recorded audio file.');
    if (Number(req.headers['content-length']) > maxBytes) return fail(413, 'Recording too large.');
    const chunks = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > maxBytes) return fail(413, 'Recording too large.');
      chunks.push(chunk);
    }
    if (!length) return fail(400, 'Recording is empty.');
    const destination = new URL(webhook);
    destination.searchParams.set('sessionId', sessionId);
    const reply = await fetch(destination, {
      method: 'POST', headers: { 'Content-Type': type }, body: Buffer.concat(chunks),
      redirect: 'error', signal: AbortSignal.timeout(90000)
    });
    const replyType = (reply.headers.get('content-type') || '').split(';')[0].trim();
    if (!reply.ok || !reply.body || !/^(audio\/[\w.+-]+|application\/octet-stream)$/i.test(replyType)) {
      await reply.body?.cancel();
      return fail(502, 'Catalog audio is unavailable.');
    }
    res.writeHead(200, { 'Content-Type': replyType, 'Cache-Control': 'no-store' });
    await pipeline(Readable.fromWeb(reply.body), res);
  } catch {
    if (!res.headersSent && !res.destroyed) fail(502, 'Could not reach the catalog.');
    else res.destroy();
  }
});

server.listen(port, () => console.log('Catalog Voice is listening on port ' + port));
