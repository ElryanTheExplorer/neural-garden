# Neural Garden — Getting Started

Live at: https://elryantheexplorer.github.io/neural-garden/

## How it works

Your Obsidian vault notes become neurons. The builder scans your vault, filters by publish rules, and classifies each note based on its connectivity pattern:

| Neuron type | What earns it | Meaning |
|---|---|---|
| Basket | Has an inhibitory outgoing edge (tag: warning, caution, deprecated) | Gates or tempers other ideas |
| Sensory DRG | No incoming links + tagged external/photo/datasheet/reference | Raw input from outside |
| Motor | ≥2 external URLs | Drives action outward |
| Purkinje | Fan ratio ≥3:1 AND in-degree ≥5 | Massive integrator |
| Pyramidal | Betweenness top 15% | Backbone connector hub |
| Spiny Stellate | Clustering top 25% AND neighbors share a top-level tag | Local topic processor |
| Granule | Default | Small but numerous |

## Tagging notes for the garden

Add this to any note's frontmatter to include it:

```yaml
---
Published: true
Sites: [elryan]
---
```

The publish filter uses your vault's existing `publish.toml` rules. Notes without `Sites: [elryan]` are excluded. Wikilinks to excluded notes are stripped to plain text.

## Building the graph

```bash
cd /media/elryan/The\ Arxives/TAoTE/Artificing/Coding/ETE/neural-garden
npm run build
```

This generates `site/data/graph.json` from your vault. The file is gitignored — you rebuild it locally each time.

## Testing locally

```bash
npx wrangler dev
# or
python3 -m http.server 8798 --directory site
```

Open http://localhost:8787 (wrangler) or http://localhost:8798 (python).

## Deploying

Push to `neural-garden-v1` and GitHub Actions deploys `site/` to Pages automatically. The workflow only triggers when files in `site/` change.

To deploy after a rebuild:
```bash
npm run build
cp site/data/graph.json site/data/graph-deploy.json  # if you want to commit it
git add site/data/graph.json
git commit -m "update: rebuild graph"
git push
```

Or just commit the graph.json (remove it from .gitignore first if you want auto-deploy on every push).

## Private graph

To generate the full unfiltered vault graph (for local AI/LLM use):
```bash
cd builder
python3 build.py --vault '/media/elryan/The Arxives/Private/Documents/Zettelkasten' --site elryan --out ../site/data/graph.json --private ../site/data/graph-private.json --publish-py '/media/elryan/The Arxives/Private/Documents/Zettelkasten/.publish/publish.py'
```

`graph-private.json` is gitignored AND in `.assetsignore` — it never gets deployed.

## Graph JSON schema

Each node:
```json
{
  "id": "note-slug",
  "title": "Note Title",
  "tags": ["tag1", "tag2"],
  "content": "markdown body",
  "neuronType": "pyramidal",
  "classificationReason": "rule 5: betweenness top 15%",
  "metrics": {
    "inDegree": 5,
    "outDegree": 3,
    "betweenness": 0.84,
    "clustering": 0.6,
    "fanRatio": 1.67,
    "rank": "1st of 42"
  }
}
```

Machine-readable for future AI/LLM integration — feed the graph to Claude, local models, etc.

## License

GPL-3.0-or-later. See `LICENSE` and `COPYRIGHT.md`. The bundled d3 files keep their ISC license.
