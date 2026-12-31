// The real edge worker over dist/, on a port. `overrides` lets a check change a published file mid-run.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import worker from '../pwa-website/edge/worker.js';
const DIRS = { live: '/tmp/live/pwa-website/dist/', fixed: new URL('../pwa-website/dist/', import.meta.url).pathname };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
export const overrides = new Map();
export const log = [];
export const delays = new Map();
export const control = { down: false, build: null, site: 'live' };
const ASSETS = { async fetch(request) {
  const { pathname } = new URL(request.url);
  const path = pathname === '/' ? '/index.html' : pathname;
  try {
    const body = overrides.has(path) ? overrides.get(path) : await readFile(join(DIRS[control.site], path));
    const text = control.build && /\.(js|css|html)$/.test(path) ? String(body).replace(/build-[0-9a-z]+/g, control.build) : body;
    return new Response(text, { headers: { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' } });
  } catch { return new Response('nf', { status: 404 }); }
} };
export const start = (port) => new Promise((done) => {
  const server = createServer(async (req, res) => {
    const url = `https://test.fortressofmuslim.org${req.url}`;
    log.push(req.url);
    if (control.down) return req.socket.destroy();
    for (const [part, ms] of delays) if (req.url.includes(part)) await new Promise((r) => setTimeout(r, ms));
    try {
      const response = await worker.fetch(new Request(url, { method: req.method }), { ASSETS });
      const headers = Object.fromEntries(response.headers);
      res.writeHead(response.status, headers);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) { res.writeHead(500); res.end(String(error)); }
  }).listen(port, () => done(server));
});
