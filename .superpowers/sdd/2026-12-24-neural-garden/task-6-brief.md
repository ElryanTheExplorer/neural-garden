### Task 6: Frontend — Content Panels

**Files:**
- Create: `site/js/panels.js`
- Create: `site/js/markdown.js`
- Modify: `site/js/app.js` (wire click handler)

**Interfaces:**
- Consumes: `Canvas.onNodeClick` from Task 4, `graph.json` node data
- Produces: `PanelManager` class with `openPanel(node, anchorX, anchorY) -> Panel`, `closePanel(panelId)`, `closeAll()`, `getOpenPanels() -> Panel[]`. Each `Panel` has `{id, nodeId, element, anchorX, anchorY}`.

- [ ] **Step 1: Implement markdown.js**

`renderMarkdown(text: string, onLinkClick: (slug) => void) -> HTMLElement`:
Minimal markdown renderer — no library. Handle:
- `# ## ###` headings → `<h1-h3>`
- `**bold**` → `<strong>`, `*italic*` → `<em>`
- `[[wikilink]]` and `[[wikilink|alias]]` → `<a>` with click handler calling `onLinkClick(slug)`
- `[text](url)` → `<a href="url" target="_blank">`
- Paragraphs (double newline)
- `- item` → `<ul><li>`
- Inline `code` → `<code>`

Strip any remaining `![[embed]]` syntax to plain text.

- [ ] **Step 2: Implement panels.js**

`PanelManager` class:
- **`openPanel(node, anchorX, anchorY)`:** Create a floating `<div>` with three columns:
  - **Left (neighbourhood):** Mini SVG showing this node's immediate connections (just colored dots and lines, 120×100px). List connected node names as clickable links.
  - **Center (content):** Tag breadcrumb at top. Title (Georgia serif). Body rendered via `renderMarkdown()`, with wikilink clicks calling `openPanel()` for the linked node. Max-height with overflow-y scroll.
  - **Right (sources):** External links from the note listed under "Sources". Backlinks (nodes that link TO this one) under "Cited In".
  - **Close button (×):** Top right.
- **Panel positioning:** Place panel 30px right of anchor point. If it would overflow viewport, place left instead. If multiple panels open, offset vertically to avoid overlap (simple: each new panel 40px below the last).
- **Tether line:** Draw a dashed line from the anchor node position to the panel edge (via a small absolutely-positioned `<canvas>` or SVG overlay).
- **`closePanel(id)`:** Remove element, remove from tracking.
- **Canvas click on empty space:** Call `closeAll()`.

- [ ] **Step 3: Wire panels into app.js**

Replace console.log click handler. On node click: `panelManager.openPanel(node, screenX, screenY)`. On wikilink click inside a panel: look up target node in graph, `openPanel(targetNode, currentPanel.anchorX + 300, currentPanel.anchorY)`.

- [ ] **Step 4: Test manually**

Open site. Click a node — panel opens with three columns. Click a wikilink in the panel — second panel opens, tethered. Close button works. Click empty canvas — all panels close. Scroll works in long content. Multiple panels visible simultaneously.

- [ ] **Step 5: Commit**

```bash
git add site/js/panels.js site/js/markdown.js
git commit -m "feat: floating content panels with three-column layout and wikilink navigation"
```

---

