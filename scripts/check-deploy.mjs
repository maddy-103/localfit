/**
 * Verifies the production build in Microsoft Edge at root AND under a subpath,
 * including direct hash-route reloads and the boot-failure fallback.
 * Usage: npm run check:deploy
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PREFIX = (process.env.DEPLOY_PREFIX ?? '/localfit').replace(/\/+$/, '');
const PORT = Number(process.env.DEPLOY_PORT ?? '4199');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const rel = pathname.startsWith(PREFIX + '/')
    ? pathname.slice(PREFIX.length)
    : pathname === PREFIX
      ? '/'
      : pathname;

  const target = path.resolve(DIST, '.' + (rel === '/' ? '/index.html' : rel));
  const safe = target.startsWith(DIST + path.sep);
  const file = safe && fs.existsSync(target) && fs.statSync(target).isFile()
    ? target
    : !path.extname(rel)
      ? path.join(DIST, 'index.html')
      : null;

  if (!file) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

let browser;
try {
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  }
  console.log(`Browser: ${browser.browserType().name()} (${browser.version()})`);

  const failures = [];
  for (const base of [`http://127.0.0.1:${PORT}`, `http://127.0.0.1:${PORT}${PREFIX}`]) {
    for (const hash of ['#/', '#/login', '#/orders']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript(() => {
        localStorage.setItem(
          'lf:app',
          JSON.stringify({
            state: {
              session: { id: 'd-buyer', name: 'Ananya Iyer', phone: '+91 98860 22110', role: 'buyer' },
              settings: {
                lang: 'en',
                consent: { location: false, marketing: false, personalisation: false, termsAccepted: true },
                onboarded: true,
                notifications: { orders: true, offers: false },
              },
            },
            version: 0,
          }),
        );
      });
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
      page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
      });

      const url = `${base}/${hash}`;
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const heading = await page.locator('h1, [class*="stateTitle"]').first().count();
      const fallbackVisible = await page.locator('#boot-fallback').isVisible();
      if (!heading || fallbackVisible) errors.push('blank screen or fallback visible');
      if (errors.length) failures.push({ url, errors });
      else console.log(`ok ${url.replace(`http://127.0.0.1:${PORT}`, '')}`);
      await context.close();
    }
  }

  // Simulate a failed JS asset load: the page must show a visible error, never white.
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1900);
  const shown = await page.locator('#boot-fallback').isVisible();
  if (!shown) failures.push({ url: 'boot-failure', errors: ['fallback did not appear'] });
  else console.log('ok boot-failure fallback visible');
  await context.close();

  if (failures.length) {
    console.error(JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  } else {
    console.log('deploy check: root, subpath, deep links and boot fallback all pass');
  }
} finally {
  await browser?.close();
  server.close();
}
