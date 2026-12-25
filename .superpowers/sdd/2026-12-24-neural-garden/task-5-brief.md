### Task 5: Frontend — Neuron Sprite Rendering and Hover Tooltip

**Files:**
- Create: `site/js/neurons.js`
- Create: `site/js/tooltip.js`
- Modify: `site/js/canvas.js` (replace circle rendering with sprite rendering)

**Interfaces:**
- Consumes: SVG sprites from `site/sprites/`, `neuron-types.json` from `site/data/`, `Canvas.onNodeHover` from Task 4
- Produces: `NeuronRenderer` class with `loadSprites() -> Promise`, `drawNode(ctx, node, x, y, scale)`. `Tooltip` class with `show(node, screenX, screenY)`, `hide()`.

- [ ] **Step 1: Implement neurons.js**

`NeuronRenderer` class:
- **`loadSprites()`:** Fetch all 7 SVG sprite files. For each, parse SVG path data. Create offscreen canvases at 3 sizes (small/mid/full). Render SVG paths onto offscreen canvases using `Path2D` with the type's color. Cache as `ImageBitmap` or offscreen canvas refs.
- **`drawNode(ctx, node, x, y, scale)`:** Pick sprite size based on zoom level (small < 0.5, mid 0.5-1.5, full > 1.5). Draw cached sprite centered at (x, y). Scale sprite size by a node metric: Purkinje scales by `inDegree/maxInDegree`, Pyramidal scales by `betweenness`, others scale by total degree. Apply glow filter at hover (save/restore, shadowColor = type color, shadowBlur = 8).

- [ ] **Step 2: Wire sprites into canvas.js**

Replace the circle-drawing code in the render loop with `neuronRenderer.drawNode()`. Load sprites before first render (`await neuronRenderer.loadSprites()`). Edge rendering: use type-specific colors and dash patterns (inhibitory = dashed red, modulatory = dotted, excitatory = solid dim white).

- [ ] **Step 3: Implement tooltip.js**

`Tooltip` class:
- **`show(node, screenX, screenY)`:** Position the tooltip div near the cursor (offset 15px right, flip if near edge). Populate two sections:
  - **Neuroscience layer:** Cell name, description, layer, neurotransmitter, firing pattern, synaptic inputs (from `neuron-types.json`). Plus `classificationReason` from the node.
  - **Graph stats layer:** Title, tags, last modified, in/out degree, betweenness, clustering, fan ratio, rank. Connected node names with colored dots.
  - **Hint:** "click to open · scroll to zoom"
- **`hide()`:** Set display none, clear content.

- [ ] **Step 4: Wire tooltip into app.js**

Replace the console.log hover handler with `tooltip.show(node, e.clientX, e.clientY)` / `tooltip.hide()`.

- [ ] **Step 5: Test manually**

Open site with the 10-node test graph. Verify: each node renders as its neuron type sprite (not circles). Hover shows tooltip with both layers. Sprites scale with zoom. Edge colors differ by type.

- [ ] **Step 6: Commit**

```bash
git add site/js/neurons.js site/js/tooltip.js
git commit -m "feat: neuron sprite rendering and dual-layer hover tooltips"
```

---

