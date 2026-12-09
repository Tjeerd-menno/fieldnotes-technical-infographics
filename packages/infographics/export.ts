import caveat from '@fontsource/caveat/files/caveat-latin-400-normal.woff2?inline';
import caveatBold from '@fontsource/caveat/files/caveat-latin-700-normal.woff2?inline';
import newsreader from '@fontsource/newsreader/files/newsreader-latin-400-normal.woff2?inline';
import caveatLicense from '@fontsource/caveat/LICENSE?raw';
import newsreaderLicense from '@fontsource/newsreader/LICENSE?raw';

export type ExportFormat = 'svg' | 'png' | 'html';

const svgNS = 'http://www.w3.org/2000/svg';
const fontFaces = [
  ['Caveat', 400, caveat],
  ['Caveat', 700, caveatBold],
  ['Newsreader', 400, newsreader]
] as const;

/** Shared by browser downloads and the CLI's server-rendered SVG. */
export const embeddedFontCss = fontFaces.map(([family, weight, url]) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url("${url}") format("woff2");}`
).join('\n');
export const embeddedFontLicenses = `${caveatLicense}\n${newsreaderLicense}`;

/** Serialize a trusted, complete Fieldnotes SVG with editable text and bundled Latin fonts. */
export function serializeSvg(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.removeAttribute('style');
  copy.removeAttribute('data-notebook');
  const style = svg.ownerDocument.createElementNS(svgNS, 'style');
  style.textContent = embeddedFontCss;
  const metadata = svg.ownerDocument.createElementNS(svgNS, 'metadata');
  metadata.textContent = embeddedFontLicenses;
  copy.prepend(style, metadata);
  return new XMLSerializer().serializeToString(copy);
}

function htmlDocument(markup: string, title: string) {
  const encoded = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${encoded}</title>
<style>body{margin:0;display:grid;min-height:100vh;place-items:center;background:#e8e7e0}body>svg{display:block;width:min(100%,1200px);height:auto}</style>
</head><body>${markup}</body></html>`;
}

async function pngFromSvg(svg: SVGSVGElement, markup: string) {
  const { width, height } = svg.viewBox.baseVal;
  if (width <= 0 || height <= 0) throw new RangeError('PNG requires a non-empty SVG viewBox');

  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = svg.ownerDocument.createElement('canvas');
    canvas.width = Math.ceil(width * 2);
    canvas.height = Math.ceil(height * 2);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png'
    ));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Build an export without starting a download. Supply a figure rendered in staticMode. */
export async function createGraphicBlob(svg: SVGSVGElement, title: string, format: ExportFormat) {
  const markup = serializeSvg(svg);
  switch (format) {
    case 'svg': return new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    case 'html': return new Blob([htmlDocument(markup, title)], { type: 'text/html;charset=utf-8' });
    case 'png': return pngFromSvg(svg, markup);
  }
}

export async function exportGraphic(svg: SVGSVGElement, id: string, title: string, format: ExportFormat) {
  const url = URL.createObjectURL(await createGraphicBlob(svg, title, format));
  const link = svg.ownerDocument.createElement('a');
  link.href = url;
  link.download = `${id}.${format}`;
  svg.ownerDocument.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
