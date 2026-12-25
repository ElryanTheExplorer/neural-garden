# Review Package — Task 6: Content Panels

## Commits
0744f78 feat: floating content panels with three-column layout and wikilink navigation

## Stat
 site/css/garden.css |  30 +++++++-
 site/js/app.js      |  15 +++-
 site/js/canvas.js   |   8 +-
 site/js/markdown.js |  86 +++++++++++++++++++++
 site/js/panels.js   | 216 ++++++++++++++++++++++++++++++++++++++++++++++++++++
 5 files changed, 348 insertions(+), 7 deletions(-)

## Full Diff
diff --git a/site/css/garden.css b/site/css/garden.css
index 95f5b7d..a5a1301 100644
--- a/site/css/garden.css
+++ b/site/css/garden.css
@@ -13,22 +13,44 @@ html, body { margin: 0; height: 100%; overflow: hidden; background: var(--bg); c
 h1, h2, h3 { font-family: Georgia, "Times New Roman", serif; font-weight: normal; }
 #garden-container { position: fixed; inset: 0; }
 #garden { display: block; width: 100%; height: 100%; cursor: grab; }
 #garden.grabbing { cursor: grabbing; }
 #garden.over-node { cursor: pointer; }
 #tooltip { position: fixed; z-index: 20; pointer-events: none; max-width: 260px; padding: 8px 10px;
   background: var(--panel); border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
 #tooltip[hidden] { display: none; }
 #tooltip .tt-title { font-family: Georgia, serif; font-size: 15px; }
 #tooltip .tt-type { color: var(--muted); font-size: 12px; margin-top: 2px; }
-#panels { position: fixed; top: 0; right: 0; bottom: 0; width: min(420px, 100vw); z-index: 10;
-  background: var(--panel); border-left: 1px solid var(--border); overflow-y: auto; padding: 20px;
-  transform: translateX(100%); transition: transform .25s ease; }
-#panels.open { transform: none; }
+#panels { position: fixed; inset: 0; z-index: 10; pointer-events: none; }
+#panels .tether { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
+#panels .tether line { stroke: rgba(214, 219, 228, 0.5); stroke-width: 1; stroke-dasharray: 4 4; }
+.panel { position: absolute; display: flex; width: 700px; max-width: calc(100vw - 20px); pointer-events: auto;
+  background: var(--panel); border: 1px solid var(--border); border-radius: 8px; font-size: 13px;
+  box-shadow: 0 8px 30px rgba(0,0,0,.5); }
+.panel-close { position: absolute; top: 4px; right: 8px; background: none; border: 0; color: var(--muted);
+  font-size: 20px; line-height: 1; cursor: pointer; }
+.panel-close:hover { color: var(--fg); }
+.panel-left, .panel-right { flex: 0 0 150px; padding: 12px; overflow-y: auto; max-height: min(60vh, 520px); color: var(--muted); }
+.panel-left { border-right: 1px solid var(--border); }
+.panel-right { border-left: 1px solid var(--border); }
+.panel-center { flex: 1; min-width: 0; padding: 12px 16px; overflow-y: auto; max-height: min(60vh, 520px); line-height: 1.55; }
+.panel h4 { margin: 10px 0 4px; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
+.panel h4:first-child { margin-top: 0; }
+.panel-crumb { color: var(--muted); font-size: 12px; margin-bottom: 4px; padding-right: 20px; }
+.panel-title { font-family: Georgia, "Times New Roman", serif; font-size: 22px; font-weight: normal; margin: 0 0 10px; }
+.panel a { color: #8fb4e8; cursor: pointer; text-decoration: none; overflow-wrap: anywhere; }
+.panel a:hover { text-decoration: underline; }
+.panel ul { padding-left: 18px; margin: 6px 0; }
+.panel code { background: #151b26; padding: 1px 5px; border-radius: 3px; }
+.panel-center h1, .panel-center h2, .panel-center h3 { margin: 14px 0 6px; }
+.panel-center p { margin: 0 0 10px; }
+.panel .nb-list { list-style: none; padding: 0; margin: 6px 0; }
+.panel .nb-list li { margin: 2px 0; }
+.panel .nb-mini { display: block; margin: 0 auto 6px; }
 #trail { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; padding: 8px 14px; font-size: 13px;
   color: var(--muted); pointer-events: none; }
 #trail:empty { display: none; }
 #empty-state { position: fixed; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center;
   text-align: center; padding: 2rem; color: var(--muted); font-family: Georgia, serif; font-size: 20px;
   pointer-events: none; }
 #empty-state[hidden] { display: none; }
 #empty-state code { color: var(--fg); background: #151b26; padding: 2px 6px; border-radius: 4px; }
diff --git a/site/js/app.js b/site/js/app.js
index 79cbcc0..702cd8c 100644
--- a/site/js/app.js
+++ b/site/js/app.js
@@ -1,13 +1,14 @@
 import { Canvas } from './canvas.js';
 import { NeuronRenderer } from './neurons.js';
 import { Tooltip } from './tooltip.js';
+import { PanelManager } from './panels.js';
 
 async function main() {
   const container = document.getElementById('garden-container');
   const tooltip = new Tooltip(document.getElementById('tooltip'));
   // Registered before Canvas so mouse coords are current when the hover callback fires.
   let mouse = { x: 0, y: 0 };
   window.addEventListener('mousemove', (e) => {
     mouse = { x: e.clientX, y: e.clientY };
     tooltip.move(mouse.x, mouse.y);
   });
@@ -24,15 +25,25 @@ async function main() {
   } catch (err) {
     console.error('Failed to load garden data:', err);
     canvas.showError('Could not load graph data.');
     return;
   }
   canvas.loadGraph(graph);
   canvas.onNodeHover((node) => {
     if (node) tooltip.show(node, mouse.x, mouse.y, canvas.neighborsOf(node));
     else tooltip.hide();
   });
-  // Placeholder handler; Tasks 6-7 replace this.
-  canvas.onNodeClick((node) => console.log('click', node.id, node.title));
+  const panels = new PanelManager(document.getElementById('panels'), {
+    graph: { nodes: canvas.nodes, edges: canvas.edges },
+    colorFor: (n) => n._color,
+  });
+  canvas.onNodeClick((node) => {
+    tooltip.hide();
+    const [sx, sy] = canvas.toScreen(node);
+    panels.openPanel(node, sx, sy);
+  });
+  canvas.onEmptyClick(() => panels.closeAll());
+  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') panels.closeAll(); });
+  window.panels = panels; // debugging handle
   window.garden = canvas; // debugging handle
 }
 main();
diff --git a/site/js/canvas.js b/site/js/canvas.js
index 6f7bba5..6744747 100644
--- a/site/js/canvas.js
+++ b/site/js/canvas.js
@@ -31,33 +31,36 @@ export class Canvas {
     this.neighbors = new Map(); // id -> Set(ids)
     this.sim = null;
     this.tree = null;
     this.treeDirty = true;
 
     this.t = { x: 0, y: 0, k: 1 };      // screen = graph * k + (x, y)
     this.zoomTarget = null;             // { k, sx, sy, gx, gy } for smooth wheel zoom
     this.hovered = null;
     this.hoverCb = () => {};
     this.clickCb = () => {};
+    this.emptyClickCb = () => {};
     this.drag = null;
     this.dirty = true;
     this.w = 0; this.h = 0; this.dpr = 1;
 
     this._bind();
     this._resize();
     this.t.x = this.w / 2; this.t.y = this.h / 2; // graph origin at screen center
     requestAnimationFrame(() => this._frame());
   }
 
   // ---- public API -------------------------------------------------------
   onNodeHover(cb) { this.hoverCb = cb || (() => {}); }
   onNodeClick(cb) { this.clickCb = cb || (() => {}); }
+  /** Called when empty canvas is clicked (not a drag, not a node). */
+  onEmptyClick(cb) { this.emptyClickCb = cb || (() => {}); }
 
   /** Neighbour nodes of a node (for tooltips). */
   neighborsOf(node) {
     const ids = this.neighbors.get(node.id);
     return ids ? this.nodes.filter((n) => ids.has(n.id)) : [];
   }
 
   /** Centre the view on graph-space point (x, y). */
   panTo(x, y) {
     // Snap any in-flight zoom to its final scale so zoomTo() then panTo() lands on the target zoom.
@@ -131,20 +134,23 @@ export class Canvas {
     if (on) {
       this.emptyEl.textContent = '';
       EMPTY_TEXT.split('`').forEach((part, i) => {
         const el = i % 2 ? document.createElement('code') : document.createElement('span');
         el.textContent = part;
         this.emptyEl.appendChild(el);
       });
     }
   }
 
+  /** Screen (container) coordinates of a node. */
+  toScreen(node) { return [node.x * this.t.k + this.t.x, node.y * this.t.k + this.t.y]; }
+
   _toGraph(sx, sy) { return [(sx - this.t.x) / this.t.k, (sy - this.t.y) / this.t.k]; }
 
   _resize() {
     const r = this.container.getBoundingClientRect();
     this.dpr = window.devicePixelRatio || 1;
     this.w = r.width; this.h = r.height;
     this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
     this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
     this.dirty = true;
   }
@@ -177,21 +183,21 @@ export class Canvas {
       this._setHover(this._hit(p.x, p.y));
     });
     window.addEventListener('mouseup', (e) => {
       if (!this.drag) return;
       const d = this.drag;
       this.drag = null;
       c.classList.remove('grabbing');
       if (!d.moved && e.button === 0 && e.target === c) {
         const p = this._mouse(e);
         const n = this._hit(p.x, p.y);
-        if (n) this.clickCb(n);
+        if (n) this.clickCb(n); else this.emptyClickCb();
       }
     });
     c.addEventListener('mouseleave', () => { if (!this.drag) this._setHover(null); });
     c.addEventListener('wheel', (e) => {
       e.preventDefault();
       const p = this._mouse(e);
       const base = this.zoomTarget ? this.zoomTarget.k : this.t.k;
       // deltaMode 1 = lines; normalise to roughly pixels
       const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
       const k = clamp(base * Math.exp(-dy * 0.0015), MIN_ZOOM, MAX_ZOOM);
diff --git a/site/js/markdown.js b/site/js/markdown.js
new file mode 100644
index 0000000..b780440
--- /dev/null
+++ b/site/js/markdown.js
@@ -0,0 +1,86 @@
+// Minimal markdown renderer. Builds DOM nodes only (no innerHTML) so vault content can't inject markup.
+
+const INLINE = /!\[\[([^\]]*)\]\]|\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`/g;
+
+/** Slug used to match wikilink text to a note slug. */
+export function slugify(s) {
+  return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
+}
+
+/** Only http(s)/mailto links are made clickable. */
+function safeUrl(u) { return /^(https?:|mailto:)/i.test(u) ? u : null; }
+
+/** External links in markdown text: [{text, url}] */
+export function extractLinks(text) {
+  const out = [];
+  const re = /(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g;
+  let m;
+  while ((m = re.exec(text || ''))) { const u = safeUrl(m[2]); if (u) out.push({ text: m[1], url: u }); }
+  return out;
+}
+
+function appendInline(parent, text, onLinkClick) {
+  let last = 0, m;
+  INLINE.lastIndex = 0;
+  while ((m = INLINE.exec(text))) {
+    if (m.index > last) parent.append(document.createTextNode(text.slice(last, m.index)));
+    last = m.index + m[0].length;
+    if (m[1] !== undefined) { // ![[embed]] -> plain text
+      parent.append(document.createTextNode(m[1].split('|')[0]));
+    } else if (m[2] !== undefined) { // wikilink
+      const target = m[2].trim();
+      const a = document.createElement('a');
+      a.className = 'wikilink';
+      a.textContent = (m[3] || target).trim();
+      a.addEventListener('click', (e) => { e.preventDefault(); if (onLinkClick) onLinkClick(slugify(target.split('#')[0]), target); });
+      parent.append(a);
+    } else if (m[4] !== undefined) { // external link
+      const url = safeUrl(m[5]);
+      if (url) {
+        const a = document.createElement('a');
+        a.textContent = m[4]; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
+        parent.append(a);
+      } else parent.append(document.createTextNode(m[4]));
+    } else if (m[6] !== undefined) {
+      const el = document.createElement('strong'); el.textContent = m[6]; parent.append(el);
+    } else if (m[7] !== undefined) {
+      const el = document.createElement('em'); el.textContent = m[7]; parent.append(el);
+    } else if (m[8] !== undefined) {
+      const el = document.createElement('code'); el.textContent = m[8]; parent.append(el);
+    }
+  }
+  if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
+}
+
+/** renderMarkdown(text, onLinkClick(slug, rawTarget)) -> HTMLElement */
+export function renderMarkdown(text, onLinkClick) {
+  const root = document.createElement('div');
+  root.className = 'md';
+  const blocks = String(text || '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
+  for (const block of blocks) {
+    let para = [];
+    let list = null;
+    const flushPara = () => {
+      if (!para.length) return;
+      const p = document.createElement('p');
+      appendInline(p, para.join(' '), onLinkClick);
+      root.append(p); para = [];
+    };
+    for (const line of block.split('\n')) {
+      let m;
+      if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
+        flushPara(); list = null;
+        const h = document.createElement('h' + m[1].length);
+        appendInline(h, m[2], onLinkClick); root.append(h);
+      } else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) {
+        flushPara();
+        if (!list) { list = document.createElement('ul'); root.append(list); }
+        const li = document.createElement('li'); appendInline(li, m[1], onLinkClick); list.append(li);
+      } else if (line.trim()) {
+        list = null; para.push(line.trim());
+      }
+    }
+    flushPara();
+  }
+  return root;
+}
diff --git a/site/js/panels.js b/site/js/panels.js
new file mode 100644
index 0000000..68dcfd7
--- /dev/null
+++ b/site/js/panels.js
@@ -0,0 +1,216 @@
+// Floating three-column content panels. DOM building only (no innerHTML).
+import { renderMarkdown, extractLinks, slugify } from './markdown.js';
+
+const SVG_NS = 'http://www.w3.org/2000/svg';
+const PANEL_W = 700;
+const GAP = 30;
+const STACK_OFFSET = 40;
+
+function el(tag, cls, text) {
+  const e = document.createElement(tag);
+  if (cls) e.className = cls;
+  if (text !== undefined) e.textContent = text;
+  return e;
+}
+const idOf = (end) => (typeof end === 'object' ? end.id : end);
+
+export class PanelManager {
+  /**
+   * root: #panels element. opts: { graph: {nodes, edges}, colorFor(node) }
+   */
+  constructor(root, { graph, colorFor } = {}) {
+    this.root = root;
+    this.colorFor = colorFor || (() => '#9a9a9a');
+    this.panels = new Map(); // id -> Panel
+    this.seq = 0;
+    this.svg = document.createElementNS(SVG_NS, 'svg');
+    this.svg.setAttribute('class', 'tether');
+    root.appendChild(this.svg);
+    this.setGraph(graph || { nodes: [], edges: [] });
+  }
+
+  setGraph(graph) {
+    this.nodes = graph.nodes || [];
+    this.byId = new Map(this.nodes.map((n) => [n.id, n]));
+    this.bySlug = new Map();
+    for (const n of this.nodes) {
+      this.bySlug.set(slugify(n.slug || n.id), n);
+      if (n.title) this.bySlug.set(slugify(n.title), n);
+    }
+    this.out = new Map(); this.in = new Map();
+    for (const e of graph.edges || []) {
+      const s = idOf(e.source), t = idOf(e.target);
+      if (!this.out.has(s)) this.out.set(s, []);
+      if (!this.in.has(t)) this.in.set(t, []);
+      this.out.get(s).push(t); this.in.get(t).push(s);
+    }
+  }
+
+  getOpenPanels() { return [...this.panels.values()]; }
+
+  openPanel(node, anchorX, anchorY) {
+    for (const p of this.panels.values()) { // already open: bring to front
+      if (p.nodeId === node.id) { this._front(p); return p; }
+    }
+    const id = 'panel-' + (++this.seq);
+    const element = el('div', 'panel');
+    element.dataset.panelId = id;
+    const panel = { id, nodeId: node.id, element, anchorX, anchorY, side: 'right' };
+
+    const close = el('button', 'panel-close', '\u00d7');
+    close.setAttribute('aria-label', 'Close');
+    close.addEventListener('click', () => this.closePanel(id));
+    element.append(this._left(node, anchorX, anchorY), this._center(node, panel), this._right(node), close);
+
+    this.root.appendChild(element);
+    this._place(panel);
+    this._front(panel);
+    this.panels.set(id, panel);
+    this._drawTethers();
+    return panel;
+  }
+
+  closePanel(panelId) {
+    const p = this.panels.get(panelId);
+    if (!p) return;
+    p.element.remove();
+    this.panels.delete(panelId);
+    this._drawTethers();
+  }
+
+  closeAll() {
+    for (const p of this.panels.values()) p.element.remove();
+    this.panels.clear();
+    this._drawTethers();
+  }
+
+  // ---- internals ----
+  _front(p) { this.root.appendChild(p.element); }
+
+  _openByNode(target, from) {
+    this.openPanel(target, from.anchorX + 300, from.anchorY);
+  }
+
+  _neighbors(node) {
+    const ids = new Set([...(this.out.get(node.id) || []), ...(this.in.get(node.id) || [])]);
+    return [...ids].map((i) => this.byId.get(i)).filter(Boolean);
+  }
+
+  _linkTo(target, from, cls) {
+    const a = el('a', cls, target.title || target.id);
+    a.addEventListener('click', (e) => { e.preventDefault(); this._openByNode(target, from); });
+    return a;
+  }
+
+  _left(node, ax, ay) {
+    const col = el('div', 'panel-left');
+    col.append(el('h4', null, 'Neighbourhood'));
+    const nbs = this._neighbors(node);
+    const W = 120, H = 100, cx = W / 2, cy = H / 2;
+    const svg = document.createElementNS(SVG_NS, 'svg');
+    svg.setAttribute('class', 'nb-mini');
+    svg.setAttribute('width', W); svg.setAttribute('height', H);
+    const shown = nbs.slice(0, 12);
+    shown.forEach((n, i) => {
+      const ang = (i / shown.length) * Math.PI * 2 - Math.PI / 2;
+      const x = cx + Math.cos(ang) * 40, y = cy + Math.sin(ang) * 35;
+      const line = document.createElementNS(SVG_NS, 'line');
+      line.setAttribute('x1', cx); line.setAttribute('y1', cy); line.setAttribute('x2', x); line.setAttribute('y2', y);
+      line.setAttribute('stroke', 'rgba(214,219,228,0.35)');
+      svg.append(line);
+      const dot = document.createElementNS(SVG_NS, 'circle');
+      dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 4);
+      dot.setAttribute('fill', this.colorFor(n));
+      svg.append(dot);
+    });
+    const me = document.createElementNS(SVG_NS, 'circle');
+    me.setAttribute('cx', cx); me.setAttribute('cy', cy); me.setAttribute('r', 6);
+    me.setAttribute('fill', this.colorFor(node));
+    svg.append(me);
+    col.append(svg);
+    const ul = el('ul', 'nb-list');
+    // `from` is the live panel object, resolved lazily so anchors are current
+    for (const n of nbs) {
+      const li = el('li');
+      li.append(this._linkTo(n, { get anchorX() { return ax; }, get anchorY() { return ay; } }));
+      ul.append(li);
+    }
+    if (!nbs.length) ul.append(el('li', null, 'No connections'));
+    col.append(ul);
+    return col;
+  }
+
+  _center(node, panel) {
+    const col = el('div', 'panel-center');
+    const tags = node.tags || [];
+    if (tags.length) col.append(el('div', 'panel-crumb', tags.join(' \u203a ')));
+    col.append(el('h2', 'panel-title', node.title || node.id));
+    const body = renderMarkdown(node.content || node.excerpt || '', (slug) => {
+      const target = this.bySlug.get(slug);
+      if (target) this._openByNode(target, panel);
+    });
+    col.append(body);
+    return col;
+  }
+
+  _right(node) {
+    const col = el('div', 'panel-right');
+    col.append(el('h4', null, 'Sources'));
+    const links = extractLinks(node.content || '');
+    const ul = el('ul', 'nb-list');
+    for (const l of links) {
+      const li = el('li');
+      const a = el('a', null, l.text);
+      a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
+      li.append(a); ul.append(li);
+    }
+    if (!links.length) ul.append(el('li', null, 'None'));
+    col.append(ul);
+
+    col.append(el('h4', null, 'Cited In'));
+    const bl = el('ul', 'nb-list');
+    const back = (this.in.get(node.id) || []).map((i) => this.byId.get(i)).filter(Boolean);
+    for (const n of back) {
+      const li = el('li');
+      const a = el('a', null, n.title || n.id);
+      a.addEventListener('click', (e) => {
+        e.preventDefault();
+        const p = [...this.panels.values()].find((x) => x.nodeId === node.id);
+        this._openByNode(n, p || { anchorX: 0, anchorY: 0 });
+      });
+      li.append(a); bl.append(li);
+    }
+    if (!back.length) bl.append(el('li', null, 'None'));
+    col.append(bl);
+    return col;
+  }
+
+  _place(panel) {
+    const { element: e, anchorX: ax, anchorY: ay } = panel;
+    const vw = window.innerWidth, vh = window.innerHeight;
+    const w = Math.min(PANEL_W, vw - 20);
+    const idx = this.panels.size; // panels already open
+    let left = ax + GAP;
+    panel.side = 'right';
+    if (left + w > vw - 10) { left = ax - GAP - w; panel.side = 'left'; }
+    left = Math.max(10, Math.min(left, vw - w - 10));
+    let top = ay - 30 + idx * STACK_OFFSET;
+    const h = e.offsetHeight || 300;
+    top = Math.max(10, Math.min(top, vh - h - 10));
+    e.style.left = left + 'px';
+    e.style.top = top + 'px';
+  }
+
+  _drawTethers() {
+    this.svg.replaceChildren();
+    for (const p of this.panels.values()) {
+      const r = p.element.getBoundingClientRect();
+      const x2 = p.side === 'right' ? r.left : r.right;
+      const y2 = Math.max(r.top + 10, Math.min(p.anchorY, r.bottom - 10));
+      const line = document.createElementNS(SVG_NS, 'line');
+      line.setAttribute('x1', p.anchorX); line.setAttribute('y1', p.anchorY);
+      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
+      this.svg.append(line);
+    }
+  }
+}
