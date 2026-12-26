import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8085);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
};

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const rawUrl = req.url || '/';
  const [rawPath, rawQuery = ''] = rawUrl.split('?');
  const urlPath = decodeURIComponent(rawPath);
  const querySuffix = rawQuery ? `?${rawQuery}` : '';

  // Clean URL 301 redirects: strip .html extensions for professional URLs
  if (urlPath === '/index.html') {
    res.writeHead(301, { Location: `/${querySuffix}` });
    res.end();
    return;
  }
  if (urlPath === '/login.html' || urlPath === '/register.html') {
    const clean = urlPath.replace(/\.html$/i, '');
    res.writeHead(301, { Location: `${clean}${querySuffix}` });
    res.end();
    return;
  }
  if (urlPath.endsWith('/index.html')) {
    const clean = urlPath.slice(0, -'index.html'.length);
    res.writeHead(301, { Location: `${clean}${querySuffix}` });
    res.end();
    return;
  }

  // SPA clean routes served by root index.html
  const SPA_ROUTES = new Set(['/', '/home', '/games', '/news', '/about', '/profile', '/login', '/register']);
  const cleanRel = SPA_ROUTES.has(urlPath) ? 'index.html' : urlPath.replace(/^\/+/, '');
  let target = path.resolve(__dirname, cleanRel);

  // Proteksi path traversal & blokir folder sensitif
  if (!target.startsWith(__dirname) || cleanRel.startsWith('.git') || cleanRel.startsWith('archive')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    let stat = await fs.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
      stat = await fs.stat(target);
    }
    const ext = path.extname(target).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'Cache-Control':
        ext === '.html' || ext === '.json' || ext === '.css' || ext === '.js'
          ? 'no-cache'
          : 'public, max-age=3600',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const data = await fs.readFile(target);
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`DenzPlay Web Portal running:`);
  console.log(`  Local : http://127.0.0.1:${PORT}`);
  console.log(`  LAN   : http://10.72.166.182:${PORT}`);
});
