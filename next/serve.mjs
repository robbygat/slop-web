// Local preview server for the next slop.game site. Static files, byte ranges
// (Safari needs them for <video>), and clean URLs (/worlds -> /index.html).
import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT || 5180);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon',
};

function resolve(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const tries = [clean, join(clean, 'index.html')];
  for (const rel of tries) {
    const file = join(ROOT, rel);
    if (!file.startsWith(ROOT)) return null;
    try { if (statSync(file).isFile()) return file; } catch {}
  }
  return extname(clean) ? null : join(ROOT, 'index.html');
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = resolve(url.pathname);
  let size;
  try { size = file && statSync(file).size; } catch { size = null; }
  if (!file || size == null) { res.writeHead(404).end('Not found'); return; }
  const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
  const headers = {'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'no-cache'};
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, {'content-range': `bytes */${size}`}).end(); return; }
    res.writeHead(206, {...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1});
    createReadStream(file, {start, end}).pipe(res);
    return;
  }
  res.writeHead(200, {...headers, 'content-length': size});
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`slop.game next → http://127.0.0.1:${PORT}`));
