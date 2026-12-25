# Task 5 report
Status: DONE_WITH_CONCERNS
- neurons.js: NeuronRenderer (loadSprites parses 21 SVGs via DOMParser/Path2D into offscreen canvases 32/64/128px; drawNode picks size by zoom <0.5/<=1.5/>1.5; glow on hover; scaling purkinje=inDegree, pyramidal=betweenness, others=degree).
- tooltip.js: Tooltip show/move/hide, dual layer + hint, built with textContent (no innerHTML).
- canvas.js: constructor(container, renderer); sprites replace circles (circle fallback); edges: inhibitory dashed red, modulatory dotted, excitatory solid dim white; neighborsOf(); n._r derived from sprite size; collide 20->30.
- app.js: loads sprites+types+graph in parallel; tooltip wired to hover.
- Test: headless chromium screenshots of 10-node graph at zoom 1 and 2 (hover simulated with injected metrics); sprites, edge styles, tooltip verified visually.
Concerns: test graph.json has no metrics/lastModified, so degree is derived client-side and tooltip stat rows only show when data exists; real-mouse hover not tested (synthetic events); tooltip may cover hovered node.

## Fix round
- app.js: sprite load failure caught separately (logged, circle fallback; graph still renders; tooltip.load already internally non-fatal).
- tooltip.js: neighbor list capped at 8 plus "+N more"; tooltip max-height 100vh-8px with overflow-y auto.
- Verified syntax only (node --check); not re-run in browser.
