import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import serveStatic from 'serve-static';

const markdown = 'text/markdown';
const html = 'text/html';
const projectPath = '/fieldnotes-technical-infographics/';
const buildDir = resolve(import.meta.dirname, '../dist');

function preferredType(accept) {
  if (accept === undefined) return html;
  const ranges = [];
  for (const item of accept.toLowerCase().match(/(?:[^",]|"(?:[^"\\]|\\.)*")+/g) ?? []) {
    const parts = item.match(/(?:[^";]|"(?:[^"\\]|\\.)*")+/g) ?? [];
    const [type, ...parameters] = parts.map(part => part.trim());
    let quality = 1;
    let charset = false;
    let matches = true;
    for (const parameter of parameters) {
      const [name, value, extra] = parameter.split('=').map(part => part.trim());
      if (extra !== undefined) {
        matches = false;
        break;
      }
      if (name === 'q' && /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value)) {
        quality = Number(value);
      } else if (name === 'charset' && (value === 'utf-8' || value === '"utf-8"')) {
        charset = true;
      } else {
        matches = false;
      }
    }
    if (matches) ranges.push({ type, quality, charset });
  }

  function preference(type) {
    const match = ranges
      .filter(range => range.type === type || range.type === 'text/*' || range.type === '*/*')
      .map(range => ({
        quality: range.quality,
        specificity: (range.type === type ? 4 : range.type === 'text/*' ? 2 : 0) + Number(range.charset)
      }))
      .sort((a, b) => b.specificity - a.specificity || b.quality - a.quality)[0];
    return match ?? { quality: 0, specificity: 0 };
  }

  const md = preference(markdown);
  const browser = preference(html);
  if (md.quality !== browser.quality) return md.quality > browser.quality ? markdown : html;
  if (md.quality === 0 && browser.quality === 0) return undefined;
  // Prefer an explicit Markdown request on a full-weight tie. Wildcard-only requests default to HTML.
  if (md.specificity >= 4 && (md.quality === 1 || md.specificity >= browser.specificity)) return markdown;
  return html;
}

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
  createGalleryServer({ base }).listen(port, host, () => {
    console.log('Serving Fieldnotes at http://' + host + ':' + port + base);
  });
}
