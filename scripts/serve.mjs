/**
 * Zero-dependency production server for dist/.
 * Binds to all interfaces by default so the app can be opened on a phone or
 * another PC (including Microsoft Edge) on the same Wi-Fi / LAN.
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1]
    ? process.argv[index + 1]
    : fallback;
}

const host = arg('--host', process.env.HOST ?? '0.0.0.0');
const port = Number(arg('--port', process.env.PORT ?? '4173'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` or `npm run go-live` first.');
  process.exit(1);
}

function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((iface) => iface && iface.family === 'IPv4' && !iface.internal)
    .map((iface) => iface.address);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  const filePath = path.resolve(DIST, '.' + (pathname === '/' ? '/index.html' : pathname));
  const insideDist = filePath === DIST || filePath.startsWith(DIST + path.sep);

  let target = insideDist && fs.existsSync(filePath) && fs.statSync(filePath).isFile()
    ? filePath
    : null;

  // SPA fallback for clean URLs / deep links, while missing assets stay 404.
  if (!target && !path.extname(pathname)) {
    target = path.join(DIST, 'index.html');
  }

  if (!target) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(port, host, () => {
  console.log('');
  console.log('DressNow live server running (production build)');
  console.log(`  Local:  http://localhost:${port}`);
  for (const ip of lanAddresses()) {
    console.log(`  LAN:    http://${ip}:${port}`);
  }
  console.log('');
  console.log('Open any of these URLs in Microsoft Edge or Chrome on the same network.');
  console.log('Press Ctrl+C to stop.');
  console.log('');
});
