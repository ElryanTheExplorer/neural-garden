import { Canvas } from './canvas.js';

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
    canvas.showError('Could not load graph data.');
    return;
  }
  canvas.loadGraph(graph);
  // Placeholder handlers; Tasks 5-7 replace these.
  canvas.onNodeHover((node) => { if (node) console.debug('hover', node.title); });
  canvas.onNodeClick((node) => console.log('click', node.id, node.title));
  window.garden = canvas; // debugging handle
}
main();
