// Floating three-column content panels. DOM building only (no innerHTML).
import { renderMarkdown, extractLinks, slugify, makeButton } from './markdown.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PANEL_W = 700;
const GAP = 30;
const STACK_OFFSET = 40;
const TRAIL_RESERVE = 140; // bottom space kept clear for the trail bar (max ~100px rows + padding)

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const idOf = (end) => (typeof end === 'object' ? end.id : end);

export class PanelManager {
  /**
   * root: #panels element. opts: { graph: {nodes, edges}, colorFor(node) }
   */
  constructor(root, { graph, colorFor, onOpen, onClose, onCloseAll } = {}) {
    this.root = root;
    // Hooks: onOpen(node, {fromNodeId}) fires for newly opened panels (fromNodeId set when opened via a link).
    this.onOpen = onOpen; this.onClose = onClose; this.onCloseAll = onCloseAll;
    this._linkFrom = null;
    this.colorFor = colorFor || (() => '#9a9a9a');
    this.panels = new Map(); // id -> Panel
    this.seq = 0;
    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.setAttribute('class', 'tether');
    root.appendChild(this.svg);
    this.setGraph(graph || { nodes: [], edges: [] });
  }

  setGraph(graph) {
    this.nodes = graph.nodes || [];
    this.byId = new Map(this.nodes.map((n) => [n.id, n]));
    this.bySlug = new Map();
    for (const n of this.nodes) {
      for (const k of [n.slug || n.id, n.title]) {
        const s = k && slugify(k);
        if (s) this.bySlug.set(s, n); // skip empty slugs so they never match arbitrarily
      }
    }
    this.out = new Map(); this.in = new Map();
    for (const e of graph.edges || []) {
      const s = idOf(e.source), t = idOf(e.target);
      if (!this.out.has(s)) this.out.set(s, []);
      if (!this.in.has(t)) this.in.set(t, []);
      this.out.get(s).push(t); this.in.get(t).push(s);
    }
  }

  getOpenPanels() { return [...this.panels.values()]; }

  openPanel(node, anchorX, anchorY) {
    for (const p of this.panels.values()) { // already open: bring to front
      if (p.nodeId === node.id) { this._front(p); return p; }
    }
    const id = 'panel-' + (++this.seq);
    const element = el('div', 'panel');
    element.dataset.panelId = id;
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-label', node.title || node.id);
    const panel = { id, nodeId: node.id, element, anchorX, anchorY, side: 'right' };

    const close = el('button', 'panel-close', '\u00d7');
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => this.closePanel(id));
    element.append(this._left(node, anchorX, anchorY), this._center(node, panel), this._right(node), close);

