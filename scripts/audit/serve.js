/* Static file server for the exported site. Audit tooling only.
 *
 * Text responses are gzipped when the client asks for it. That is not a
 * nicety: without it, every byte of HTML, CSS and JS crosses the throttled
 * link uncompressed, and the Core Web Vitals probe then measures a site
 * roughly three times heavier than the one Netlify actually serves — which
 * turns a performance measurement into an argument about the test rig. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '../../out');
const PORT = Number(process.argv[2] || 4321);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

const send = (res, code, body, type) => {
  res.writeHead(code, { 'Content-Type': type || 'text/plain', 'Cache-Control': 'no-store' });
  res.end(body);
};

/* Only the text types. Images, fonts and the PDF are already compressed, and
   gzipping them again costs CPU to make them marginally bigger. */
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt']);

const sendFile = (req, res, file, body, type) => {
  const accepts = String(req.headers['accept-encoding'] || '').includes('gzip');
  if (!accepts || !COMPRESSIBLE.has(path.extname(file))) {
    return send(res, 200, body, type);
  }
  const gz = zlib.gzipSync(body, { level: zlib.constants.Z_BEST_COMPRESSION });
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Encoding': 'gzip',
    'Content-Length': gz.length,
    Vary: 'Accept-Encoding',
    'Cache-Control': 'no-store',
  });
  res.end(gz);
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let file = path.join(ROOT, url);
  if (!file.startsWith(ROOT)) return send(res, 403, 'no');
  try {
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`;
    if (!fs.existsSync(file)) {
      // Loud, because a missing chunk silently turns every measurement taken
      // against this page into a measurement of a blank document.
      console.warn(`404 ${url}`);
      return send(res, 404, 'not found');
    }
    /* Next's generated social card is `out/opengraph-image` — a PNG with no
       extension — so extension sniffing alone gets it wrong here exactly the
       way it does on Netlify. netlify.toml sets the same header in
       production; this keeps the probe honest about what is served. */
    const type = path.basename(file).startsWith('opengraph-image')
      ? 'image/png'
      : TYPES[path.extname(file)] || 'application/octet-stream';
    sendFile(req, res, file, fs.readFileSync(file), type);
  } catch (err) {
    console.warn(`500 ${url}: ${err}`);
    send(res, 500, String(err));
  }
});

/* The audit opens one browser and navigates it dozens of times, and every
   response is `no-store`, so this serves a few hundred requests in a burst.
   The defaults are not sized for that: `maxConnections` is unbounded but the
   5s keep-alive timeout closes sockets the browser is about to reuse, which
   shows up as a dropped chunk — one 404-shaped failure, one blank page, one
   width silently not audited. */
server.keepAliveTimeout = 120000;
server.headersTimeout = 125000;
server.requestTimeout = 0;
server.on('clientError', (err, socket) => {
  if (!socket.destroyed) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

server.listen(PORT, '127.0.0.1', () =>
  console.log(`serving ${ROOT} on http://127.0.0.1:${PORT}`)
);
