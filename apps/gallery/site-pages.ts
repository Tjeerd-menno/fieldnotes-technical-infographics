import type { Plugin } from 'vite';
import { themes } from '../../packages/infographics/theme.ts';

const repository = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics';
const markdownType = 'text/markdown';
const favicon = 'favicon.ico';

const trustPages = {
  about: {
    title: 'About Fieldnotes',
    description: 'Learn who maintains Fieldnotes and how the technical infographic gallery and toolkit work.',
    body: `
      <p>Fieldnotes is a technical infographic gallery and authoring toolkit maintained by <a href="https://github.com/Tjeerd-menno">Tjeerd-menno Douma</a>. It draws annotated figures in React and SVG to explain how technical systems work.</p>
      <p>The gallery has worked examples of event sourcing, cache-aside reads, asynchronous request delivery and more. Each study has a text transcript. Readers can move through the explanation one step at a time or download the complete figure as SVG, PNG, or standalone HTML.</p>
      <p>The <a href="${repository}#author-a-figure">authoring guide</a> explains how to build a figure from structured data or compose a custom SVG story. The <a href="${repository}">public repository</a> contains the source, examples, and verification workflow. Read the example's source notes before reusing a figure as a reference for your own system.</p>`
  },
  contact: {
    title: 'Contact Fieldnotes',
    description: 'Find the public issue tracker for Fieldnotes feedback, corrections, and bug reports.',
    body: `
      <p>Use the <a href="${repository}/issues">Fieldnotes GitHub issue tracker</a> to ask about the toolkit, report a gallery problem, request an improvement, or flag an unclear explanation. Search existing issues first so related reports and answers end up in one place.</p>
      <p>For a figure correction, include its title, the caption or label in question, and a source that supports the correction. For a rendering or export problem, include your browser or toolkit version, the steps to reproduce it, and the export format you selected. A small example with synthetic data helps when the original material is sensitive.</p>
      <p>Issues and attachments are public. Keep personal information, credentials, and private diagrams out of reports. The <a href="../privacy/">privacy page</a> explains how GitHub handles interactions with the repository and how the gallery stores your theme choice.</p>`
  },
  privacy: {
    title: 'Fieldnotes privacy',
    description: 'How the Fieldnotes gallery handles theme settings, downloads, hosting, and external links.',
    body: `
      <p>The Fieldnotes gallery uses browser local storage to remember the selected paper theme under the key <code>fieldnotes-theme</code>. You can remove this preference by clearing the site's local storage in your browser. The gallery itself does not include analytics scripts, an account form, or a figure upload service.</p>
      <p>Gallery exports are generated in your browser. When you select SVG, PNG, or HTML, the gallery prepares a local download from the figure already on the page.</p>
      <p>GitHub Pages hosts the gallery on <code>tjeerd-menno.github.io</code>. Azure Static Web Apps hosts the gallery on <code>fieldnotes.tjeerdmenno.net</code>. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub General Privacy Statement</a> and the <a href="https://www.microsoft.com/en-us/privacy/privacystatement">Microsoft Privacy Statement</a> for information about those services. Following links to other sites takes you to services governed by their own privacy policies. Reports posted to the <a href="../contact/">public issue tracker</a> can be read by other visitors.</p>`
  }
};

const paper = themes.paper;
const pageStyle = `
  body { margin: 0 auto; max-width: 46rem; padding: 2rem clamp(1.25rem, 5vw, 3rem);
    color: ${paper.ink}; background: ${paper.paper}; font: 1.16rem/1.6 ${paper.body}; }
  a { color: ${paper.blue}; text-underline-offset: .18em; }
  a:focus-visible { outline: 2px solid ${paper.blue}; outline-offset: 4px; }
  header, footer { padding-block: .8rem; font: .9rem/1.5 ${paper.ui}; }
  header { border-bottom: 1px solid ${paper.rule}; }
  footer { margin-top: 2rem; border-top: 1px solid ${paper.rule}; }
  nav { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; }
  h1 { line-height: 1.1; }
`;

function documentPage(
  { title, description, body }: { title: string; description: string; body: string },
  canonical: string,
  home: string
) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${description}">
    ${canonical ? `<link rel="canonical" href="${canonical}">` : '<meta name="robots" content="noindex">'}
    <link rel="icon" href="${home}${favicon}">
    <link rel="describedby" href="${home}llms.txt">
    <title>${title}</title>
    <style>${pageStyle}</style>
  </head>
  <body>
    <header><a href="${home}">Fieldnotes gallery</a></header>
    <main>
      <h1>${title}</h1>
      ${body}
    </main>
    <footer><nav aria-label="Project information">
      <a href="${home}about/">About</a>
      <a href="${home}contact/">Contact</a>
      <a href="${home}privacy/">Privacy</a>
    </nav></footer>
  </body>
