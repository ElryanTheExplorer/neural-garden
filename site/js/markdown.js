// Minimal markdown renderer. Builds DOM nodes only (no innerHTML) so vault content can't inject markup.

const INLINE = /!\[\[([^\]]*)\]\]|\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`/g;

/** Slug used to match wikilink text to a note slug. */
export function slugify(s) {
  return String(s).trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
}

/** Only http(s)/mailto links are made clickable. */
function safeUrl(u) { return /^(https?:|mailto:)/i.test(u) ? u : null; }

/** External links in markdown text: [{text, url}] */
export function extractLinks(text) {
  const out = [];
  const re = /(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(text || ''))) { const u = safeUrl(m[2]); if (u) out.push({ text: m[1], url: u }); }
  return out;
}

/** Make a click-only <a> keyboard reachable and activatable. */
export function makeButton(a) {
  a.tabIndex = 0;
  a.setAttribute('role', 'button');
  a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); a.click(); } });
  return a;
}

function appendInline(parent, text, onLinkClick) {
  let last = 0, m;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(text))) {
    if (m.index > last) parent.append(document.createTextNode(text.slice(last, m.index)));
    last = m.index + m[0].length;
    if (m[1] !== undefined) { // ![[embed]] -> plain text
      parent.append(document.createTextNode(m[1].split('|')[0]));
    } else if (m[2] !== undefined) { // wikilink
      const target = m[2].trim();
      const a = document.createElement('a');
      a.className = 'wikilink';
      makeButton(a);
      a.textContent = (m[3] || target).trim();
      a.addEventListener('click', (e) => { e.preventDefault(); if (onLinkClick) onLinkClick(slugify(target.split('#')[0]), target); });
      parent.append(a);
    } else if (m[4] !== undefined) { // external link
      const url = safeUrl(m[5]);
      if (url) {
        const a = document.createElement('a');
        a.textContent = m[4]; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        parent.append(a);
      } else parent.append(document.createTextNode(m[4]));
    } else if (m[6] !== undefined) {
      const el = document.createElement('strong'); el.textContent = m[6]; parent.append(el);
    } else if (m[7] !== undefined) {
      const el = document.createElement('em'); el.textContent = m[7]; parent.append(el);
    } else if (m[8] !== undefined) {
      const el = document.createElement('code'); el.textContent = m[8]; parent.append(el);
    }
  }
  if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
}

/** renderMarkdown(text, onLinkClick(slug, rawTarget)) -> HTMLElement */
export function renderMarkdown(text, onLinkClick) {
  const root = document.createElement('div');
  root.className = 'md';
  const blocks = String(text || '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
  for (const block of blocks) {
    let para = [];
    let list = null;
    const flushPara = () => {
      if (!para.length) return;
      const p = document.createElement('p');
      appendInline(p, para.join(' '), onLinkClick);
      root.append(p); para = [];
    };
    for (const line of block.split('\n')) {
      let m;
      if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
        flushPara(); list = null;
        const h = document.createElement('h' + m[1].length);
        appendInline(h, m[2], onLinkClick); root.append(h);
      } else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) {
        flushPara();
        if (!list) { list = document.createElement('ul'); root.append(list); }
        const li = document.createElement('li'); appendInline(li, m[1], onLinkClick); list.append(li);
      } else if (line.trim()) {
        list = null; para.push(line.trim());
      }
    }
    flushPara();
  }
  return root;
}
