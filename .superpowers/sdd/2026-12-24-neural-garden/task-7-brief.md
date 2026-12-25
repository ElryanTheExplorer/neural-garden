### Task 7: Frontend — Thread Trail

**Files:**
- Create: `site/js/trail.js`
- Modify: `site/js/app.js` (wire trail to panel open/close)

**Interfaces:**
- Consumes: `PanelManager.openPanel` / `closePanel` events, `neuron-types.json` for colors
- Produces: `Trail` class with `push(node)`, `branch(parentNode, childNode)`, `pop()`, `clear()`, `onTrailClick(callback: (node) => void)`.

- [ ] **Step 1: Implement trail.js**

`Trail` class:
- Maintains a tree of visited nodes (not just a linear stack — supports branching).
- **`push(node)`:** Add node to current branch. Render: colored dot (node's neuron type color) + node title. Arrow separator between dots.
- **`branch(parent, child)`:** Fork from parent. Show branch indicator (indented line below parent dot).
- **`pop()`:** Remove last node from current branch.
- **`clear()`:** Reset trail.
- **Render:** Bottom bar, fixed position, horizontal scroll if trail exceeds viewport width. Each dot is clickable → fires `onTrailClick` which pans canvas to that node and re-opens its panel.
- **Depth indicator:** Right side shows `[depth: N]`.
- **Active branch highlighting:** Current branch dots at full opacity, other branches at 0.4.

- [ ] **Step 2: Wire trail into app.js**

On `panelManager.openPanel`: `trail.push(node)`. If opening from a wikilink inside a panel, detect if it's a continuation (same branch) or a new branch (from a different panel than the last pushed). On `closePanel`: `trail.pop()`. On `closeAll`: `trail.clear()`. On trail dot click: `canvas.panTo(node.x, node.y)` and re-open that panel.

- [ ] **Step 3: Test manually**

Open site. Click node A → trail shows `● A`. Click wikilink to B → trail shows `● A › ● B [depth: 1]`. Click wikilink to C → `● A › ● B › ● C [depth: 2]`. Go back and click a different link from A → branch appears. Click trail dot → canvas pans to that node.

- [ ] **Step 4: Commit**

```bash
git add site/js/trail.js
git commit -m "feat: thread trail with branching and snap-to-node"
```

---

