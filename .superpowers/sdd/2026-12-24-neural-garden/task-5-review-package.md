# Review Package — Task 5: Sprite Rendering + Tooltip

## Commits
146343d feat: neuron sprite rendering and dual-layer hover tooltips

## Stat
 site/js/app.js     |  24 ++++++++---
 site/js/canvas.js  |  35 +++++++++++++---
 site/js/neurons.js | 116 +++++++++++++++++++++++++++++++++++++++++++++++++++++
 site/js/tooltip.js | 111 ++++++++++++++++++++++++++++++++++++++++++++++++++
 4 files changed, 275 insertions(+), 11 deletions(-)

## Full Diff
diff --git a/site/js/app.js b/site/js/app.js
index 7837b5b..eeaba96 100644
--- a/site/js/app.js
+++ b/site/js/app.js
@@ -1,22 +1,36 @@
 import { Canvas } from './canvas.js';
+import { NeuronRenderer } from './neurons.js';
+import { Tooltip } from './tooltip.js';
 
 async function main() {
   const container = document.getElementById('garden-container');
-  const canvas = new Canvas(container);
+  const tooltip = new Tooltip(document.getElementById('tooltip'));
+  // Registered before Canvas so mouse coords are current when the hover callback fires.
+  let mouse = { x: 0, y: 0 };
+  window.addEventListener('mousemove', (e) => {
+    mouse = { x: e.clientX, y: e.clientY };
+    tooltip.move(mouse.x, mouse.y);
+  });
+
+  const renderer = new NeuronRenderer();
+  const canvas = new Canvas(container, renderer);
   let graph;
   try {
-    const res = await fetch('data/graph.json');
+    const [res] = await Promise.all([fetch('data/graph.json'), renderer.loadSprites(), tooltip.load()]);
     if (!res.ok) throw new Error(`HTTP ${res.status}`);
     graph = await res.json();
   } catch (err) {
-    console.error('Failed to load data/graph.json:', err);
+    console.error('Failed to load garden data:', err);
     canvas.showError('Could not load graph data.');
     return;
   }
   canvas.loadGraph(graph);
-  // Placeholder handlers; Tasks 5-7 replace these.
-  canvas.onNodeHover((node) => { if (node) console.debug('hover', node.title); });
+  canvas.onNodeHover((node) => {
+    if (node) tooltip.show(node, mouse.x, mouse.y, canvas.neighborsOf(node));
+    else tooltip.hide();
+  });
+  // Placeholder handler; Tasks 6-7 replace this.
   canvas.onNodeClick((node) => console.log('click', node.id, node.title));
   window.garden = canvas; // debugging handle
 }
 main();
diff --git a/site/js/canvas.js b/site/js/canvas.js
index 68ac180..6f7bba5 100644
--- a/site/js/canvas.js
+++ b/site/js/canvas.js
@@ -6,25 +6,27 @@ const MAX_ZOOM = 4.0;
 const DRAG_THRESHOLD = 4; // px before a press counts as a pan rather than a click
 const EMPTY_TEXT = 'No notes tagged for this garden yet. Add `Sites: [elryan]` to your vault notes.';
 
 // Fallback palette; mirrors data/neuron-types.json (Task 5+ may load that file instead).
 const TYPE_COLORS = {
   pyramidal: '#c97b4a', purkinje: '#8b7ec9', stellate: '#7eb8a0', basket: '#bf5a7a',
   sensory: '#5a8fbf', motor: '#c9a84a', granule: '#9a9a9a',
 };
 const DEFAULT_COLOR = '#9a9a9a';
 const EDGE_COLORS = {
-  excitatory: [150, 170, 200], inhibitory: [191, 90, 122], modulatory: [201, 168, 74],
+  excitatory: [214, 219, 228], inhibitory: [214, 69, 69], modulatory: [201, 168, 74],
 };
