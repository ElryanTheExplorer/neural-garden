### Task 4: Frontend — Canvas, Force Layout, and Pan/Zoom

**Files:**
- Create: `site/index.html`
- Create: `site/css/garden.css`
- Create: `site/js/app.js`
- Create: `site/js/canvas.js`
- Vendor: `site/vendor/d3-force.min.js`

**Interfaces:**
- Consumes: `data/graph.json` (fetched at load)
- Produces: `Canvas` class exported from `canvas.js` with: `constructor(container: HTMLElement)`, `loadGraph(graph: object)`, `onNodeHover(callback: (node|null) => void)`, `onNodeClick(callback: (node) => void)`, `panTo(x, y)`, `zoomTo(level)`. `app.js` wires everything.

- [ ] **Step 1: Vendor d3-force**

Download d3-force ESM bundle (d3-force + d3-quadtree + d3-dispatch + d3-timer, ~35KB minified) into `site/vendor/d3-force.min.js`.

- [ ] **Step 2: Create index.html**

Minimal HTML shell: `<canvas id="garden">`, `<div id="tooltip">`, `<div id="panels">`, `<div id="trail">`, `<div id="empty-state">`. Load CSS and JS as ES modules. Dark background (`#0a0e14`).

- [ ] **Step 3: Create garden.css**

Dark theme. Canvas fills viewport. Tooltip, panel, and trail styles (from brainstorming mockups). Font: Georgia for headings, system sans for body. Colors from neuron-types.json palette.

- [ ] **Step 4: Implement canvas.js**

`Canvas` class:
- **Constructor:** Create `<canvas>`, set up 2D context, initialize transform matrix (pan x/y, zoom scale), set up requestAnimationFrame render loop.
- **`loadGraph(graph)`:** Initialize d3-force simulation with `forceCenter`, `forceManyBody` (charge -80), `forceLink` (distance 100), `forceCollide` (radius 20). Tick handler updates node positions.
- **Pan:** mousedown on empty space → track drag → update transform. Cursor: `grab`/`grabbing`.
- **Zoom:** wheel event → scale transform around mouse position. Clamp to [0.1, 4.0]. Smooth with `requestAnimationFrame`.
- **Hit testing:** On mousemove, transform mouse coords to graph space, check distance to each node (use quadtree from d3 for performance). Fire `onNodeHover(node)` or `onNodeHover(null)`.
- **Click:** On mousedown+mouseup without drag, if over a node, fire `onNodeClick(node)`.
- **Render loop:** Clear canvas. Draw edges as curves (quadratic bezier with slight offset). Draw nodes as colored circles (placeholder — Task 5 replaces with sprites). Node radius scales with zoom level. Label text below node at sufficient zoom.
- **Empty state:** If graph has 0 nodes, render centered text: "No notes tagged for this garden yet. Add `Sites: [elryan]` to your vault notes."

- [ ] **Step 5: Implement app.js**

Fetch `data/graph.json`. Instantiate `Canvas`. Call `loadGraph`. Wire placeholder hover/click handlers (console.log for now — Tasks 5-7 replace them).

- [ ] **Step 6: Test manually**

Create a test `data/graph.json` with 10 nodes and 15 edges (use the fixture data from Task 2). Open `site/index.html` via a local server (`python -m http.server 8080`). Verify: nodes render, force layout stabilizes, pan/zoom works, hover highlights nodes, click logs to console, empty state shows when graph.json has 0 nodes.

- [ ] **Step 7: Commit**

```bash
git add site/
git commit -m "feat: canvas with d3-force layout, pan/zoom, and hit testing"
```

---

