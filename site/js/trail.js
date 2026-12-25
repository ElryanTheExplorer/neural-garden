// Thread trail: bottom bar tracking visited nodes as a tree. DOM building only (no innerHTML).

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class Trail {
  /** root: #trail element. opts: { colorFor(node) } */
  constructor(root, { colorFor } = {}) {
    this.root = root;
    this.colorFor = colorFor || ((n) => n._color || '#9a9a9a');
    this.roots = [];     // top-level entries {node, parent, children}
    this.current = null; // tail of the active branch
    this.clickCb = null;
    this.render();
  }

  onTrailClick(cb) { this.clickCb = cb; }

  _find(nodeId) {
    const walk = (list) => {
      for (const e of list) {
        if (e.node.id === nodeId) return e;
        const f = walk(e.children);
        if (f) return f;
      }
      return null;
    };
    return walk(this.roots);
  }

  _add(parent, node) {
    const entry = { node, parent, children: [] };
    (parent ? parent.children : this.roots).push(entry);
    this.current = entry;
    this.render();
    return entry;
  }

  /** Add node to the current branch (as child of the current tail, or a new root). */
  push(node) {
    if (this._find(node.id)) { this.setActive(node.id); return; }
    this._add(this.current, node);
  }

  /** Fork from parentNode. A null parent (or one not in the trail) starts a new root-level branch. */
  branch(parentNode, childNode) {
    if (this._find(childNode.id)) { this.setActive(childNode.id); return; }
    this._add(parentNode ? this._find(parentNode.id) : null, childNode);
  }

  /** Remove the tail of the current branch. */
  pop() {
    if (this.current) this.remove(this.current.node.id);
  }

  /** Remove a specific node; its children are re-attached to its parent. */
  remove(nodeId) {
    const e = this._find(nodeId);
    if (!e) return;
    const list = e.parent ? e.parent.children : this.roots;
    const i = list.indexOf(e);
    for (const c of e.children) c.parent = e.parent;
    list.splice(i, 1, ...e.children);
    if (this.current === e) {
      let c = e.parent || e.children[e.children.length - 1] || this.roots[this.roots.length - 1] || null;
      while (c && c.children.length) c = c.children[c.children.length - 1]; // settle on the latest leaf
      this.current = c;
    }
    this.render();
  }

  clear() {
    this.roots = [];
    this.current = null;
    this.render();
  }

  setActive(nodeId) {
    const e = this._find(nodeId);
    if (e) { this.current = e; this.render(); }
  }

  /** Path from top-level entry down to the active tail. */
  _activePath() {
    const path = [];
    for (let e = this.current; e; e = e.parent) path.unshift(e);
    return path;
  }

  render() {
    this.root.replaceChildren();
    if (!this.roots.length) return;
    const active = new Set(this._activePath());
    const rows = el('div', 'trail-rows');
    for (const r of this.roots) this._renderChain(r, 0, rows, active);
    const depth = Math.max(0, this._activePath().length - 1);
    this.root.append(rows, el('div', 'trail-depth', `[depth: ${depth}]`));
    const cur = this.root.querySelector('.trail-dot.current');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // One row follows the first-child chain; additional children get indented rows below the parent.
  _renderChain(entry, indent, container, active) {
    const row = el('div', 'trail-row');
    if (indent) {
      row.style.paddingLeft = (indent * 18) + 'px';
      row.append(el('span', 'trail-fork', '\u2514'));
    }
    const forks = [];
    for (let e = entry; e; e = e.children[0]) {
      if (e !== entry) row.append(el('span', 'trail-arrow', '\u203a'));
      row.append(this._dot(e, active));
      for (let i = 1; i < e.children.length; i++) forks.push(e.children[i]);
    }
    container.append(row);
    for (const f of forks) this._renderChain(f, indent + 1, container, active);
  }

  _dot(entry, active) {
    const btn = el('button', 'trail-dot');
    btn.type = 'button';
    if (!active.has(entry)) btn.classList.add('dim');
    if (entry === this.current) btn.classList.add('current');
    const title = entry.node.title || entry.node.id;
    btn.title = title;
    const dot = el('span', 'trail-bullet');
    dot.style.background = this.colorFor(entry.node);
    btn.append(dot, el('span', 'trail-label', title));
    btn.addEventListener('click', () => {
      this.setActive(entry.node.id);
      if (this.clickCb) this.clickCb(entry.node);
    });
    return btn;
  }
}
