export const markdown = 'text/markdown';
export const html = 'text/html';

export function preferredType(accept) {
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
