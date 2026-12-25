import { forceSimulation, forceCenter, forceManyBody, forceLink, forceCollide, quadtree }
  from '../vendor/d3-force.min.js';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4.0;
const DRAG_THRESHOLD = 4; // px before a press counts as a pan rather than a click
const EMPTY_TEXT = 'No notes tagged for this garden yet. Add `Sites: [elryan]` to your vault notes.';

// Fallback palette; mirrors data/neuron-types.json (Task 5+ may load that file instead).
const TYPE_COLORS = {
  pyramidal: '#c97b4a', purkinje: '#8b7ec9', stellate: '#7eb8a0', basket: '#bf5a7a',
  sensory: '#5a8fbf', motor: '#c9a84a', granule: '#9a9a9a',
};
const DEFAULT_COLOR = '#9a9a9a';
const EDGE_COLORS = {
  excitatory: [214, 219, 228], inhibitory: [214, 69, 69], modulatory: [201, 168, 74],
};
const EDGE_ALPHA = { excitatory: 0.22, inhibitory: 0.5, modulatory: 0.45 }; // idle alpha per edge type

export class Canvas {
  constructor(container, renderer = null) {
    this.renderer = renderer; // NeuronRenderer (sprites); circles are the fallback
    this.container = container;
    this.canvas = container.querySelector('canvas') || document.createElement('canvas');
    if (!this.canvas.parentNode) container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.emptyEl = document.getElementById('empty-state');

    this.nodes = [];
    this.edges = [];
    this.neighbors = new Map(); // id -> Set(ids)
    this.sim = null;
    this.tree = null;
    this.treeDirty = true;

    this.t = { x: 0, y: 0, k: 1 };      // screen = graph * k + (x, y)
    this.zoomTarget = null;             // { k, sx, sy, gx, gy } for smooth wheel zoom
    this.hovered = null;
    this.hoverCb = () => {};
    this.clickCb = () => {};
    this.emptyClickCb = () => {};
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
  /** Called when empty canvas is clicked (not a drag, not a node). */
  onEmptyClick(cb) { this.emptyClickCb = cb || (() => {}); }

  /** Neighbour nodes of a node (for tooltips). */
  neighborsOf(node) {
    const ids = this.neighbors.get(node.id);
    return ids ? this.nodes.filter((n) => ids.has(n.id)) : [];
  }

  /** Centre the view on graph-space point (x, y). */
  panTo(x, y) {
    // Snap any in-flight zoom to its final scale so zoomTo() then panTo() lands on the target zoom.
    if (this.zoomTarget) { this.t.k = this.zoomTarget.k; this.zoomTarget = null; }
    this.t.x = this.w / 2 - x * this.t.k;
    this.t.y = this.h / 2 - y * this.t.k;
    this.dirty = true;
  }

  /** Show a load-failure message in place of the graph. */
  showError(message) {
    if (this.sim) this.sim.stop();
    this.nodes = []; this.edges = []; this.hovered = null;
    if (this.emptyEl) { this.emptyEl.hidden = false; this.emptyEl.textContent = message; }
    this.dirty = true;
  }

  /** Set zoom level (clamped), keeping the screen centre fixed. */
  zoomTo(level) {
    const k = clamp(level, MIN_ZOOM, MAX_ZOOM);
    const sx = this.w / 2, sy = this.h / 2;
    const [gx, gy] = this._toGraph(sx, sy);
    this.zoomTarget = { k, sx, sy, gx, gy };
    this.dirty = true;
  }

  loadGraph(graph) {
    if (this.sim) this.sim.stop();
    const nodes = (graph && graph.nodes) || [];
    const edges = (graph && graph.edges) || [];
    const ids = new Set(nodes.map((n) => n.id));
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
      n._deg = this.neighbors.get(n.id).size;
      n._inDeg = 0;
      n._color = (this.renderer && this.renderer.colorFor(n.neuronType)) || TYPE_COLORS[n.neuronType] || DEFAULT_COLOR;
    }
    for (const e of this.edges) {
      const t = nodes.find((n) => n.id === e.target);
      if (t) t._inDeg++;
    }
    if (this.renderer) this.renderer.setGraph(nodes);
    for (const n of nodes) {
      n._r = this.renderer ? this.renderer.sizeFor(n) * 0.45 : 6 + Math.min(n._deg, 12) * 0.6;
    }
    this.hovered = null;
    this.treeDirty = true;
    this._setEmpty(nodes.length === 0);
    if (nodes.length === 0) { this.sim = null; this.dirty = true; return; }

    this.sim = forceSimulation(nodes)
      .force('center', forceCenter(0, 0))
      .force('charge', forceManyBody().strength(-80))
      .force('link', forceLink(this.edges).id((d) => d.id).distance(100))
      .force('collide', forceCollide(30))
      .on('tick', () => { this.treeDirty = true; this.dirty = true; });
  }

  // ---- internals --------------------------------------------------------
  _setEmpty(on) {
    if (!this.emptyEl) return;
    this.emptyEl.hidden = !on;
    if (on) {
      this.emptyEl.textContent = '';
      EMPTY_TEXT.split('`').forEach((part, i) => {
        const el = i % 2 ? document.createElement('code') : document.createElement('span');
        el.textContent = part;
        this.emptyEl.appendChild(el);
      });
    }
  }