</html>
`;
}

export function sitePages({ projectionsOnly = false } = {}): Plugin {
  const site = new URL(process.env.FIELDNOTES_SITE_URL ?? 'https://tjeerd-menno.github.io/fieldnotes-technical-infographics/');
  if (!['http:', 'https:'].includes(site.protocol) || site.username || site.password || site.search || site.hash
    || !/^(?:\/[\w.-]+)*\/$/.test(site.pathname)) {
    throw new Error('FIELDNOTES_SITE_URL must be an HTTP(S) site directory URL with a trailing slash.');
  }
  const homepage = site.href;
  const description = 'A gallery and toolkit for accessible technical infographics with React and SVG.';
  const preview = {
    'og:title': 'Fieldnotes · Technical infographics as code',
    'og:description': description,
    'og:type': 'website',
    'og:url': homepage,
    'og:image': new URL('fieldnotes-preview.png', site).href,
    'og:image:type': 'image/png',
    'og:image:width': '1920',
    'og:image:height': '1040',
    'og:image:alt': 'Event sourcing diagram showing an order command, accepted events, and the read model rebuilt from the event stream.'
  };
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${homepage}#fieldnotes`,
    name: 'Fieldnotes',
    description,
    url: homepage,
    applicationCategory: 'DeveloperApplication',
    keywords: ['technical infographics', 'React and SVG diagrams'],
    maintainer: {
      '@type': 'Person',
      name: 'Tjeerd-menno Douma',
      url: 'https://tjeerd-menno.github.io/',
      sameAs: 'https://github.com/Tjeerd-menno'
    },
    softwareHelp: {
      '@type': 'CreativeWork',
      url: `${homepage}#author`
    }
  };

  return {
    name: 'fieldnotes-site-pages',
    enforce: 'post',
    transformIndexHtml(_html, { path }) {
      const overviewStyle = {
        tag: 'style', injectTo: 'head' as const,
        children: `.gallery-overview { --body: ${paper.body}; --ink: ${paper.ink}; --blue: ${paper.blue}; }`
      };
      if (path === '/projections/index.html' || path === '/projections/') {
        return [
          { tag: 'link', attrs: { rel: 'icon', href: `../${favicon}` }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'canonical', href: `${homepage}projections/` }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'describedby', href: '../llms.txt' }, injectTo: 'head' },
          overviewStyle
        ];
      }
      return [
        { tag: 'link', attrs: { rel: 'icon', href: `./${favicon}` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'canonical', href: homepage }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'alternate', type: markdownType, href: './index.md' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'describedby', href: './llms.txt' }, injectTo: 'head' },
        ...Object.entries(preview).map(([property, content]) => ({
          tag: 'meta', attrs: { property, content }, injectTo: 'head' as const
        })),
        overviewStyle,
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(structuredData), injectTo: 'head' }
      ];
    },
    generateBundle: {
      order: 'post',
      handler() {
        if (projectionsOnly) return;
        for (const [path, page] of Object.entries(trustPages)) {
          this.emitFile({
            type: 'asset', fileName: `${path}/index.html`,
            source: documentPage(page, `${homepage}${path}/`, '../')
          });
        }

        const message = 'Nothing lives at this address. The page may have moved.';
        const recoveryLink = `${site.pathname}llms.txt`;
        this.emitFile({
          type: 'asset', fileName: '404.html',
          source: documentPage({
            title: '404 · Page not found',
            description: message,
            body: `<p>${message}</p><p><a href="${recoveryLink}">Read the Fieldnotes documentation index</a> to find the gallery and authoring guides.</p>`
          }, '', site.pathname)
        });
        this.emitFile({
          type: 'asset', fileName: '404.md',
          source: `# 404 · Page not found\n\n${message}\n\n[Read the Fieldnotes documentation index](${recoveryLink}) to find the gallery and authoring guides.\n`
        });

        const locations = ['', ...Object.keys(trustPages).map(path => `${path}/`), 'projections/'];
        const entries = locations.map(path => `  <url><loc>${homepage}${path}</loc></url>`).join('\n');
        this.emitFile({
          type: 'asset', fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
        });
        if (site.pathname === '/') {
          this.emitFile({
            type: 'asset', fileName: 'robots.txt',
            source: `User-agent: *\nAllow: /\n\nSitemap: ${homepage}sitemap.xml\n`
          });
        }
      }
    }
  };
}
