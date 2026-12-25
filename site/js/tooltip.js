// Dual-layer hover tooltip: neuroscience (what the cell is) + graph stats (what the note is).

export class Tooltip {
  constructor(el) {
    this.el = el;
    this.types = {};
    this.visible = false;
  }

  async load(url = 'data/neuron-types.json') {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.types = await res.json();
    } catch (err) {
      console.error('Tooltip: could not load neuron-types.json', err);
    }
  }

  /** neighbors: optional array of {title, neuronType} nodes connected to `node`. */
  show(node, screenX, screenY, neighbors = []) {
    const t = this.types[node.neuronType] || {};
    const el = this.el;
    el.replaceChildren();

    // --- neuroscience layer
    const neuro = div('tt-neuro');
    neuro.append(div('tt-title', t.name || node.neuronType || 'Unknown cell'));
    if (t.description) neuro.append(div('tt-desc', t.description));
    for (const [label, v] of [['Layer', t.layer], ['Neurotransmitter', t.neurotransmitter],
      ['Firing', t.firingPattern], ['Synaptic inputs', t.synapticInputs]]) {
      if (v) neuro.append(row(label, v));
    }
    if (node.classificationReason) neuro.append(div('tt-reason', node.classificationReason));
    el.append(neuro);

    // --- graph stats layer
    const g = div('tt-graph');
    g.style.borderTop = '1px solid var(--border)';
    g.style.marginTop = '6px'; g.style.paddingTop = '6px';
    g.append(div('tt-note', node.title || node.id));
    if (node.tags && node.tags.length) g.append(div('tt-type', node.tags.map((x) => '#' + x).join(' ')));
    const mod = node.lastModified || node.modified || node.updated;
    if (mod) g.append(row('Modified', mod));
    const m = node.metrics;
    if (m) {
      g.append(row('In / out degree', `${m.inDegree ?? 0} / ${m.outDegree ?? 0}`));
      if (m.betweenness != null) g.append(row('Betweenness', fmt(m.betweenness)));
      if (m.clustering != null) g.append(row('Clustering', fmt(m.clustering)));
      if (m.fanRatio != null) g.append(row('Fan ratio', fmt(m.fanRatio)));
      if (m.rank != null) g.append(row('Rank', String(m.rank)));
    }
    if (neighbors.length) {
      const list = div('tt-links');
      list.style.marginTop = '4px';
      const MAX_LINKS = 8;
      for (const nb of neighbors.slice(0, MAX_LINKS)) {
        const line = div('tt-link');
        const dot = document.createElement('span');
        dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${nb._color || (this.types[nb.neuronType] || {}).color || '#9a9a9a'}`;
        line.append(dot, document.createTextNode(nb.title || nb.id));
        list.append(line);
      }
      if (neighbors.length > MAX_LINKS) {
        const more = div('tt-more', `+${neighbors.length - MAX_LINKS} more`);
        more.style.cssText = 'color:var(--muted);font-size:11px;margin-top:2px';
        list.append(more);
      }
      g.append(list);
    }
    el.append(g);

    const hint = div('tt-hint', 'click to open \u00b7 scroll to zoom');
    hint.style.cssText = 'color:var(--muted);font-size:11px;margin-top:6px';
    el.append(hint);

    el.style.maxWidth = '300px';
    el.style.maxHeight = 'calc(100vh - 8px)';
    el.style.overflowY = 'auto';
    el.hidden = false;
    this.visible = true;
    this.move(screenX, screenY);
  }

  /** Reposition near the cursor: 15px right/below, flipped when it would leave the viewport. */
  move(x, y) {
    if (!this.visible) return;
    const el = this.el, off = 15;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = x + off, top = y + off;
    if (left + w > window.innerWidth - 4) left = x - off - w;
    if (top + h > window.innerHeight - 4) top = y - off - h;
    el.style.left = Math.max(4, left) + 'px';
    el.style.top = Math.max(4, top) + 'px';
  }

  hide() {
    this.visible = false;
    this.el.hidden = true;
    this.el.replaceChildren();
  }
}

function div(cls, text) {
  const d = document.createElement('div');
  d.className = cls;
  if (text != null) d.textContent = text;
  return d;
}
function row(label, value) {
  const r = div('tt-row');
  r.style.cssText = 'font-size:12px;margin-top:2px';
  const l = document.createElement('span');
  l.style.color = 'var(--muted)';
  l.textContent = label + ': ';
  r.append(l, document.createTextNode(value));
  return r;
}
function fmt(v) { return typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(3)) : String(v); }
