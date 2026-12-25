# Review Package — Task 4: Frontend Canvas

## Commits
a224c2e feat: canvas with d3-force layout, pan/zoom, and hit testing

## Stat
 site/css/garden.css         |  34 ++++++
 site/data/graph.json        | 195 +++++++++++++++++++++++++++++++
 site/index.html             |  17 +++
 site/js/app.js              |  21 ++++
 site/js/canvas.js           | 278 ++++++++++++++++++++++++++++++++++++++++++++
 site/vendor/d3-force.min.js |   2 +
 6 files changed, 547 insertions(+)

## Full Diff
diff --git a/site/css/garden.css b/site/css/garden.css
new file mode 100644
index 0000000..95f5b7d
--- /dev/null
+++ b/site/css/garden.css
@@ -0,0 +1,34 @@
+:root {
+  --bg: #0a0e14;
+  --fg: #d6dbe4;
+  --muted: #7d8795;
+  --panel: rgba(16, 21, 30, 0.94);
+  --border: #222b3a;
+  --pyramidal: #c97b4a; --purkinje: #8b7ec9; --stellate: #7eb8a0; --basket: #bf5a7a;
+  --sensory: #5a8fbf; --motor: #c9a84a; --granule: #9a9a9a;
+}
+* { box-sizing: border-box; }
+html, body { margin: 0; height: 100%; overflow: hidden; background: var(--bg); color: var(--fg);
+  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
+h1, h2, h3 { font-family: Georgia, "Times New Roman", serif; font-weight: normal; }
+#garden-container { position: fixed; inset: 0; }
+#garden { display: block; width: 100%; height: 100%; cursor: grab; }
+#garden.grabbing { cursor: grabbing; }
+#garden.over-node { cursor: pointer; }
+#tooltip { position: fixed; z-index: 20; pointer-events: none; max-width: 260px; padding: 8px 10px;
+  background: var(--panel); border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
+#tooltip[hidden] { display: none; }
+#tooltip .tt-title { font-family: Georgia, serif; font-size: 15px; }
+#tooltip .tt-type { color: var(--muted); font-size: 12px; margin-top: 2px; }
+#panels { position: fixed; top: 0; right: 0; bottom: 0; width: min(420px, 100vw); z-index: 10;
+  background: var(--panel); border-left: 1px solid var(--border); overflow-y: auto; padding: 20px;
+  transform: translateX(100%); transition: transform .25s ease; }
+#panels.open { transform: none; }
+#trail { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; padding: 8px 14px; font-size: 13px;
+  color: var(--muted); pointer-events: none; }
+#trail:empty { display: none; }
+#empty-state { position: fixed; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center;
+  text-align: center; padding: 2rem; color: var(--muted); font-family: Georgia, serif; font-size: 20px;
+  pointer-events: none; }
+#empty-state[hidden] { display: none; }
+#empty-state code { color: var(--fg); background: #151b26; padding: 2px 6px; border-radius: 4px; }
diff --git a/site/data/graph.json b/site/data/graph.json
new file mode 100644
index 0000000..a3ddc30
--- /dev/null
+++ b/site/data/graph.json
@@ -0,0 +1,195 @@
+{
+ "nodes": [
+  {
+   "id": "n0",
+   "title": "Note 0",
+   "tags": [
+    "test"
+   ],
+   "slug": "n0",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "pyramidal"
+  },
+  {
+   "id": "n1",
+   "title": "Note 1",
+   "tags": [
+    "test"
+   ],
+   "slug": "n1",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "purkinje"
+  },
+  {
+   "id": "n2",
+   "title": "Note 2",
+   "tags": [
+    "test"
+   ],
+   "slug": "n2",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "stellate"
+  },
+  {
+   "id": "n3",
+   "title": "Note 3",
+   "tags": [
+    "test"
+   ],
+   "slug": "n3",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "basket"
+  },
+  {
+   "id": "n4",
+   "title": "Note 4",
+   "tags": [
+    "test"
+   ],
+   "slug": "n4",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "sensory"
+  },
+  {
+   "id": "n5",
+   "title": "Note 5",
+   "tags": [
+    "test"
+   ],
+   "slug": "n5",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "motor"
+  },
+  {
+   "id": "n6",
+   "title": "Note 6",
+   "tags": [
+    "test"
+   ],
+   "slug": "n6",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "granule"
+  },
+  {
+   "id": "n7",
+   "title": "Note 7",
+   "tags": [
+    "test"
+   ],
+   "slug": "n7",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "pyramidal"
+  },
+  {
+   "id": "n8",
+   "title": "Note 8",
+   "tags": [
+    "test"
+   ],
+   "slug": "n8",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "purkinje"
+  },
+  {
+   "id": "n9",
+   "title": "Note 9",
+   "tags": [
+    "test"
+   ],
+   "slug": "n9",
+   "excerpt": "",
+   "content": "",
+   "neuronType": "stellate"
+  }
+ ],
+ "edges": [
+  {
+   "source": "n0",
+   "target": "n3",
+   "type": "excitatory"
+  },
+  {
+   "source": "n0",
+   "target": "n4",
+   "type": "excitatory"
+  },
+  {
+   "source": "n0",
+   "target": "n6",
+   "type": "inhibitory"
+  },
+  {
+   "source": "n1",
+   "target": "n5",
+   "type": "modulatory"
+  },
+  {
+   "source": "n1",
+   "target": "n6",
+   "type": "excitatory"
+  },
+  {
+   "source": "n1",
+   "target": "n9",
+   "type": "excitatory"
+  },
+  {
+   "source": "n2",
+   "target": "n1",
+   "type": "inhibitory"
+  },
+  {
+   "source": "n2",
+   "target": "n4",
+   "type": "modulatory"
+  },
+  {
+   "source": "n3",
+   "target": "n2",
+   "type": "excitatory"
+  },
+  {
+   "source": "n3",
+   "target": "n4",
+   "type": "excitatory"
+  },
+  {
+   "source": "n5",
+   "target": "n4",
+   "type": "inhibitory"
+  },
+  {
+   "source": "n6",
+   "target": "n8",
+   "type": "modulatory"
+  },
+  {
+   "source": "n7",
+   "target": "n2",
+   "type": "excitatory"
+  },
+  {
+   "source": "n8",
+   "target": "n4",
+   "type": "excitatory"
+  },
+  {
+   "source": "n8",
+   "target": "n9",
+   "type": "inhibitory"
+  }
+ ],
+ "meta": {
+  "nodeCount": 10,
+  "edgeCount": 15
+ }
+}
\ No newline at end of file
diff --git a/site/index.html b/site/index.html
new file mode 100644
index 0000000..002f531
--- /dev/null
+++ b/site/index.html
@@ -0,0 +1,17 @@
+<!DOCTYPE html>
+<html lang="en">
+<head>
+<meta charset="utf-8">
+<meta name="viewport" content="width=device-width, initial-scale=1">
+<title>Neural Garden</title>
+<link rel="stylesheet" href="css/garden.css">
+</head>
+<body>
+<div id="garden-container"><canvas id="garden"></canvas></div>
+<div id="tooltip" hidden></div>
+<div id="panels"></div>
+<div id="trail"></div>
+<div id="empty-state" hidden></div>
+<script type="module" src="js/app.js"></script>
+</body>
+</html>
diff --git a/site/js/app.js b/site/js/app.js
new file mode 100644
index 0000000..72d3efd
--- /dev/null
+++ b/site/js/app.js
@@ -0,0 +1,21 @@
+import { Canvas } from './canvas.js';
+
+async function main() {
+  const container = document.getElementById('garden-container');
+  const canvas = new Canvas(container);
+  let graph;
+  try {
+    const res = await fetch('data/graph.json');
+    if (!res.ok) throw new Error(`HTTP ${res.status}`);
+    graph = await res.json();
+  } catch (err) {
+    console.error('Failed to load data/graph.json:', err);
+    graph = { nodes: [], edges: [] };
+  }
+  canvas.loadGraph(graph);
+  // Placeholder handlers; Tasks 5-7 replace these.
+  canvas.onNodeHover((node) => { if (node) console.debug('hover', node.title); });
+  canvas.onNodeClick((node) => console.log('click', node.id, node.title));
+  window.garden = canvas; // debugging handle
+}
+main();
diff --git a/site/js/canvas.js b/site/js/canvas.js
new file mode 100644
index 0000000..45fd514
--- /dev/null
+++ b/site/js/canvas.js
@@ -0,0 +1,278 @@
+import { forceSimulation, forceCenter, forceManyBody, forceLink, forceCollide, quadtree }
+  from '../vendor/d3-force.min.js';
+
+const MIN_ZOOM = 0.1;
+const MAX_ZOOM = 4.0;
+const DRAG_THRESHOLD = 4; // px before a press counts as a pan rather than a click
+const EMPTY_TEXT = 'No notes tagged for this garden yet. Add `Sites: [elryan]` to your vault notes.';
+
+// Fallback palette; mirrors data/neuron-types.json (Task 5+ may load that file instead).
+const TYPE_COLORS = {
+  pyramidal: '#c97b4a', purkinje: '#8b7ec9', stellate: '#7eb8a0', basket: '#bf5a7a',
+  sensory: '#5a8fbf', motor: '#c9a84a', granule: '#9a9a9a',
+};
+const DEFAULT_COLOR = '#9a9a9a';
+const EDGE_COLORS = {
+  excitatory: [150, 170, 200], inhibitory: [191, 90, 122], modulatory: [201, 168, 74],
+};
+
+export class Canvas {
+  constructor(container) {
+    this.container = container;
+    this.canvas = container.querySelector('canvas') || document.createElement('canvas');
+    if (!this.canvas.parentNode) container.appendChild(this.canvas);
+    this.ctx = this.canvas.getContext('2d');
+    this.emptyEl = document.getElementById('empty-state');
+
+    this.nodes = [];
+    this.edges = [];
+    this.neighbors = new Map(); // id -> Set(ids)
+    this.sim = null;
+    this.tree = null;
+    this.treeDirty = true;
+
+    this.t = { x: 0, y: 0, k: 1 };      // screen = graph * k + (x, y)
+    this.zoomTarget = null;             // { k, sx, sy, gx, gy } for smooth wheel zoom
+    this.hovered = null;
+    this.hoverCb = () => {};
+    this.clickCb = () => {};
+    this.drag = null;
+    this.dirty = true;
+    this.w = 0; this.h = 0; this.dpr = 1;
+
+    this._bind();
+    this._resize();
+    this.t.x = this.w / 2; this.t.y = this.h / 2; // graph origin at screen center
+    requestAnimationFrame(() => this._frame());
+  }
+
+  // ---- public API -------------------------------------------------------
+  onNodeHover(cb) { this.hoverCb = cb || (() => {}); }
+  onNodeClick(cb) { this.clickCb = cb || (() => {}); }
+
+  /** Centre the view on graph-space point (x, y). */
+  panTo(x, y) {
+    this.t.x = this.w / 2 - x * this.t.k;
+    this.t.y = this.h / 2 - y * this.t.k;
+    this.zoomTarget = null;
+    this.dirty = true;
+  }
+
+  /** Set zoom level (clamped), keeping the screen centre fixed. */
+  zoomTo(level) {
+    const k = clamp(level, MIN_ZOOM, MAX_ZOOM);
+    const sx = this.w / 2, sy = this.h / 2;
+    const [gx, gy] = this._toGraph(sx, sy);
+    this.zoomTarget = { k, sx, sy, gx, gy };
+    this.dirty = true;
+  }
+
+  loadGraph(graph) {
+    if (this.sim) this.sim.stop();
+    const nodes = (graph && graph.nodes) || [];
+    const edges = (graph && graph.edges) || [];
+    const ids = new Set(nodes.map((n) => n.id));
+    this.nodes = nodes;
+    this.edges = edges
+      .filter((e) => ids.has(e.source) && ids.has(e.target))
+      .map((e, i) => ({ ...e, _i: i }));
+    this.neighbors = new Map(nodes.map((n) => [n.id, new Set()]));
+    for (const e of this.edges) {
+      this.neighbors.get(e.source).add(e.target);
+      this.neighbors.get(e.target).add(e.source);
+    }
+    for (const n of nodes) {
+      n._r = 6 + Math.min(this.neighbors.get(n.id).size, 12) * 0.6;
+      n._color = TYPE_COLORS[n.neuronType] || DEFAULT_COLOR;
+    }
+    this.hovered = null;
+    this.treeDirty = true;
+    this._setEmpty(nodes.length === 0);
+    if (nodes.length === 0) { this.sim = null; this.dirty = true; return; }
+
+    this.sim = forceSimulation(nodes)
+      .force('center', forceCenter(0, 0))
+      .force('charge', forceManyBody().strength(-80))
+      .force('link', forceLink(this.edges).id((d) => d.id).distance(100))
+      .force('collide', forceCollide(20))
+      .on('tick', () => { this.treeDirty = true; this.dirty = true; });
+  }
+
+  // ---- internals --------------------------------------------------------
+  _setEmpty(on) {
+    if (!this.emptyEl) return;
+    this.emptyEl.hidden = !on;
+    if (on) {
+      this.emptyEl.textContent = '';
+      EMPTY_TEXT.split('`').forEach((part, i) => {
+        const el = i % 2 ? document.createElement('code') : document.createElement('span');
+        el.textContent = part;
+        this.emptyEl.appendChild(el);
+      });
+    }
+  }
+
+  _toGraph(sx, sy) { return [(sx - this.t.x) / this.t.k, (sy - this.t.y) / this.t.k]; }
+
+  _resize() {
+    const r = this.container.getBoundingClientRect();
+    this.dpr = window.devicePixelRatio || 1;
+    this.w = r.width; this.h = r.height;
+    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
+    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
+    this.dirty = true;
+  }
+
+  _bind() {
+    const c = this.canvas;
+    new ResizeObserver(() => this._resize()).observe(this.container);
+
+    c.addEventListener('mousedown', (e) => {
+      if (e.button !== 0) return;
+      this.drag = { sx: e.clientX, sy: e.clientY, tx: this.t.x, ty: this.t.y, moved: false };
+    });
+    window.addEventListener('mousemove', (e) => {
+      if (this.drag) {
+        const dx = e.clientX - this.drag.sx, dy = e.clientY - this.drag.sy;
+        if (!this.drag.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
+          this.drag.moved = true;
+          c.classList.add('grabbing');
+          this._setHover(null);
+        }
+        if (this.drag.moved) {
+          this.t.x = this.drag.tx + dx; this.t.y = this.drag.ty + dy;
+          this.zoomTarget = null;
+          this.dirty = true;
+        }
+        return;
+      }
+      if (e.target !== c) { this._setHover(null); return; }
+      const p = this._mouse(e);
+      this._setHover(this._hit(p.x, p.y));
+    });
+    window.addEventListener('mouseup', (e) => {
+      if (!this.drag) return;
+      const d = this.drag;
+      this.drag = null;
+      c.classList.remove('grabbing');
+      if (!d.moved && e.button === 0 && e.target === c) {
+        const p = this._mouse(e);
+        const n = this._hit(p.x, p.y);
+        if (n) this.clickCb(n);
+      }
+    });
+    c.addEventListener('mouseleave', () => { if (!this.drag) this._setHover(null); });
+    c.addEventListener('wheel', (e) => {
+      e.preventDefault();
+      const p = this._mouse(e);
+      const base = this.zoomTarget ? this.zoomTarget.k : this.t.k;
+      // deltaMode 1 = lines; normalise to roughly pixels
+      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
+      const k = clamp(base * Math.exp(-dy * 0.0015), MIN_ZOOM, MAX_ZOOM);
+      const [gx, gy] = this._toGraph(p.x, p.y);
+      this.zoomTarget = { k, sx: p.x, sy: p.y, gx, gy };
+      this.dirty = true;
+    }, { passive: false });
+  }
+
+  _mouse(e) {
+    const r = this.canvas.getBoundingClientRect();
+    return { x: e.clientX - r.left, y: e.clientY - r.top };
+  }
+
+  _hit(sx, sy) {
+    if (!this.nodes.length) return null;
+    if (this.treeDirty || !this.tree) {
+      this.tree = quadtree().x((d) => d.x).y((d) => d.y).addAll(this.nodes);
+      this.treeDirty = false;
+    }
+    const [gx, gy] = this._toGraph(sx, sy);
+    const maxR = 20 + 4 / this.t.k; // generous search radius; refined below
+    const n = this.tree.find(gx, gy, maxR);
+    if (!n) return null;
+    return Math.hypot(n.x - gx, n.y - gy) <= n._r + 4 / this.t.k ? n : null;
+  }
+
+  _setHover(n) {
+    if (n === this.hovered) return;
+    this.hovered = n;
+    this.canvas.classList.toggle('over-node', !!n);
+    this.dirty = true;
+    this.hoverCb(n);
+  }
+
+  _frame() {
+    const z = this.zoomTarget;
+    if (z) {
+      this.t.k += (z.k - this.t.k) * 0.25;
+      if (Math.abs(z.k - this.t.k) < 0.0005) { this.t.k = z.k; this.zoomTarget = null; }
+      this.t.x = z.sx - z.gx * this.t.k; // keep the graph point under the cursor fixed
+      this.t.y = z.sy - z.gy * this.t.k;
+      this.dirty = true;
+    }
+    if (this.dirty) { this.dirty = false; this._render(); }
+    requestAnimationFrame(() => this._frame());
+  }
+
+  _render() {
+    const { ctx, t, dpr } = this;
+    ctx.setTransform(1, 0, 0, 1, 0, 0);
+    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
+    if (!this.nodes.length) return;
+    ctx.setTransform(dpr * t.k, 0, 0, dpr * t.k, dpr * t.x, dpr * t.y);
+
+    const hov = this.hovered;
+    const near = hov ? this.neighbors.get(hov.id) : null;
+
+    // edges
+    ctx.lineWidth = 1 / t.k;
+    for (const e of this.edges) {
+      const s = e.source, d = e.target;
+      if (typeof s !== 'object') continue; // links not resolved yet
+      const lit = hov && (s === hov || d === hov);
+      const rgb = EDGE_COLORS[e.type] || EDGE_COLORS.excitatory;
+      const a = hov ? (lit ? 0.9 : 0.06) : 0.3;
+      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
+      const mx = (s.x + d.x) / 2, my = (s.y + d.y) / 2;
+      const dx = d.x - s.x, dy = d.y - s.y;
+      const off = (((e._i * 37) % 11) - 5) * 0.03; // small deterministic bow
+      ctx.beginPath();
+      ctx.moveTo(s.x, s.y);
+      ctx.quadraticCurveTo(mx - dy * off, my + dx * off, d.x, d.y);
+      ctx.stroke();
+    }
+
+    // nodes
+    for (const n of this.nodes) {
+      const isHov = n === hov;
+      const dim = hov && !isHov && !near.has(n.id);
+      ctx.globalAlpha = dim ? 0.25 : 1;
+      ctx.fillStyle = n._color;
+      ctx.beginPath();
+      ctx.arc(n.x, n.y, n._r * (isHov ? 1.3 : 1), 0, Math.PI * 2);
+      ctx.fill();
+      if (isHov) {
+        ctx.lineWidth = 2 / t.k;
+        ctx.strokeStyle = '#ffffff';
+        ctx.stroke();
+      }
+    }
+    ctx.globalAlpha = 1;
+
+    // labels (constant on-screen size, only when zoomed in enough)
+    if (t.k >= 0.7) {
+      const fs = 12 / t.k;
+      ctx.font = `${fs}px Georgia, serif`;
+      ctx.textAlign = 'center';
+      ctx.textBaseline = 'top';
+      for (const n of this.nodes) {
+        const isHov = n === hov;
+        const dim = hov && !isHov && !near.has(n.id);
+        ctx.fillStyle = dim ? 'rgba(214,219,228,0.2)' : 'rgba(214,219,228,0.85)';
+        ctx.fillText(n.title || n.id, n.x, n.y + n._r + 3 / t.k);
+      }
+    }
+  }
+}
+
+function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
diff --git a/site/vendor/d3-force.min.js b/site/vendor/d3-force.min.js
new file mode 100644
index 0000000..44ef4f0
--- /dev/null
+++ b/site/vendor/d3-force.min.js
@@ -0,0 +1,2 @@
+/*! d3-force, d3-quadtree, d3-dispatch, d3-timer, d3-binarytree, d3-octree (ISC, Mike Bostock) bundled with esbuild */
+function ot(t){let n=+this._x.call(null,t),e=+this._y.call(null,t);return W(this.cover(n,e),n,e,t)}function W(t,n,e,r){if(isNaN(n)||isNaN(e))return t;var i,o=t._root,s={data:r},f=t._x0,l=t._y0,u=t._x1,v=t._y1,_,x,c,w,h,a,g,y;if(!o)return t._root=s,t;for(;o.length;)if((h=n>=(_=(f+u)/2))?f=_:u=_,(a=e>=(x=(l+v)/2))?l=x:v=x,i=o,!(o=o[g=a<<1|h]))return i[g]=s,t;if(c=+t._x.call(null,o.data),w=+t._y.call(null,o.data),n===c&&e===w)return s.next=o,i?i[g]=s:t._root=s,t;do i=i?i[g]=new Array(4):t._root=new Array(4),(h=n>=(_=(f+u)/2))?f=_:u=_,(a=e>=(x=(l+v)/2))?l=x:v=x;while((g=a<<1|h)===(y=(w>=x)<<1|c>=_));return i[y]=o,i[g]=s,t}function ft(t){Array.isArray(t)||(t=Array.from(t));let n=t.length,e=new Float64Array(n),r=new Float64Array(n),i=1/0,o=i,s=-i,f=s;for(let l=0,u,v,_;l<n;++l){if(isNaN(v=+this._x.call(null,u=t[l]))||isNaN(_=+this._y.call(null,u))){e[l]=NaN;continue}e[l]=v,r[l]=_,v<i&&(i=v),v>s&&(s=v),_<o&&(o=_),_>f&&(f=_)}if(i>s||o>f)return this;this.cover(i,o).cover(s,f);for(let l=0;l<n;++l)W(this,e[l],r[l],t[l]);return this}function ut(t,n){if(isNaN(t=+t)||isNaN(n=+n))return this;var e=this._x0,r=this._y0,i=this._x1,o=this._y1;if(isNaN(e))i=(e=Math.floor(t))+1,o=(r=Math.floor(n))+1;else{for(var s=i-e||1,f=this._root,l,u;e>t||t>=i||r>n||n>=o;)switch(u=(n<r)<<1|t<e,l=new Array(4),l[u]=f,f=l,s*=2,u){case 0:i=e+s,o=r+s;break;case 1:e=i-s,o=r+s;break;case 2:i=e+s,r=o-s;break;case 3:e=i-s,r=o-s;break}this._root&&this._root.length&&(this._root=f)}return this._x0=e,this._y0=r,this._x1=i,this._y1=o,this}function at(){var t=[];return this.visit(function(n){if(!n.length)do t.push(n.data);while(n=n.next)}),t}function st(t){return arguments.length?this.cover(+t[0][0],+t[0][1]).cover(+t[1][0],+t[1][1]):isNaN(this._x0)?void 0:[[this._x0,this._y0],[this._x1,this._y1]]}function z(t,n,e,r,i){this.node=t,this.x0=n,this.y0=e,this.x1=r,this.y1=i}function lt(t,n,e){var r,i=this._x0,o=this._y0,s,f,l,u,v=this._x1,_=this._y1,x=[],c=this._root,w,h;for(c&&x.push(new z(c,i,o,v,_)),e==null?e=1/0:(i=t-e,o=n-e,v=t+e,_=n+e,e*=e);w=x.pop();)if(!(!(c=w.node)||(s=w.x0)>v||(f=w.y0)>_||(l=w.x1)<i||(u=w.y1)<o))if(c.length){var a=(s+l)/2,g=(f+u)/2;x.push(new z(c[3],a,g,l,u),new z(c[2],s,g,a,u),new z(c[1],a,f,l,g),new z(c[0],s,f,a,g)),(h=(n>=g)<<1|t>=a)&&(w=x[x.length-1],x[x.length-1]=x[x.length-1-h],x[x.length-1-h]=w)}else{var y=t-+this._x.call(null,c.data),m=n-+this._y.call(null,c.data),p=y*y+m*m;if(p<e){var N=Math.sqrt(e=p);i=t-N,o=n-N,v=t+N,_=n+N,r=c.data}}return r}function ht(t){if(isNaN(v=+this._x.call(null,t))||isNaN(_=+this._y.call(null,t)))return this;var n,e=this._root,r,i,o,s=this._x0,f=this._y0,l=this._x1,u=this._y1,v,_,x,c,w,h,a,g;if(!e)return this;if(e.length)for(;;){if((w=v>=(x=(s+l)/2))?s=x:l=x,(h=_>=(c=(f+u)/2))?f=c:u=c,n=e,!(e=e[a=h<<1|w]))return this;if(!e.length)break;(n[a+1&3]||n[a+2&3]||n[a+3&3])&&(r=n,g=a)}for(;e.data!==t;)if(i=e,!(e=e.next))return this;return(o=e.next)&&delete e.next,i?(o?i.next=o:delete i.next,this):n?(o?n[a]=o:delete n[a],(e=n[0]||n[1]||n[2]||n[3])&&e===(n[3]||n[2]||n[1]||n[0])&&!e.length&&(r?r[g]=e:this._root=e),this):(this._root=o,this)}function ct(t){for(var n=0,e=t.length;n<e;++n)this.remove(t[n]);return this}function gt(){return this._root}function vt(){var t=0;return this.visit(function(n){if(!n.length)do++t;while(n=n.next)}),t}function yt(t){var n=[],e,r=this._root,i,o,s,f,l;for(r&&n.push(new z(r,this._x0,this._y0,this._x1,this._y1));e=n.pop();)if(!t(r=e.node,o=e.x0,s=e.y0,f=e.x1,l=e.y1)&&r.length){var u=(o+f)/2,v=(s+l)/2;(i=r[3])&&n.push(new z(i,u,v,f,l)),(i=r[2])&&n.push(new z(i,o,v,u,l)),(i=r[1])&&n.push(new z(i,u,s,f,v)),(i=r[0])&&n.push(new z(i,o,s,u,v))}return this}function pt(t){var n=[],e=[],r;for(this._root&&n.push(new z(this._root,this._x0,this._y0,this._x1,this._y1));r=n.pop();){var i=r.node;if(i.length){var o,s=r.x0,f=r.y0,l=r.x1,u=r.y1,v=(s+l)/2,_=(f+u)/2;(o=i[0])&&n.push(new z(o,s,f,v,_)),(o=i[1])&&n.push(new z(o,v,f,l,_)),(o=i[2])&&n.push(new z(o,s,_,v,u)),(o=i[3])&&n.push(new z(o,v,_,l,u))}e.push(r)}for(;r=e.pop();)t(r.node,r.x0,r.y0,r.x1,r.y1);return this}function xt(t){return t[0]}function wt(t){return arguments.length?(this._x=t,this):this._x}function _t(t){return t[1]}function mt(t){return arguments.length?(this._y=t,this):this._y}function B(t,n,e){var r=new H(n??xt,e??_t,NaN,NaN,NaN,NaN);return t==null?r:r.addAll(t)}function H(t,n,e,r,i,o){this._x=t,this._y=n,this._x0=e,this._y0=r,this._x1=i,this._y1=o,this._root=void 0}function V(t){for(var n={data:t.data},e=n;t=t.next;)e=e.next={data:t.data};return n}var E=B.prototype=H.prototype;E.copy=function(){var t=new H(this._x,this._y,this._x0,this._y0,this._x1,this._y1),n=this._root,e,r;if(!n)return t;if(!n.length)return t._root=V(n),t;for(e=[{source:n,target:t._root=new Array(4)}];n=e.pop();)for(var i=0;i<4;++i)(r=n.source[i])&&(r.length?e.push({source:r,target:n.target[i]=new Array(4)}):n.target[i]=V(r));return t};E.add=ot;E.addAll=ft;E.cover=ut;E.data=at;E.extent=st;E.find=lt;E.remove=ht;E.removeAll=ct;E.root=gt;E.size=vt;E.visit=yt;E.visitAfter=pt;E.x=wt;E.y=mt;var Nt={value:()=>{}};function G(){for(var t=0,n=arguments.length,e={},r;t<n;++t){if(!(r=arguments[t]+"")||r in e||/[\s.]/.test(r))throw new Error("illegal type: "+r);e[r]=[]}return new X(e)}function X(t){this._=t}function At(t,n){return t.trim().split(/^|\s+/).map(function(e){var r="",i=e.indexOf(".");if(i>=0&&(r=e.slice(i+1),e=e.slice(0,i)),e&&!n.hasOwnProperty(e))throw new Error("unknown type: "+e);return{type:e,name:r}})}X.prototype=G.prototype={constructor:X,on:function(t,n){var e=this._,r=At(t+"",e),i,o=-1,s=r.length;if(arguments.length<2){for(;++o<s;)if((i=(t=r[o]).type)&&(i=dt(e[i],t.name)))return i;return}if(n!=null&&typeof n!="function")throw new Error("invalid callback: "+n);for(;++o<s;)if(i=(t=r[o]).type)e[i]=Z(e[i],t.name,n);else if(n==null)for(i in e)e[i]=Z(e[i],t.name,null);return this},copy:function(){var t={},n=this._;for(var e in n)t[e]=n[e].slice();return new X(t)},call:function(t,n){if((i=arguments.length-2)>0)for(var e=new Array(i),r=0,i,o;r<i;++r)e[r]=arguments[r+2];if(!this._.hasOwnProperty(t))throw new Error("unknown type: "+t);for(o=this._[t],r=0,i=o.length;r<i;++r)o[r].value.apply(n,e)},apply:function(t,n,e){if(!this._.hasOwnProperty(t))throw new Error("unknown type: "+t);for(var r=this._[t],i=0,o=r.length;i<o;++i)r[i].value.apply(n,e)}};function dt(t,n){for(var e=0,r=t.length,i;e<r;++e)if((i=t[e]).name===n)return i.value}function Z(t,n,e){for(var r=0,i=t.length;r<i;++r)if(t[r].name===n){t[r]=Nt,t=t.slice(0,r).concat(t.slice(r+1));break}return e!=null&&t.push({name:n,value:e}),t}var P=0,O=0,C=0,tt=1e3,Y,k,Q=0,$=0,R=0,L=typeof performance=="object"&&performance.now?performance:Date,nt=typeof window=="object"&&window.requestAnimationFrame?window.requestAnimationFrame.bind(window):function(t){setTimeout(t,17)};function et(){return $||(nt(Mt),$=L.now()+R)}function Mt(){$=0}function J(){this._call=this._time=this._next=null}J.prototype=U.prototype={constructor:J,restart:function(t,n,e){if(typeof t!="function")throw new TypeError("callback is not a function");e=(e==null?et():+e)+(n==null?0:+n),!this._next&&k!==this&&(k?k._next=this:Y=this,k=this),this._call=t,this._time=e,K()},stop:function(){this._call&&(this._call=null,this._time=1/0,K())}};function U(t,n,e){var r=new J;return r.restart(t,n,e),r}function zt(){et(),++P;for(var t=Y,n;t;)(n=$-t._time)>=0&&t._call.call(void 0,n),t=t._next;--P}function q(){$=(Q=L.now())+R,P=O=0;try{zt()}finally{P=0,It(),$=0}}function Et(){var t=L.now(),n=t-Q;n>tt&&(R-=n,Q=t)}function It(){for(var t,n=Y,e,r=1/0;n;)n._call?(r>n._time&&(r=n._time),t=n,n=n._next):(e=n._next,n._next=null,n=t?t._next=e:Y=e);k=t,K(r)}function K(t){if(!P){O&&(O=clearTimeout(O));var n=t-$;n>24?(t<1/0&&(O=setTimeout(q,Math.ceil(t-L.now()-R)+1)),C&&(C=clearInterval(C))):(C||(Q=L.now(),C=setInterval(Et,tt)),P=1,nt(q))}}function Tt(t,n){var e,r=1;t==null&&(t=0),n==null&&(n=0);function i(){var o,s=e.length,f,l=0,u=0;for(o=0;o<s;++o)f=e[o],l+=f.x,u+=f.y;for(l=(l/s-t)*r,u=(u/s-n)*r,o=0;o<s;++o)f=e[o],f.x-=l,f.y-=u}return i.initialize=function(o){e=o},i.x=function(o){return arguments.length?(t=+o,i):t},i.y=function(o){return arguments.length?(n=+o,i):n},i.strength=function(o){return arguments.length?(r=+o,i):r},i}function I(t){return function(){return t}}function S(t){return(t()-.5)*1e-6}function jt(t){return t.x+t.vx}function Dt(t){return t.y+t.vy}function Ft(t){var n,e,r,i=1,o=1;typeof t!="function"&&(t=I(t==null?1:+t));function s(){for(var u,v=n.length,_,x,c,w,h,a,g=0;g<o;++g)for(_=B(n,jt,Dt).visitAfter(f),u=0;u<v;++u)x=n[u],h=e[x.index],a=h*h,c=x.x+x.vx,w=x.y+x.vy,_.visit(y);function y(m,p,N,M,T){var A=m.data,j=m.r,d=h+j;if(A){if(A.index>x.index){var F=c-A.x-A.vx,b=w-A.y-A.vy,D=F*F+b*b;D<d*d&&(F===0&&(F=S(r),D+=F*F),b===0&&(b=S(r),D+=b*b),D=(d-(D=Math.sqrt(D)))/D*i,x.vx+=(F*=D)*(d=(j*=j)/(a+j)),x.vy+=(b*=D)*d,A.vx-=F*(d=1-d),A.vy-=b*d)}return}return p>c+d||M<c-d||N>w+d||T<w-d}}function f(u){if(u.data)return u.r=e[u.data.index];for(var v=u.r=0;v<4;++v)u[v]&&u[v].r>u.r&&(u.r=u[v].r)}function l(){if(n){var u,v=n.length,_;for(e=new Array(v),u=0;u<v;++u)_=n[u],e[_.index]=+t(_,u,n)}}return s.initialize=function(u,v){n=u,r=v,l()},s.iterations=function(u){return arguments.length?(o=+u,s):o},s.strength=function(u){return arguments.length?(i=+u,s):i},s.radius=function(u){return arguments.length?(t=typeof u=="function"?u:I(+u),l(),s):t},s}function bt(t){return t.index}function rt(t,n){var e=t.get(n);if(!e)throw new Error("node not found: "+n);return e}function St(t){var n=bt,e=_,r,i=I(30),o,s,f,l,u,v=1;t==null&&(t=[]);function _(a){return 1/Math.min(f[a.source.index],f[a.target.index])}function x(a){for(var g=0,y=t.length;g<v;++g)for(var m=0,p,N,M,T,A,j,d;m<y;++m)p=t[m],N=p.source,M=p.target,T=M.x+M.vx-N.x-N.vx||S(u),A=M.y+M.vy-N.y-N.vy||S(u),j=Math.sqrt(T*T+A*A),j=(j-o[m])/j*a*r[m],T*=j,A*=j,M.vx-=T*(d=l[m]),M.vy-=A*d,N.vx+=T*(d=1-d),N.vy+=A*d}function c(){if(s){var a,g=s.length,y=t.length,m=new Map(s.map((N,M)=>[n(N,M,s),N])),p;for(a=0,f=new Array(g);a<y;++a)p=t[a],p.index=a,typeof p.source!="object"&&(p.source=rt(m,p.source)),typeof p.target!="object"&&(p.target=rt(m,p.target)),f[p.source.index]=(f[p.source.index]||0)+1,f[p.target.index]=(f[p.target.index]||0)+1;for(a=0,l=new Array(y);a<y;++a)p=t[a],l[a]=f[p.source.index]/(f[p.source.index]+f[p.target.index]);r=new Array(y),w(),o=new Array(y),h()}}function w(){if(s)for(var a=0,g=t.length;a<g;++a)r[a]=+e(t[a],a,t)}function h(){if(s)for(var a=0,g=t.length;a<g;++a)o[a]=+i(t[a],a,t)}return x.initialize=function(a,g){s=a,u=g,c()},x.links=function(a){return arguments.length?(t=a,c(),x):t},x.id=function(a){return arguments.length?(n=a,x):n},x.iterations=function(a){return arguments.length?(v=+a,x):v},x.strength=function(a){return arguments.length?(e=typeof a=="function"?a:I(+a),w(),x):e},x.distance=function(a){return arguments.length?(i=typeof a=="function"?a:I(+a),h(),x):i},x}var $t=1664525,Pt=1013904223,it=4294967296;function Bt(){let t=1;return()=>(t=($t*t+Pt)%it)/it}function Ct(t){return t.x}function Ot(t){return t.y}var kt=10,Lt=Math.PI*(3-Math.sqrt(5));function Xt(t){var n,e=1,r=.001,i=1-Math.pow(r,1/300),o=0,s=.6,f=new Map,l=U(_),u=G("tick","end"),v=Bt();t==null&&(t=[]);function _(){x(),u.call("tick",n),e<r&&(l.stop(),u.call("end",n))}function x(h){var a,g=t.length,y;h===void 0&&(h=1);for(var m=0;m<h;++m)for(e+=(o-e)*i,f.forEach(function(p){p(e)}),a=0;a<g;++a)y=t[a],y.fx==null?y.x+=y.vx*=s:(y.x=y.fx,y.vx=0),y.fy==null?y.y+=y.vy*=s:(y.y=y.fy,y.vy=0);return n}function c(){for(var h=0,a=t.length,g;h<a;++h){if(g=t[h],g.index=h,g.fx!=null&&(g.x=g.fx),g.fy!=null&&(g.y=g.fy),isNaN(g.x)||isNaN(g.y)){var y=kt*Math.sqrt(.5+h),m=h*Lt;g.x=y*Math.cos(m),g.y=y*Math.sin(m)}(isNaN(g.vx)||isNaN(g.vy))&&(g.vx=g.vy=0)}}function w(h){return h.initialize&&h.initialize(t,v),h}return c(),n={tick:x,restart:function(){return l.restart(_),n},stop:function(){return l.stop(),n},nodes:function(h){return arguments.length?(t=h,c(),f.forEach(w),n):t},alpha:function(h){return arguments.length?(e=+h,n):e},alphaMin:function(h){return arguments.length?(r=+h,n):r},alphaDecay:function(h){return arguments.length?(i=+h,n):+i},alphaTarget:function(h){return arguments.length?(o=+h,n):o},velocityDecay:function(h){return arguments.length?(s=1-h,n):1-s},randomSource:function(h){return arguments.length?(v=h,f.forEach(w),n):v},force:function(h,a){return arguments.length>1?(a==null?f.delete(h):f.set(h,w(a)),n):f.get(h)},find:function(h,a,g){var y=0,m=t.length,p,N,M,T,A;for(g==null?g=1/0:g*=g,y=0;y<m;++y)T=t[y],p=h-T.x,N=a-T.y,M=p*p+N*N,M<g&&(A=T,g=M);return A},on:function(h,a){return arguments.length>1?(u.on(h,a),n):u.on(h)}}}function Yt(){var t,n,e,r,i=I(-30),o,s=1,f=1/0,l=.81;function u(c){var w,h=t.length,a=B(t,Ct,Ot).visitAfter(_);for(r=c,w=0;w<h;++w)n=t[w],a.visit(x)}function v(){if(t){var c,w=t.length,h;for(o=new Array(w),c=0;c<w;++c)h=t[c],o[h.index]=+i(h,c,t)}}function _(c){var w=0,h,a,g=0,y,m,p;if(c.length){for(y=m=p=0;p<4;++p)(h=c[p])&&(a=Math.abs(h.value))&&(w+=h.value,g+=a,y+=a*h.x,m+=a*h.y);c.x=y/g,c.y=m/g}else{h=c,h.x=h.data.x,h.y=h.data.y;do w+=o[h.data.index];while(h=h.next)}c.value=w}function x(c,w,h,a){if(!c.value)return!0;var g=c.x-n.x,y=c.y-n.y,m=a-w,p=g*g+y*y;if(m*m/l<p)return p<f&&(g===0&&(g=S(e),p+=g*g),y===0&&(y=S(e),p+=y*y),p<s&&(p=Math.sqrt(s*p)),n.vx+=g*c.value*r/p,n.vy+=y*c.value*r/p),!0;if(c.length||p>=f)return;(c.data!==n||c.next)&&(g===0&&(g=S(e),p+=g*g),y===0&&(y=S(e),p+=y*y),p<s&&(p=Math.sqrt(s*p)));do c.data!==n&&(m=o[c.data.index]*r/p,n.vx+=g*m,n.vy+=y*m);while(c=c.next)}return u.initialize=function(c,w){t=c,e=w,v()},u.strength=function(c){return arguments.length?(i=typeof c=="function"?c:I(+c),v(),u):i},u.distanceMin=function(c){return arguments.length?(s=c*c,u):Math.sqrt(s)},u.distanceMax=function(c){return arguments.length?(f=c*c,u):Math.sqrt(f)},u.theta=function(c){return arguments.length?(l=c*c,u):Math.sqrt(l)},u}function Qt(t){var n=I(.1),e,r,i;typeof t!="function"&&(t=I(t==null?0:+t));function o(f){for(var l=0,u=e.length,v;l<u;++l)v=e[l],v.vx+=(i[l]-v.x)*r[l]*f}function s(){if(e){var f,l=e.length;for(r=new Array(l),i=new Array(l),f=0;f<l;++f)r[f]=isNaN(i[f]=+t(e[f],f,e))?0:+n(e[f],f,e)}}return o.initialize=function(f){e=f,s()},o.strength=function(f){return arguments.length?(n=typeof f=="function"?f:I(+f),s(),o):n},o.x=function(f){return arguments.length?(t=typeof f=="function"?f:I(+f),s(),o):t},o}function Rt(t){var n=I(.1),e,r,i;typeof t!="function"&&(t=I(t==null?0:+t));function o(f){for(var l=0,u=e.length,v;l<u;++l)v=e[l],v.vy+=(i[l]-v.y)*r[l]*f}function s(){if(e){var f,l=e.length;for(r=new Array(l),i=new Array(l),f=0;f<l;++f)r[f]=isNaN(i[f]=+t(e[f],f,e))?0:+n(e[f],f,e)}}return o.initialize=function(f){e=f,s()},o.strength=function(f){return arguments.length?(n=typeof f=="function"?f:I(+f),s(),o):n},o.y=function(f){return arguments.length?(t=typeof f=="function"?f:I(+f),s(),o):t},o}export{Tt as forceCenter,Ft as forceCollide,St as forceLink,Yt as forceManyBody,Xt as forceSimulation,Qt as forceX,Rt as forceY,B as quadtree};
