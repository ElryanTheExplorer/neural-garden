import { Canvas } from './canvas.js';
import { NeuronRenderer } from './neurons.js';
import { Tooltip } from './tooltip.js';
import { PanelManager } from './panels.js';
import { Trail } from './trail.js';

async function main() {
  const container = document.getElementById('garden-container');
  const tooltip = new Tooltip(document.getElementById('tooltip'));
  // Registered before Canvas so mouse coords are current when the hover callback fires.
  let mouse = { x: 0, y: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse = { x: e.clientX, y: e.clientY };
    tooltip.move(mouse.x, mouse.y);
  });

  const renderer = new NeuronRenderer();
  const canvas = new Canvas(container, renderer);
  let graph;
  try {
    // Sprite/type-info failures are non-fatal: the canvas falls back to circles.
    const sprites = renderer.loadSprites().catch((err) => console.error('Sprite load failed; using circles:', err));
    const [res] = await Promise.all([fetch('data/graph.json'), sprites, tooltip.load()]);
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
    else tooltip.hide();
  });
  const colorFor = (n) => n._color;
  const trail = new Trail(document.getElementById('trail'), { colorFor });
  const panels = new PanelManager(document.getElementById('panels'), {
    graph: { nodes: canvas.nodes, edges: canvas.edges },
    colorFor,
    // Wikilink open: continue the branch if drilling from its tail, else fork from the source panel's node.
    // Direct canvas click (no source): new root-level entry.
    onOpen: (node, { fromNodeId }) => {
      const from = fromNodeId && panels.byId.get(fromNodeId);
      if (!from) trail.branch(null, node);
      else if (trail.current && trail.current.node.id === from.id) trail.push(node);
      else trail.branch(from, node);
    },
    onClose: (nodeId) => trail.remove(nodeId), // panels close in any order, so remove by node rather than pop()
    onCloseAll: () => trail.clear(),
  });
  trail.onTrailClick((node) => {
    tooltip.hide();
    canvas.panTo(node.x, node.y);
    const [sx, sy] = canvas.toScreen(node);
    panels.openPanel(node, sx, sy); // no-op (bring to front) if already open
  });
  canvas.onNodeClick((node) => {
    tooltip.hide();
    const [sx, sy] = canvas.toScreen(node);
    panels.openPanel(node, sx, sy);
  });
  canvas.onEmptyClick(() => panels.closeAll());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') panels.closeAll(); });
  window.panels = panels; // debugging handle
  window.trail = trail; // debugging handle
  window.garden = canvas; // debugging handle
}
main();
