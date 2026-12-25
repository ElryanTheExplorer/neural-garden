import { Canvas } from './canvas.js';
import { NeuronRenderer } from './neurons.js';
import { Tooltip } from './tooltip.js';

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
  // Placeholder handler; Tasks 6-7 replace this.
  canvas.onNodeClick((node) => console.log('click', node.id, node.title));
  window.garden = canvas; // debugging handle
}
main();
