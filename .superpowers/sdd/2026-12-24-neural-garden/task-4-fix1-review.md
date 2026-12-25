# Re-Review Package — Task 4 Fix Round 1

## Commits
73700b0 fix: panTo preserves zoomTo target; distinct error message on load failure

## Stat
 site/js/app.js    |  3 ++-
 site/js/canvas.js | 11 ++++++++++-
 2 files changed, 12 insertions(+), 2 deletions(-)

## Full Diff
diff --git a/site/js/app.js b/site/js/app.js
index 72d3efd..7837b5b 100644
--- a/site/js/app.js
+++ b/site/js/app.js
@@ -3,19 +3,20 @@ import { Canvas } from './canvas.js';
 async function main() {
   const container = document.getElementById('garden-container');
   const canvas = new Canvas(container);
   let graph;
   try {
     const res = await fetch('data/graph.json');
     if (!res.ok) throw new Error(`HTTP ${res.status}`);
     graph = await res.json();
   } catch (err) {
     console.error('Failed to load data/graph.json:', err);
-    graph = { nodes: [], edges: [] };
+    canvas.showError('Could not load graph data.');
+    return;
   }
   canvas.loadGraph(graph);
   // Placeholder handlers; Tasks 5-7 replace these.
   canvas.onNodeHover((node) => { if (node) console.debug('hover', node.title); });
   canvas.onNodeClick((node) => console.log('click', node.id, node.title));
   window.garden = canvas; // debugging handle
 }
 main();
diff --git a/site/js/canvas.js b/site/js/canvas.js
index 45fd514..68ac180 100644
--- a/site/js/canvas.js
+++ b/site/js/canvas.js
@@ -45,23 +45,32 @@ export class Canvas {
     this.t.x = this.w / 2; this.t.y = this.h / 2; // graph origin at screen center
     requestAnimationFrame(() => this._frame());
   }
 
   // ---- public API -------------------------------------------------------
   onNodeHover(cb) { this.hoverCb = cb || (() => {}); }
   onNodeClick(cb) { this.clickCb = cb || (() => {}); }
 
   /** Centre the view on graph-space point (x, y). */
   panTo(x, y) {
+    // Snap any in-flight zoom to its final scale so zoomTo() then panTo() lands on the target zoom.
+    if (this.zoomTarget) { this.t.k = this.zoomTarget.k; this.zoomTarget = null; }
     this.t.x = this.w / 2 - x * this.t.k;
     this.t.y = this.h / 2 - y * this.t.k;
-    this.zoomTarget = null;
+    this.dirty = true;
+  }
+
+  /** Show a load-failure message in place of the graph. */
+  showError(message) {
+    if (this.sim) this.sim.stop();
+    this.nodes = []; this.edges = []; this.hovered = null;
+    if (this.emptyEl) { this.emptyEl.hidden = false; this.emptyEl.textContent = message; }
     this.dirty = true;
   }
 
   /** Set zoom level (clamped), keeping the screen centre fixed. */
   zoomTo(level) {
     const k = clamp(level, MIN_ZOOM, MAX_ZOOM);
     const sx = this.w / 2, sy = this.h / 2;
     const [gx, gy] = this._toGraph(sx, sy);
     this.zoomTarget = { k, sx, sy, gx, gy };
     this.dirty = true;