  /** Screen (container) coordinates of a node. */
  toScreen(node) { return [node.x * this.t.k + this.t.x, node.y * this.t.k + this.t.y]; }

  _toGraph(sx, sy) { return [(sx - this.t.x) / this.t.k, (sy - this.t.y) / this.t.k]; }

  _resize() {
    const r = this.container.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    this.dirty = true;
  }

  _bind() {
    const c = this.canvas;
    new ResizeObserver(() => this._resize()).observe(this.container);

    c.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.drag = { sx: e.clientX, sy: e.clientY, tx: this.t.x, ty: this.t.y, moved: false };
    });
    window.addEventListener('mousemove', (e) => {
      if (this.drag) {
        const dx = e.clientX - this.drag.sx, dy = e.clientY - this.drag.sy;
        if (!this.drag.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
          this.drag.moved = true;
          c.classList.add('grabbing');
          this._setHover(null);
        }
        if (this.drag.moved) {
          this.t.x = this.drag.tx + dx; this.t.y = this.drag.ty + dy;
          this.zoomTarget = null;
          this.dirty = true;
        }
        return;
      }
      if (e.target !== c) { this._setHover(null); return; }
      const p = this._mouse(e);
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
        if (n) this.clickCb(n); else this.emptyClickCb();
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
      const [gx, gy] = this._toGraph(p.x, p.y);
      this.zoomTarget = { k, sx: p.x, sy: p.y, gx, gy };
      this.dirty = true;
    }, { passive: false });
  }

  _mouse(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  _hit(sx, sy) {
    if (!this.nodes.length) return null;
    if (this.treeDirty || !this.tree) {
      this.tree = quadtree().x((d) => d.x).y((d) => d.y).addAll(this.nodes);
      this.treeDirty = false;
    }
    const [gx, gy] = this._toGraph(sx, sy);
    const maxR = 20 + 4 / this.t.k; // generous search radius; refined below
    const n = this.tree.find(gx, gy, maxR);
    if (!n) return null;
    return Math.hypot(n.x - gx, n.y - gy) <= n._r + 4 / this.t.k ? n : null;
  }

  _setHover(n) {
    if (n === this.hovered) return;
    this.hovered = n;
    this.canvas.classList.toggle('over-node', !!n);
    this.dirty = true;
    this.hoverCb(n);
  }

  _frame() {
    const z = this.zoomTarget;
    if (z) {
      this.t.k += (z.k - this.t.k) * 0.25;
      if (Math.abs(z.k - this.t.k) < 0.0005) { this.t.k = z.k; this.zoomTarget = null; }
      this.t.x = z.sx - z.gx * this.t.k; // keep the graph point under the cursor fixed
      this.t.y = z.sy - z.gy * this.t.k;
      this.dirty = true;
    }
    if (this.dirty) { this.dirty = false; this._render(); }
    requestAnimationFrame(() => this._frame());
  }

  _render() {
    const { ctx, t, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.nodes.length) return;
    ctx.setTransform(dpr * t.k, 0, 0, dpr * t.k, dpr * t.x, dpr * t.y);

    const hov = this.hovered;
    const near = hov ? this.neighbors.get(hov.id) : null;

    // edges
    ctx.lineWidth = 1 / t.k;
    for (const e of this.edges) {
      const s = e.source, d = e.target;
      if (typeof s !== 'object') continue; // links not resolved yet
      const lit = hov && (s === hov || d === hov);
      const rgb = EDGE_COLORS[e.type] || EDGE_COLORS.excitatory;
      const a = hov ? (lit ? 0.9 : 0.05) : (EDGE_ALPHA[e.type] ?? EDGE_ALPHA.excitatory);
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
      const px = 1 / t.k; // one screen pixel in graph units
      ctx.lineCap = e.type === 'modulatory' ? 'round' : 'butt';
      ctx.setLineDash(e.type === 'inhibitory' ? [6 * px, 4 * px] : e.type === 'modulatory' ? [0.1 * px, 4 * px] : []);
      const mx = (s.x + d.x) / 2, my = (s.y + d.y) / 2;
      const dx = d.x - s.x, dy = d.y - s.y;
      const off = (((e._i * 37) % 11) - 5) * 0.03; // small deterministic bow
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(mx - dy * off, my + dx * off, d.x, d.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';

    // nodes
    for (const n of this.nodes) {
      const isHov = n === hov;
      const dim = hov && !isHov && !near.has(n.id);
      ctx.globalAlpha = dim ? 0.25 : 1;
      if (this.renderer && this.renderer.drawNode(ctx, n, n.x, n.y, t.k, isHov)) continue;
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
    ctx.globalAlpha = 1;

    // labels (constant on-screen size, only when zoomed in enough)
    if (t.k >= 0.7) {
      const fs = 12 / t.k;
      ctx.font = `${fs}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const n of this.nodes) {
        const isHov = n === hov;
        const dim = hov && !isHov && !near.has(n.id);
        ctx.fillStyle = dim ? 'rgba(214,219,228,0.2)' : 'rgba(214,219,228,0.85)';
        ctx.fillText(n.title || n.id, n.x, n.y + n._r + 3 / t.k);
      }
    }
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
