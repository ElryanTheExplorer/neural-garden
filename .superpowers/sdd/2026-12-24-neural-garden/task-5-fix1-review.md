# Re-Review Package — Task 5 Fix Round 1

## Commits
8137c70 fix: non-fatal sprite load failure; cap tooltip neighbor list

## Stat
 site/js/app.js     |  4 +++-
 site/js/tooltip.js | 10 +++++++++-
 2 files changed, 12 insertions(+), 2 deletions(-)

## Full Diff
diff --git a/site/js/app.js b/site/js/app.js
index eeaba96..79cbcc0 100644
--- a/site/js/app.js
+++ b/site/js/app.js
@@ -9,21 +9,23 @@ async function main() {
   let mouse = { x: 0, y: 0 };
   window.addEventListener('mousemove', (e) => {
     mouse = { x: e.clientX, y: e.clientY };
     tooltip.move(mouse.x, mouse.y);
   });
 
   const renderer = new NeuronRenderer();
   const canvas = new Canvas(container, renderer);
   let graph;
   try {
-    const [res] = await Promise.all([fetch('data/graph.json'), renderer.loadSprites(), tooltip.load()]);
+    // Sprite/type-info failures are non-fatal: the canvas falls back to circles.
+    const sprites = renderer.loadSprites().catch((err) => console.error('Sprite load failed; using circles:', err));
+    const [res] = await Promise.all([fetch('data/graph.json'), sprites, tooltip.load()]);
     if (!res.ok) throw new Error(`HTTP ${res.status}`);
     graph = await res.json();
   } catch (err) {
     console.error('Failed to load garden data:', err);
     canvas.showError('Could not load graph data.');
     return;
   }
   canvas.loadGraph(graph);
   canvas.onNodeHover((node) => {
     if (node) tooltip.show(node, mouse.x, mouse.y, canvas.neighborsOf(node));
diff --git a/site/js/tooltip.js b/site/js/tooltip.js
index 9ec9975..58ecf04 100644
--- a/site/js/tooltip.js
+++ b/site/js/tooltip.js
@@ -46,36 +46,44 @@ export class Tooltip {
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
-      for (const nb of neighbors) {
+      const MAX_LINKS = 8;
+      for (const nb of neighbors.slice(0, MAX_LINKS)) {
         const line = div('tt-link');
         const dot = document.createElement('span');
         dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${nb._color || (this.types[nb.neuronType] || {}).color || '#9a9a9a'}`;
         line.append(dot, document.createTextNode(nb.title || nb.id));
         list.append(line);
       }
+      if (neighbors.length > MAX_LINKS) {
+        const more = div('tt-more', `+${neighbors.length - MAX_LINKS} more`);
+        more.style.cssText = 'color:var(--muted);font-size:11px;margin-top:2px';
+        list.append(more);
+      }
       g.append(list);
     }
     el.append(g);
 
     const hint = div('tt-hint', 'click to open \u00b7 scroll to zoom');
     hint.style.cssText = 'color:var(--muted);font-size:11px;margin-top:6px';
     el.append(hint);
 
     el.style.maxWidth = '300px';
+    el.style.maxHeight = 'calc(100vh - 8px)';
+    el.style.overflowY = 'auto';
     el.hidden = false;
     this.visible = true;
     this.move(screenX, screenY);
   }
 
   /** Reposition near the cursor: 15px right/below, flipped when it would leave the viewport. */
   move(x, y) {
     if (!this.visible) return;
     const el = this.el, off = 15;
     const w = el.offsetWidth, h = el.offsetHeight;
