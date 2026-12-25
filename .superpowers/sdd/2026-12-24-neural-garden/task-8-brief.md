### Task 8: Deployment — Cloudflare Worker

**Files:**
- Create: `wrangler.toml`
- Create: `package.json`

**Interfaces:**
- Consumes: `site/` directory (static assets), `graph.json` (built by Task 1-2)
- Produces: Deployed Worker serving the garden at a URL

- [ ] **Step 1: Check existing elryan infrastructure**

Run `gh auth switch --user ElryanTheExplorer` and check for existing Workers/Pages:
```bash
npx wrangler whoami
npx wrangler pages project list
npx wrangler deployments list
```

- [ ] **Step 2: Create wrangler.toml**

```toml
name = "neural-garden"
main = "site/index.html"
compatibility_date = "2026-12-24"

[site]
bucket = "./site"
```

Adjust based on what Step 1 finds — if there's existing infra for the `elryan` site, integrate rather than duplicate.

- [ ] **Step 3: Create package.json**

Minimal — just `wrangler` as a dev dependency. No build step.

```json
{
  "name": "neural-garden",
  "private": true,
  "scripts": {
    "dev": "npx wrangler dev",
    "build": "cd builder && python build.py --vault /media/elryan/The\\ Arxives/Private/Documents/Zettelkasten --site elryan --out ../site/data/graph.json",
    "deploy": "npm run build && npx wrangler deploy"
  },
  "devDependencies": {
    "wrangler": "^4"
  }
}
```

- [ ] **Step 4: Test locally**

Run: `npm run dev`
Open: `http://localhost:8787`
Verify: Graph renders, all interactions work (hover, click, panels, trail).

- [ ] **Step 5: Deploy (after user approval)**

Do NOT deploy without explicit user approval. When ready:
```bash
npm run deploy
```

- [ ] **Step 6: Commit**

```bash
git add wrangler.toml package.json
git commit -m "feat: cloudflare worker deployment config"
```

---

## Execution Notes

- **Repo creation:** The plan assumes a local project at `Coding/ETE/neural-garden/`. Git init happens at the start of Task 1. GitHub repo creation + push requires explicit user approval (ElryanTheExplorer account).
- **Empty graph:** Until vault notes are tagged with `Sites: [elryan]`, the graph is empty. The frontend handles this gracefully (Task 4). The user can tag notes independently of this build.
- **Testing the full pipeline:** After Task 2, run the builder against the real vault to verify it doesn't crash on 10K+ notes. After Task 7, test the full flow with a manually-created 10-node graph.json.
