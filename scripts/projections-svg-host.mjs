const svgNamespace = 'http://www.w3.org/2000/svg';
const svgElements = new Set(['svg', 'title', 'desc', 'metadata', 'style', 'defs', 'pattern', 'g', 'path', 'rect', 'circle', 'text', 'tspan']);
const svgAttributes = new Set([
  'aria-describedby', 'aria-hidden', 'aria-labelledby', 'cx', 'cy', 'd', 'data-change', 'data-entity-id',
  'data-projections-edge', 'dy', 'fill', 'font-family', 'font-size', 'font-weight', 'height', 'id', 'opacity',
  'patternUnits', 'r', 'role', 'stroke', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-width',
  'text-anchor', 'transform', 'viewBox', 'width', 'x', 'y', 'xmlns'
]);
const paint = /^(?:none|transparent|#[a-f\d]{3,8}|url\(#[\w-]+\))$/iu;
const fontFace = /^@font-face\{font-family:"(?:Caveat|Newsreader)";font-weight:(?:400|700);src:url\("data:font\/woff2;base64,[a-z\d+/=]+"\) format\("woff2"\);\}$/iu;
const maximumSvgSize = 2 * 1024 * 1024;

export function validatedSvg(markup) {
  if (typeof markup !== 'string' || markup.length > maximumSvgSize || /<!\s*(?:DOCTYPE|ENTITY)/iu.test(markup)) return;
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = parsed.documentElement;
  if (root.localName !== 'svg' || root.namespaceURI !== svgNamespace || [...parsed.childNodes].some(node => node !== root)) return;

  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (element.namespaceURI !== svgNamespace || !svgElements.has(element.localName)) return;
    if (element.localName === 'style' && !element.textContent.trim().split(/\r?\n/u).every(line => fontFace.test(line))) return;
    for (const { name, namespaceURI, value } of element.attributes) {
      if (name === 'xmlns' && element === root && value === svgNamespace) continue;
      if (namespaceURI || !svgAttributes.has(name)) return;
      if ((name === 'fill' || name === 'stroke') && !paint.test(value)) return;
    }
    if ([...element.childNodes].some(node => node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.TEXT_NODE)) return;
  }
  return new XMLSerializer().serializeToString(root);
}

export function installFieldnotesSvgDownload(root) {
  const control = document.createElement('div');
  control.className = 'fieldnotes-host-export';
  control.hidden = true;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Export SVG';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  control.append(button, status);
  let probe;
  let active;
  let pending;

  function currentFrame() {
    return root.querySelector('iframe.ph-frame[data-revealed="true"][sandbox="allow-scripts"]');
  }

  function settle(message, error = false) {
    if (pending) clearTimeout(pending.timer);
    pending = undefined;
    button.removeAttribute('aria-disabled');
    status.textContent = message;
    status.toggleAttribute('data-error', error);
  }

  function sync() {
    const toolbar = root.querySelector('[aria-label="Projection toolbar"]');
    const controls = toolbar?.querySelector('.ph-toolbar-end') ?? toolbar;
    if (controls && control.parentElement !== controls) controls.prepend(control);
    const frame = currentFrame();
    if (probe?.frame === frame && probe?.src === frame?.src) return;
    probe = undefined;
    active = undefined;
    control.hidden = true;
    settle('');
    if (!frame) return;
    const challenge = crypto.randomUUID();
    probe = { frame, src: frame.src, challenge };
    frame.contentWindow?.postMessage({ type: 'fieldnotes-svg-probe', challenge }, '*');
  }

  window.addEventListener('message', event => {
    const frame = currentFrame();
    if (!frame || event.origin !== 'null' || !event.source || event.source !== frame.contentWindow) return;
    const message = event.data;
    if (!message || probe?.frame !== frame || probe.src !== frame.src || message.challenge !== probe.challenge) return;
    if (message.type === 'fieldnotes-svg-ready') {
      active = probe;
      control.hidden = false;
      return;
    }
    if (message.type !== 'fieldnotes-svg-result' || !pending || active?.frame !== frame || message.request !== pending.request) return;
    const svg = validatedSvg(message.svg);
    settle(svg ? 'SVG download started' : 'The renderer did not provide a valid Fieldnotes SVG.', !svg);
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = typeof message.filename === 'string' && /^fieldnotes-[a-z0-9-]{1,48}\.svg$/u.test(message.filename)
      ? message.filename : 'fieldnotes-workflow.svg';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });

  button.addEventListener('click', event => {
    if (!event.isTrusted || !active || currentFrame() !== active.frame || pending) return;
    const request = crypto.randomUUID();
    button.setAttribute('aria-disabled', 'true');
    status.textContent = 'Preparing SVG…';
    status.removeAttribute('data-error');
    pending = { request, timer: setTimeout(() => settle('SVG export timed out. Try again.', true), 5000) };
    active.frame.contentWindow?.postMessage({ type: 'fieldnotes-svg-request', challenge: active.challenge, request }, '*');
  });

  new MutationObserver(sync).observe(root, { subtree: true, childList: true, attributes: true,
    attributeFilter: ['src', 'data-revealed'] });
  sync();
}