    this.root.appendChild(element);
    this._place(panel);
    this._front(panel);
    this.panels.set(id, panel);
    this._drawTethers();
    const fromNodeId = this._linkFrom;
    this._linkFrom = null;
    if (this.onOpen) this.onOpen(node, { fromNodeId });
    return panel;
  }

  closePanel(panelId) {
    const p = this.panels.get(panelId);
    if (!p) return;
    p.element.remove();
    this.panels.delete(panelId);
    this._drawTethers();
    if (this.onClose) this.onClose(p.nodeId);
  }

  closeAll() {
    for (const p of this.panels.values()) p.element.remove();
    this.panels.clear();
    this._drawTethers();
    if (this.onCloseAll) this.onCloseAll();
  }

  // ---- internals ----
  _front(p) { this.root.appendChild(p.element); }

  _openByNode(target, from) {
    this._linkFrom = from.nodeId || null;
    try { const r = from.element && from.element.getBoundingClientRect();
      this.openPanel(target, r ? r.right : from.anchorX + 300, from.anchorY); } finally { this._linkFrom = null; }
  }

  _neighbors(node) {
    const ids = new Set([...(this.out.get(node.id) || []), ...(this.in.get(node.id) || [])]);
    return [...ids].map((i) => this.byId.get(i)).filter(Boolean);
  }

  _linkTo(target, from, cls) {
    const a = makeButton(el('a', cls, target.title || target.id));
    a.addEventListener('click', (e) => { e.preventDefault(); this._openByNode(target, from); });
    return a;
  }

  _left(node, ax, ay) {
    const col = el('div', 'panel-left');
    col.append(el('h4', null, 'Neighbourhood'));
    const nbs = this._neighbors(node);
    const W = 120, H = 100, cx = W / 2, cy = H / 2;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'nb-mini');
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    const shown = nbs.slice(0, 12);
    shown.forEach((n, i) => {
      const ang = (i / shown.length) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * 40, y = cy + Math.sin(ang) * 35;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', cx); line.setAttribute('y1', cy); line.setAttribute('x2', x); line.setAttribute('y2', y);
      line.setAttribute('stroke', 'rgba(214,219,228,0.35)');
      svg.append(line);
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 4);
      dot.setAttribute('fill', this.colorFor(n));
      svg.append(dot);
    });
    const me = document.createElementNS(SVG_NS, 'circle');
    me.setAttribute('cx', cx); me.setAttribute('cy', cy); me.setAttribute('r', 6);
    me.setAttribute('fill', this.colorFor(node));
    svg.append(me);
    col.append(svg);
    const ul = el('ul', 'nb-list');
    // `from` is the live panel object, resolved lazily so anchors are current
    for (const n of nbs) {
      const li = el('li');
      li.append(this._linkTo(n, { nodeId: node.id, get anchorX() { return ax; }, get anchorY() { return ay; } }));
      ul.append(li);
    }
    if (!nbs.length) ul.append(el('li', null, 'No connections'));
    col.append(ul);
    return col;
  }

  _center(node, panel) {
    const col = el('div', 'panel-center');
    const tags = node.tags || [];
    if (tags.length) col.append(el('div', 'panel-crumb', tags.join(' \u203a ')));
    col.append(el('h2', 'panel-title', node.title || node.id));
    const body = renderMarkdown(node.content || node.excerpt || '', (slug) => {
      const target = this.bySlug.get(slug);
      if (target) this._openByNode(target, panel);
    });
    col.append(body);
    return col;
  }

  _right(node) {
    const col = el('div', 'panel-right');
    col.append(el('h4', null, 'Sources'));
    const links = extractLinks(node.content || '');
    const ul = el('ul', 'nb-list');
    for (const l of links) {
      const li = el('li');
      const a = el('a', null, l.text);
      a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.append(a); ul.append(li);
    }
    if (!links.length) ul.append(el('li', null, 'None'));
    col.append(ul);

    col.append(el('h4', null, 'Cited In'));
    const bl = el('ul', 'nb-list');
    const back = (this.in.get(node.id) || []).map((i) => this.byId.get(i)).filter(Boolean);
    for (const n of back) {
      const li = el('li');
      const a = makeButton(el('a', null, n.title || n.id));
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const p = [...this.panels.values()].find((x) => x.nodeId === node.id);
        this._openByNode(n, p || { anchorX: 0, anchorY: 0 });
      });
      li.append(a); bl.append(li);
    }
    if (!back.length) bl.append(el('li', null, 'None'));
    col.append(bl);
    return col;
  }

  _place(panel) {
    const { element: e, anchorX: ax, anchorY: ay } = panel;
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = Math.min(PANEL_W, vw - 20);
    const idx = this.panels.size; // panels already open
    let left = ax + GAP;
    panel.side = 'right';
    if (left + w > vw - 10) { left = ax - GAP - w; panel.side = 'left'; }
    left = Math.max(10, Math.min(left, vw - w - 10));
    let top = ay - 30 + idx * STACK_OFFSET;
    const h = e.offsetHeight || 300;
    top = Math.max(10, Math.min(top, vh - h - TRAIL_RESERVE));
    e.style.left = left + 'px';
    e.style.top = top + 'px';
  }

  _drawTethers() {
    this.svg.replaceChildren();
    this.root.appendChild(this.svg); // keep tethers painted above panels
    for (const p of this.panels.values()) {
      const r = p.element.getBoundingClientRect();
      const x2 = p.side === 'right' ? r.left : r.right;
      const y2 = Math.max(r.top + 10, Math.min(p.anchorY, r.bottom - 10));
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', p.anchorX); line.setAttribute('y1', p.anchorY);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      this.svg.append(line);
    }
  }
}
