import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import serveStatic from 'serve-static';
import { html, markdown, preferredType } from './accept.mjs';

const projectPath = '/fieldnotes-technical-infographics/';
const buildDir = resolve(import.meta.dirname, '../dist');

export function createGalleryServer({ directory = buildDir, base = projectPath } = {}) {
  const read = name => readFileSync(resolve(directory, name));
  const home = { [html]: read('index.html'), [markdown]: read('index.md') };
  const missing = { [html]: read('404.html'), [markdown]: read('404.md') };
  const directMarkdown = new Map([['index.md', home[markdown]], ['404.md', missing[markdown]]]);
  const staticFiles = serveStatic(directory);

  return createServer((request, response) => {
    function send(status, type, body) {
      response.writeHead(status, {
        'Content-Type': type + '; charset=utf-8',
        'Content-Length': Buffer.byteLength(body)
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      return send(405, 'text/plain', 'Use GET or HEAD to read Fieldnotes.');
    }

    if (!request.url.startsWith('/')) return send(400, 'text/plain', 'Invalid request path.');
    const url = new URL('http://localhost' + request.url);
    if (url.pathname === base.slice(0, -1)) {
      response.writeHead(308, { Location: base + url.search }).end();
      return;
    }
    if (!url.pathname.startsWith(base)) return send(404, 'text/plain', 'Page not found.');

    const path = url.pathname.slice(base.length);
    const describedBy = '<' + base + 'llms.txt>; rel="describedby"';
    if (!path || path === 'index.html') {
      response.setHeader('Vary', 'Accept');
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Link', '<' + base + 'index.md>; rel="alternate"; type="text/markdown", ' + describedBy);
      const type = preferredType(request.headers.accept);
      if (!type) return send(406, 'text/plain', 'Available representations are text/html and text/markdown.');
      return send(200, type, home[type]);
    }

    if (directMarkdown.has(path)) {
      response.setHeader('Link', describedBy);
      return send(200, markdown, directMarkdown.get(path));
    }

    request.originalUrl = url.pathname + url.search;
    request.url = '/' + path + url.search;
    staticFiles(request, response, error => {
      if (error) {
        if (response.headersSent) return response.destroy();
        return send(error.statusCode ?? 500, 'text/plain', 'Unable to send the requested file.');
      }
      response.setHeader('Vary', 'Accept');
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Link', describedBy);
      const type = preferredType(request.headers.accept) ?? html;
      send(404, type, missing[type]);
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const base = process.env.FIELDNOTES_SITE_URL ? new URL(process.env.FIELDNOTES_SITE_URL).pathname : projectPath;
  const port = Number(process.env.PORT ?? 4174);
  const host = process.env.HOST ?? '127.0.0.1';
  createGalleryServer({ base, directory: process.env.FIELDNOTES_READINESS_DIR }).listen(port, host, () => {
    console.log('Serving Fieldnotes at http://' + host + ':' + port + base);
  });
}
