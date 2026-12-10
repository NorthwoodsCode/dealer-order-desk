import http from 'node:http';
import path from 'node:path';
import { stat, readFile } from 'node:fs/promises';
import { pages } from './common.mjs';
const base = '/dealer-order-desk/';
const types = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.wasm':'application/wasm', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png' };
export async function serve(port = 4173) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === base.slice(0,-1)) { res.writeHead(302, { Location: base }); return res.end(); }
    if (!url.pathname.startsWith(base)) { res.writeHead(404); return res.end('Not found'); }
    try {
      const file = path.resolve(pages, decodeURIComponent(url.pathname.slice(base.length)) || 'index.html');
      if (!file.startsWith(pages + path.sep)) throw new Error('Invalid path');
      if (!(await stat(file)).isFile()) throw new Error('Not a file');
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(await readFile(file));
    } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return server;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const server = await serve(Number(process.env.PORT || 4173));
  console.log(`Static artifact: http://127.0.0.1:${server.address().port}${base}`);
}
