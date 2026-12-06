// A small static file server over dist/ for the tests (node:http only).
//  - a directory URL serves its index.html; "/ru" redirects to "/ru/" (what Apache does)
//  - a missing file answers with status 404 and the body of 404.html (what the .htaccess ErrorDocument does)
//  - the security headers of dist/.htaccess ("Header always set ...") are sent with every answer, so the browser
//    tests run under the same Content-Security-Policy as the real host
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { DIST } from './paths.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

/** Reads `Header always set Name "value"` lines from an .htaccess file. */
export function securityHeadersFrom(htaccessPath) {
  if (!existsSync(htaccessPath)) return {};
  const headers = {};
  for (const line of readFileSync(htaccessPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*Header\s+always\s+set\s+([\w-]+)\s+"(.*)"\s*$/i);
    if (m) headers[m[1]] = m[2];
  }
  return headers;
}

export async function startStaticServer({ root = DIST, sendSecurityHeaders = true } = {}) {
  const base = resolve(root);
  const extra = sendSecurityHeaders ? securityHeadersFrom(join(base, '.htaccess')) : {};
  const log = [];

  const send = (req, res, status, file, headersExtra = {}) => {
    const body = readFileSync(file);
    res.writeHead(status, {
      'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': body.length,
      ...extra,
      ...headersExtra,
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  };

  const server = createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      res.writeHead(400, extra); res.end('bad request'); return;
    }
    log.push({ method: req.method, path: pathname });
    const target = normalize(join(base, pathname));
    const notFound = () => send(req, res, 404, join(base, '404.html'));
    if (target !== base && !target.startsWith(base + sep)) { notFound(); return; }
    if (existsSync(target) && statSync(target).isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(301, { Location: `${pathname}/`, ...extra }); res.end(); return; }
      const index = join(target, 'index.html');
      if (existsSync(index)) { send(req, res, 200, index); return; }
      notFound(); return;
    }
    if (existsSync(target) && statSync(target).isFile() && !/(^|[\\/])\.htaccess$/.test(target)) { send(req, res, 200, target); return; }
    notFound();
  });

  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const { port } = server.address();
  return {
    port,
    url: `http://127.0.0.1:${port}`,
    origin: `http://127.0.0.1:${port}`,
    log,
    headers: extra,
    close: () => new Promise((done) => { server.closeAllConnections?.(); server.close(() => done()); }),
  };
}
