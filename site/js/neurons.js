// NeuronRenderer: loads the 7 neuron-type SVG sprites (3 detail levels each),
// rasterises them once to offscreen canvases, and draws them for graph nodes.

export const NEURON_TYPES = ['pyramidal', 'purkinje', 'stellate', 'basket', 'sensory', 'motor', 'granule'];
const LEVELS = [
  { key: 'small', suffix: '-small', px: 32 },
  { key: 'mid', suffix: '-mid', px: 64 },
  { key: 'full', suffix: '', px: 128 },
];
const BASE_SIZE = 36;       // graph-space px of a sprite at scale factor 1
const MIN_FACTOR = 0.6;
const MAX_FACTOR = 1.6;

export class NeuronRenderer {
  constructor(base = 'sprites/') {
    this.base = base;
    this.sprites = {};      // type -> { small, mid, full } offscreen canvases
    this.colors = {};       // type -> stroke color parsed from the SVG
    this.ready = false;
    this.max = { inDegree: 1, betweenness: 1, degree: 1 };
  }

  async loadSprites() {
    const jobs = [];
    for (const type of NEURON_TYPES) {
      this.sprites[type] = {};
      for (const lv of LEVELS) {
        jobs.push(this._loadOne(type, lv));
      }
    }
    await Promise.all(jobs);
    this.ready = true;
  }

  async _loadOne(type, lv) {
    const res = await fetch(`${this.base}${type}${lv.suffix}.svg`);
    if (!res.ok) throw new Error(`sprite ${type}${lv.suffix}: HTTP ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.querySelector('parsererror') || svg.nodeName !== 'svg') {
      throw new Error(`sprite ${type}${lv.suffix}: invalid SVG`);
    }
    const vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(Number);
    const rootStroke = svg.getAttribute('stroke') || '#9a9a9a';
    if (lv.key === 'full') this.colors[type] = rootStroke;
    const c = document.createElement('canvas');
    c.width = c.height = lv.px;
    const g = c.getContext('2d');
    g.scale(lv.px / vb[2], lv.px / vb[3]);
    g.translate(-vb[0], -vb[1]);
    g.lineCap = svg.getAttribute('stroke-linecap') || 'round';
    g.lineJoin = svg.getAttribute('stroke-linejoin') || 'round';
    for (const p of svg.querySelectorAll('path')) {
      const path = new Path2D(p.getAttribute('d'));
      const fill = p.getAttribute('fill') || svg.getAttribute('fill') || 'none';
      const stroke = p.getAttribute('stroke') || rootStroke;
      if (fill !== 'none') { g.fillStyle = fill === 'currentColor' ? rootStroke : fill; g.fill(path); }
      if (stroke !== 'none') {
        g.strokeStyle = stroke;
        g.lineWidth = parseFloat(p.getAttribute('stroke-width') || svg.getAttribute('stroke-width') || '1');
        g.stroke(path);
      }
    }
    this.sprites[type][lv.key] = c;
  }

  /** Compute max in-degree / betweenness / degree across nodes for relative scaling. */
  setGraph(nodes) {
    const m = { inDegree: 1, betweenness: 1, degree: 1 };
    for (const n of nodes) {
      m.inDegree = Math.max(m.inDegree, inDeg(n));
      m.betweenness = Math.max(m.betweenness, n.metrics?.betweenness ?? 0);
      m.degree = Math.max(m.degree, totalDeg(n));
    }
    this.max = m;
  }

  /** Sprite edge length in graph units for a node (Purkinje: inDegree, Pyramidal: betweenness, others: degree). */
  sizeFor(node) {
    let t;
    if (node.neuronType === 'purkinje') t = inDeg(node) / this.max.inDegree;
    else if (node.neuronType === 'pyramidal') {
      t = (node.metrics?.betweenness ?? 0) / this.max.betweenness;
      if (!node.metrics) t = totalDeg(node) / this.max.degree; // no metrics: fall back to degree
    } else t = totalDeg(node) / this.max.degree;
    return BASE_SIZE * (MIN_FACTOR + (MAX_FACTOR - MIN_FACTOR) * clamp01(t));
  }

  colorFor(type) { return this.colors[type]; }

  /**
   * Draw a node's sprite centred at (x, y) in the current (graph-space) transform.
   * scale = current zoom; hovered adds a glow in the type colour.
   */
  drawNode(ctx, node, x, y, scale, hovered = false) {
    const set = this.sprites[node.neuronType];
    if (!this.ready || !set) return false;
    const sprite = scale < 0.5 ? set.small : scale <= 1.5 ? set.mid : set.full;
    const size = this.sizeFor(node) * (hovered ? 1.15 : 1);
    ctx.save();
    if (hovered) {
      ctx.shadowColor = this.colors[node.neuronType] || '#fff';
      // shadowBlur is in device pixels, unaffected by the transform
      ctx.shadowBlur = 8 * (ctx.getTransform().a / scale);
    }
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    ctx.restore();
    return true;
  }
}

function inDeg(n) { return n.metrics?.inDegree ?? n._inDeg ?? 0; }
function totalDeg(n) {
  return n.metrics ? (n.metrics.inDegree ?? 0) + (n.metrics.outDegree ?? 0) : (n._deg ?? 0);
}
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
