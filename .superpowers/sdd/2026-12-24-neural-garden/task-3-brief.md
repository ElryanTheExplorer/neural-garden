### Task 3: Neuron Morphology Sprites

**Files:**
- Create: `builder/sprites.py`
- Create: `site/sprites/` (7 SVG files)
- Create: `site/data/neuron-types.json`
- Create: `site/about.html`

**Interfaces:**
- Consumes: SWC files from NeuroMorpho.Org (downloaded during generation)
- Produces: 7 SVG sprite files in `site/sprites/{pyramidal,purkinje,stellate,basket,sensory,motor,granule}.svg`. Each contains a single `<svg>` with path data, viewBox normalized to 100×100, designed to render at 20–60px on canvas. `neuron-types.json` maps type → {name, description, layer, neurotransmitter, firingPattern, color}.

- [ ] **Step 1: Create neuron-types.json**

Write `site/data/neuron-types.json` with the 7 cell types. Each entry has:
- `name`: formal name (e.g. "Pyramidal Cell")
- `description`: 2-sentence morphological description from Allen Cell Types DB / literature
- `layer`: cortical/cerebellar layer (e.g. "Cortical Layer V")
- `neurotransmitter`: "Glutamate (excitatory)" or "GABA (inhibitory)"
- `firingPattern`: "Regular spiking", "Complex spikes", etc.
- `synapticInputs`: approximate number (e.g. "~10,000" for pyramidal, "~200,000" for Purkinje)
- `color`: hex color from the brainstorming mockups (#c97b4a pyramidal, #8b7ec9 purkinje, #7eb8a0 stellate, #bf5a7a basket, #5a8fbf sensory, #c9a84a motor, #9a9a9a granule)
- `classificationRule`: human-readable rule description

Sources: Allen Cell Types Database, Kandel's Principles of Neural Science, NeuroMorpho.Org metadata.

- [ ] **Step 2: Implement `sprites.py`**

`generate_sprites(output_dir: Path)`:
1. For each neuron type, download one canonical SWC reconstruction from NeuroMorpho.Org's API (`neuromorpho.org/api/neuron/name/<name>` → get `neuron_id` → `neuromorpho.org/api/neuron/id/<id>` → download SWC from archive URL).
   - Pyramidal: search for a rat cortical L5 pyramidal with reasonable size
   - Purkinje: search for a mouse cerebellar Purkinje
   - etc. (one per type, the most representative reconstruction)
2. Parse SWC format: each line is `id type x y z radius parent_id`. Build tree.
3. Project to 2D (drop z, or use max-projection).
4. Decimate: Douglas-Peucker simplification to ~200-500 segments.
5. Normalize to 0-100 viewBox.
6. Write SVG with `<path>` elements, using the type's color as stroke. For DRG sensory neurons, ensure the T-junction morphology is preserved (soma off to the side, not inline).
7. Create 3 zoom variants per type: `{type}.svg` (full detail), `{type}-mid.svg` (~100 segments), `{type}-small.svg` (~30 segments, for zoomed-out view).

If NeuroMorpho.Org API is unreachable, fall back to hand-drawn anatomically-correct SVGs based on published morphology illustrations (cite the source).

- [ ] **Step 3: Generate sprites and verify visually**

Run: `python builder/sprites.py --out site/sprites/`
Verify: Open each SVG in a browser. Each should be recognizable as its cell type at 40px.

- [ ] **Step 4: Create about.html**

Write `site/about.html` with attribution:
- NeuroMorpho.Org: cite per their terms (Ascoli et al., 2007, citation format on their site)
- Allen Institute for Brain Science: cite Allen Cell Types Database
- Link to each data source

- [ ] **Step 5: Commit**

```bash
git add builder/sprites.py site/sprites/ site/data/neuron-types.json site/about.html
git commit -m "feat: neuron morphology sprites from SWC data with attribution"
```

---

