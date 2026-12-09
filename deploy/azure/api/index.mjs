import { app } from '@azure/functions';
import { readFileSync } from 'node:fs';
import { html, markdown, preferredType } from './accept.mjs';

const read = file => readFileSync(new URL('./pages/' + file, import.meta.url), 'utf8');
const home = { [html]: read('index.html'), [markdown]: read('index.md') };
const missing = { [html]: read('404.html'), [markdown]: read('404.md') };
const describedBy = '</llms.txt>; rel="describedby"';
const alternate = '</index.md>; rel="alternate"; type="text/markdown"';

function respond(request, status, type, body, link) {
  return {
    status,
    body: request.method === 'HEAD' ? undefined : body,
    headers: {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept',
      Link: link
    }
  };
}

app.http('fieldnotes-home', {
  methods: ['GET', 'HEAD'],
  authLevel: 'anonymous',
  handler(request) {
    const type = preferredType(request.headers.get('Accept') ?? undefined);
    const links = alternate + ', ' + describedBy;
    if (!type) return respond(request, 406, 'text/plain', 'Available representations are text/html and text/markdown.', links);
    return respond(request, 200, type, home[type], links);
  }
});

app.http('fieldnotes-missing', {
  methods: ['GET', 'HEAD'],
  authLevel: 'anonymous',
  handler(request) {
    const type = preferredType(request.headers.get('Accept') ?? undefined) ?? html;
    return respond(request, 404, type, missing[type], describedBy);
  }
});