+const EDGE_ALPHA = { excitatory: 0.22, inhibitory: 0.5, modulatory: 0.45 }; // idle alpha per edge type
 
 export class Canvas {
-  constructor(container) {
+  constructor(container, renderer = null) {
+    this.renderer = renderer; // NeuronRenderer (sprites); circles are the fallback
     this.container = container;
     this.canvas = container.querySelector('canvas') || document.createElement('canvas');
     if (!this.canvas.parentNode) container.appendChild(this.canvas);
     this.ctx = this.canvas.getContext('2d');
     this.emptyEl = document.getElementById('empty-state');
 
     this.nodes = [];
     this.edges = [];
     this.neighbors = new Map(); // id -> Set(ids)
     this.sim = null;
@@ -43,20 +45,26 @@ export class Canvas {
     this._bind();
     this._resize();
     this.t.x = this.w / 2; this.t.y = this.h / 2; // graph origin at screen center
     requestAnimationFrame(() => this._frame());
   }
 
   // ---- public API -------------------------------------------------------
   onNodeHover(cb) { this.hoverCb = cb || (() => {}); }
   onNodeClick(cb) { this.clickCb = cb || (() => {}); }
 
+  /** Neighbour nodes of a node (for tooltips). */
+  neighborsOf(node) {
+    const ids = this.neighbors.get(node.id);
+    return ids ? this.nodes.filter((n) => ids.has(n.id)) : [];
+  }
+
   /** Centre the view on graph-space point (x, y). */
   panTo(x, y) {
     // Snap any in-flight zoom to its final scale so zoomTo() then panTo() lands on the target zoom.
     if (this.zoomTarget) { this.t.k = this.zoomTarget.k; this.zoomTarget = null; }
     this.t.x = this.w / 2 - x * this.t.k;
     this.t.y = this.h / 2 - y * this.t.k;
     this.dirty = true;
   }
 
   /** Show a load-failure message in place of the graph. */
@@ -84,33 +92,42 @@ export class Canvas {
     this.nodes = nodes;
     this.edges = edges
       .filter((e) => ids.has(e.source) && ids.has(e.target))
       .map((e, i) => ({ ...e, _i: i }));
     this.neighbors = new Map(nodes.map((n) => [n.id, new Set()]));
     for (const e of this.edges) {
       this.neighbors.get(e.source).add(e.target);
       this.neighbors.get(e.target).add(e.source);
     }
     for (const n of nodes) {
-      n._r = 6 + Math.min(this.neighbors.get(n.id).size, 12) * 0.6;
-      n._color = TYPE_COLORS[n.neuronType] || DEFAULT_COLOR;
+      n._deg = this.neighbors.get(n.id).size;
+      n._inDeg = 0;
+      n._color = (this.renderer && this.renderer.colorFor(n.neuronType)) || TYPE_COLORS[n.neuronType] || DEFAULT_COLOR;
+    }
+    for (const e of this.edges) {
+      const t = nodes.find((n) => n.id === e.target);
+      if (t) t._inDeg++;
+    }
+    if (this.renderer) this.renderer.setGraph(nodes);
+    for (const n of nodes) {
+      n._r = this.renderer ? this.renderer.sizeFor(n) * 0.45 : 6 + Math.min(n._deg, 12) * 0.6;
     }
     this.hovered = null;
     this.treeDirty = true;
     this._setEmpty(nodes.length === 0);
     if (nodes.length === 0) { this.sim = null; this.dirty = true; return; }
 
     this.sim = forceSimulation(nodes)
       .force('center', forceCenter(0, 0))
       .force('charge', forceManyBody().strength(-80))
       .force('link', forceLink(this.edges).id((d) => d.id).distance(100))
-      .force('collide', forceCollide(20))
+      .force('collide', forceCollide(30))
       .on('tick', () => { this.treeDirty = true; this.dirty = true; });
   }
 
   // ---- internals --------------------------------------------------------
   _setEmpty(on) {
     if (!this.emptyEl) return;
     this.emptyEl.hidden = !on;
     if (on) {
       this.emptyEl.textContent = '';
       EMPTY_TEXT.split('`').forEach((part, i) => {
@@ -233,36 +250,42 @@ export class Canvas {
     const hov = this.hovered;
     const near = hov ? this.neighbors.get(hov.id) : null;
 
     // edges
     ctx.lineWidth = 1 / t.k;
     for (const e of this.edges) {
       const s = e.source, d = e.target;
       if (typeof s !== 'object') continue; // links not resolved yet
       const lit = hov && (s === hov || d === hov);
       const rgb = EDGE_COLORS[e.type] || EDGE_COLORS.excitatory;
-      const a = hov ? (lit ? 0.9 : 0.06) : 0.3;
+      const a = hov ? (lit ? 0.9 : 0.05) : (EDGE_ALPHA[e.type] ?? EDGE_ALPHA.excitatory);
       ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
+      const px = 1 / t.k; // one screen pixel in graph units
+      ctx.lineCap = e.type === 'modulatory' ? 'round' : 'butt';
+      ctx.setLineDash(e.type === 'inhibitory' ? [6 * px, 4 * px] : e.type === 'modulatory' ? [0.1 * px, 4 * px] : []);
       const mx = (s.x + d.x) / 2, my = (s.y + d.y) / 2;
       const dx = d.x - s.x, dy = d.y - s.y;
       const off = (((e._i * 37) % 11) - 5) * 0.03; // small deterministic bow
       ctx.beginPath();
       ctx.moveTo(s.x, s.y);
       ctx.quadraticCurveTo(mx - dy * off, my + dx * off, d.x, d.y);
       ctx.stroke();
     }
+    ctx.setLineDash([]);
+    ctx.lineCap = 'butt';
 
     // nodes
     for (const n of this.nodes) {
       const isHov = n === hov;
       const dim = hov && !isHov && !near.has(n.id);
       ctx.globalAlpha = dim ? 0.25 : 1;
+      if (this.renderer && this.renderer.drawNode(ctx, n, n.x, n.y, t.k, isHov)) continue;
       ctx.fillStyle = n._color;
       ctx.beginPath();
       ctx.arc(n.x, n.y, n._r * (isHov ? 1.3 : 1), 0, Math.PI * 2);
       ctx.fill();
       if (isHov) {
         ctx.lineWidth = 2 / t.k;
         ctx.strokeStyle = '#ffffff';
         ctx.stroke();
       }
     }
diff --git a/site/js/neurons.js b/site/js/neurons.js
new file mode 100644
index 0000000..29caf91
--- /dev/null
+++ b/site/js/neurons.js
@@ -0,0 +1,116 @@
+// NeuronRenderer: loads the 7 neuron-type SVG sprites (3 detail levels each),
+// rasterises them once to offscreen canvases, and draws them for graph nodes.
+
+export const NEURON_TYPES = ['pyramidal', 'purkinje', 'stellate', 'basket', 'sensory', 'motor', 'granule'];
+const LEVELS = [
+  { key: 'small', suffix: '-small', px: 32 },
+  { key: 'mid', suffix: '-mid', px: 64 },
+  { key: 'full', suffix: '', px: 128 },
+];
+const BASE_SIZE = 36;       // graph-space px of a sprite at scale factor 1
+const MIN_FACTOR = 0.6;
+const MAX_FACTOR = 1.6;
+
+export class NeuronRenderer {
+  constructor(base = 'sprites/') {
+    this.base = base;
+    this.sprites = {};      // type -> { small, mid, full } offscreen canvases
+    this.colors = {};       // type -> stroke color parsed from the SVG
+    this.ready = false;
+    this.max = { inDegree: 1, betweenness: 1, degree: 1 };
+  }
+
+  async loadSprites() {
+    const jobs = [];
+    for (const type of NEURON_TYPES) {
+      this.sprites[type] = {};
+      for (const lv of LEVELS) {
+        jobs.push(this._loadOne(type, lv));
+      }
+    }
+    await Promise.all(jobs);
+    this.ready = true;
+  }
+
+  async _loadOne(type, lv) {
+    const res = await fetch(`${this.base}${type}${lv.suffix}.svg`);
+    if (!res.ok) throw new Error(`sprite ${type}${lv.suffix}: HTTP ${res.status}`);
+    const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
+    const svg = doc.documentElement;
+    if (svg.querySelector('parsererror') || svg.nodeName !== 'svg') {
+      throw new Error(`sprite ${type}${lv.suffix}: invalid SVG`);
+    }
+    const vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(Number);
+    const rootStroke = svg.getAttribute('stroke') || '#9a9a9a';
+    if (lv.key === 'full') this.colors[type] = rootStroke;
+    const c = document.createElement('canvas');
+    c.width = c.height = lv.px;
+    const g = c.getContext('2d');
+    g.scale(lv.px / vb[2], lv.px / vb[3]);
+    g.translate(-vb[0], -vb[1]);
+    g.lineCap = svg.getAttribute('stroke-linecap') || 'round';
+    g.lineJoin = svg.getAttribute('stroke-linejoin') || 'round';
+    for (const p of svg.querySelectorAll('path')) {
+      const path = new Path2D(p.getAttribute('d'));
+      const fill = p.getAttribute('fill') || svg.getAttribute('fill') || 'none';
+      const stroke = p.getAttribute('stroke') || rootStroke;
+      if (fill !== 'none') { g.fillStyle = fill === 'currentColor' ? rootStroke : fill; g.fill(path); }
+      if (stroke !== 'none') {
+        g.strokeStyle = stroke;
+        g.lineWidth = parseFloat(p.getAttribute('stroke-width') || svg.getAttribute('stroke-width') || '1');
+        g.stroke(path);
+      }
+    }
+    this.sprites[type][lv.key] = c;
+  }
+
+  /** Compute max in-degree / betweenness / degree across nodes for relative scaling. */
+  setGraph(nodes) {
+    const m = { inDegree: 1, betweenness: 1, degree: 1 };
+    for (const n of nodes) {
+      m.inDegree = Math.max(m.inDegree, inDeg(n));
+      m.betweenness = Math.max(m.betweenness, n.metrics?.betweenness ?? 0);
+      m.degree = Math.max(m.degree, totalDeg(n));
+    }
+    this.max = m;
+  }
+
+  /** Sprite edge length in graph units for a node (Purkinje: inDegree, Pyramidal: betweenness, others: degree). */
+  sizeFor(node) {
+    let t;
+    if (node.neuronType === 'purkinje') t = inDeg(node) / this.max.inDegree;
+    else if (node.neuronType === 'pyramidal') {
+      t = (node.metrics?.betweenness ?? 0) / this.max.betweenness;
+      if (!node.metrics) t = totalDeg(node) / this.max.degree; // no metrics: fall back to degree
+    } else t = totalDeg(node) / this.max.degree;
+    return BASE_SIZE * (MIN_FACTOR + (MAX_FACTOR - MIN_FACTOR) * clamp01(t));
+  }
+
+  colorFor(type) { return this.colors[type]; }
+
+  /**
+   * Draw a node's sprite centred at (x, y) in the current (graph-space) transform.
+   * scale = current zoom; hovered adds a glow in the type colour.
+   */
+  drawNode(ctx, node, x, y, scale, hovered = false) {
+    const set = this.sprites[node.neuronType];
+    if (!this.ready || !set) return false;
+    const sprite = scale < 0.5 ? set.small : scale <= 1.5 ? set.mid : set.full;
+    const size = this.sizeFor(node) * (hovered ? 1.15 : 1);
+    ctx.save();
+    if (hovered) {
+      ctx.shadowColor = this.colors[node.neuronType] || '#fff';
+      // shadowBlur is in device pixels, unaffected by the transform
+      ctx.shadowBlur = 8 * (ctx.getTransform().a / scale);
+    }
+    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
+    ctx.restore();
+    return true;
+  }
+}
+
+function inDeg(n) { return n.metrics?.inDegree ?? n._inDeg ?? 0; }
+function totalDeg(n) {
+  return n.metrics ? (n.metrics.inDegree ?? 0) + (n.metrics.outDegree ?? 0) : (n._deg ?? 0);
+}
+function clamp01(v) { return Math.max(0, Math.min(1, v)); }
diff --git a/site/js/tooltip.js b/site/js/tooltip.js
new file mode 100644
index 0000000..9ec9975
--- /dev/null
+++ b/site/js/tooltip.js
@@ -0,0 +1,111 @@
+// Dual-layer hover tooltip: neuroscience (what the cell is) + graph stats (what the note is).
+
+export class Tooltip {
+  constructor(el) {
+    this.el = el;
+    this.types = {};
+    this.visible = false;
+  }
+
+  async load(url = 'data/neuron-types.json') {
+    try {
+      const res = await fetch(url);
+      if (!res.ok) throw new Error(`HTTP ${res.status}`);
+      this.types = await res.json();
+    } catch (err) {
+      console.error('Tooltip: could not load neuron-types.json', err);
+    }
+  }
+
+  /** neighbors: optional array of {title, neuronType} nodes connected to `node`. */
+  show(node, screenX, screenY, neighbors = []) {
+    const t = this.types[node.neuronType] || {};
+    const el = this.el;
+    el.replaceChildren();
+
+    // --- neuroscience layer
+    const neuro = div('tt-neuro');
+    neuro.append(div('tt-title', t.name || node.neuronType || 'Unknown cell'));
+    if (t.description) neuro.append(div('tt-desc', t.description));
+    for (const [label, v] of [['Layer', t.layer], ['Neurotransmitter', t.neurotransmitter],
+      ['Firing', t.firingPattern], ['Synaptic inputs', t.synapticInputs]]) {
+      if (v) neuro.append(row(label, v));
+    }
+    if (node.classificationReason) neuro.append(div('tt-reason', node.classificationReason));
+    el.append(neuro);
+
+    // --- graph stats layer
+    const g = div('tt-graph');
+    g.style.borderTop = '1px solid var(--border)';
+    g.style.marginTop = '6px'; g.style.paddingTop = '6px';
+    g.append(div('tt-note', node.title || node.id));
+    if (node.tags && node.tags.length) g.append(div('tt-type', node.tags.map((x) => '#' + x).join(' ')));
+    const mod = node.lastModified || node.modified || node.updated;
+    if (mod) g.append(row('Modified', mod));
+    const m = node.metrics;
+    if (m) {
+      g.append(row('In / out degree', `${m.inDegree ?? 0} / ${m.outDegree ?? 0}`));
+      if (m.betweenness != null) g.append(row('Betweenness', fmt(m.betweenness)));
+      if (m.clustering != null) g.append(row('Clustering', fmt(m.clustering)));
+      if (m.fanRatio != null) g.append(row('Fan ratio', fmt(m.fanRatio)));
+      if (m.rank != null) g.append(row('Rank', String(m.rank)));
+    }
+    if (neighbors.length) {
+      const list = div('tt-links');
+      list.style.marginTop = '4px';
+      for (const nb of neighbors) {
+        const line = div('tt-link');
+        const dot = document.createElement('span');
+        dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${nb._color || (this.types[nb.neuronType] || {}).color || '#9a9a9a'}`;
+        line.append(dot, document.createTextNode(nb.title || nb.id));
+        list.append(line);
+      }
+      g.append(list);
+    }
+    el.append(g);
+
+    const hint = div('tt-hint', 'click to open \u00b7 scroll to zoom');
+    hint.style.cssText = 'color:var(--muted);font-size:11px;margin-top:6px';
+    el.append(hint);
+
+    el.style.maxWidth = '300px';
+    el.hidden = false;
+    this.visible = true;
+    this.move(screenX, screenY);
+  }
+
+  /** Reposition near the cursor: 15px right/below, flipped when it would leave the viewport. */
+  move(x, y) {
+    if (!this.visible) return;
+    const el = this.el, off = 15;
+    const w = el.offsetWidth, h = el.offsetHeight;
+    let left = x + off, top = y + off;
+    if (left + w > window.innerWidth - 4) left = x - off - w;
+    if (top + h > window.innerHeight - 4) top = y - off - h;
+    el.style.left = Math.max(4, left) + 'px';
+    el.style.top = Math.max(4, top) + 'px';
+  }
+
+  hide() {
+    this.visible = false;
+    this.el.hidden = true;
+    this.el.replaceChildren();
+  }
+}
+
+function div(cls, text) {
+  const d = document.createElement('div');
+  d.className = cls;
+  if (text != null) d.textContent = text;
+  return d;
+}
+function row(label, value) {
+  const r = div('tt-row');
+  r.style.cssText = 'font-size:12px;margin-top:2px';
+  const l = document.createElement('span');
+  l.style.color = 'var(--muted)';
+  l.textContent = label + ': ';
+  r.append(l, document.createTextNode(value));
+  return r;
+}
+function fmt(v) { return typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(3)) : String(v); }
