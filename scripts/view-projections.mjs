import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';

const [viewer, ...extra] = process.argv.slice(2);
if (!viewer || extra.length) throw new Error('Usage: npm run view:projections -- <Projections viewer URL>');
const upstream = new URL(viewer);
if (upstream.protocol !== 'http:' || upstream.hostname !== '127.0.0.1' || !upstream.port
  || upstream.username || upstream.password || !/^\/[a-f\d]{64}\/$/iu.test(upstream.pathname)) {
  throw new Error('Use the tokenized 127.0.0.1 URL printed by Projections 0.4.0.');
}

const prefix = upstream.pathname;
const hostModule = await readFile(new URL('./projections-svg-host.mjs', import.meta.url), 'utf8');
const styling = `
.fieldnotes-host-export:not([hidden]) { display: flex; align-items: center; gap: .5rem; flex: none; }
.fieldnotes-host-export button {
  border: 1px solid currentColor; border-radius: .375rem; background: transparent; color: inherit;
  padding: .25rem .5rem; font: inherit; white-space: nowrap; cursor: pointer;
}
.fieldnotes-host-export button[aria-disabled=true] { opacity: .65; cursor: wait; }
.fieldnotes-host-export button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.fieldnotes-host-export [role=status] {
  position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);
}
.fieldnotes-host-export [data-error] {
  position: fixed; inset: auto 1rem 1rem; z-index: 20; width: fit-content; height: auto; clip-path: none;
  color: CanvasText; background: Canvas; border: 1px solid currentColor; border-radius: .375rem; padding: .5rem .75rem;
}
`;
const appended = new Map([
  [`${prefix}viewer.js`, `\nimport {installFieldnotesSvgDownload} from './fieldnotes-svg-host.js';\ninstallFieldnotesSvgDownload(document.getElementById('root'));\n`],
  [`${prefix}mount.css`, styling]
]);

const server = createServer((incoming, outgoing) => {
  const host = `127.0.0.1:${server.address().port}`;
  const origin = `http://${host}`;
  const fail = (status, message) => { outgoing.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }); outgoing.end(message); };
  const path = incoming.url.split('?')[0];
  const navigation = path === prefix && incoming.method === 'GET' && incoming.headers['sec-fetch-mode'] === 'navigate';
  if (incoming.headers.host !== host || (incoming.headers['sec-fetch-site'] === 'cross-site' && !navigation)
    || (incoming.headers.origin && incoming.headers.origin !== origin)) return fail(403, 'Forbidden');
  if (!path.startsWith(prefix) || path.startsWith(`${prefix}control/`) || /\\|%2[ef]|%5c/iu.test(path)) return fail(404, 'Not found');
  if (!['GET', 'HEAD', 'POST'].includes(incoming.method)) return fail(405, 'Method not allowed');
  if (incoming.method === 'GET' && path === `${prefix}fieldnotes-svg-host.js`) {
    outgoing.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' });
    return outgoing.end(hostModule);
  }

  const headers = { host: upstream.host, 'accept-encoding': 'identity' };
  for (const key of ['accept', 'content-type', 'content-length', 'last-event-id']) {
    if (incoming.headers[key]) headers[key] = incoming.headers[key];
  }
  if (incoming.headers.origin) headers.origin = upstream.origin;
  const backend = request({ hostname: upstream.hostname, port: upstream.port, method: incoming.method,
    path: incoming.url, headers }, response => {
    const addition = incoming.method === 'GET' && response.statusCode === 200 && appended.get(path);
    if (!addition) {
      outgoing.writeHead(response.statusCode, response.headers);
      response.pipe(outgoing);
      return;
    }
    const { 'content-length': _length, 'transfer-encoding': _encoding, etag: _etag, ...forward } = response.headers;
    outgoing.writeHead(response.statusCode, forward);
    response.on('data', chunk => outgoing.write(chunk));
    response.on('end', () => outgoing.end(addition));
    response.on('error', () => outgoing.destroy());
  });
  backend.on('error', () => {
    if (outgoing.headersSent) outgoing.destroy();
    else fail(502, 'The Projections viewer is unavailable.');
  });
  outgoing.on('close', () => backend.destroy());
  incoming.pipe(backend);
});

server.listen(0, '127.0.0.1', () => {
  console.log(new URL(`${prefix}${upstream.search}`, `http://127.0.0.1:${server.address().port}`).href);
});
