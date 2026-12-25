### Task 1: Graph Builder — Vault Scan and Graph Construction

**Files:**
- Create: `builder/build.py`
- Create: `builder/tests/test_build.py`
- Create: `builder/tests/fixtures/` (5-note mini vault)

**Interfaces:**
- Consumes: Vault's `publish.py` (imports `Vault`, `frontmatter`, `LINK` regex, `excluded`, `as_list` from `../../Private/Documents/Zettelkasten/.publish/publish.py` via sys.path)
- Produces: `build_graph(vault_path: Path, site: str) -> dict` returning `{"nodes": [...], "edges": [...], "meta": {...}}` per the spec schema. `main()` CLI writes `graph.json` and `graph-private.json`.

- [ ] **Step 1: Create test fixture vault**

Create `builder/tests/fixtures/` with 5 markdown files and a `publish.toml`:
- `alpha.md`: `Published: true`, `Sites: [elryan]`, `Tags: [hardware, audio]`, links to `[[beta]]` and `[[gamma]]`
- `beta.md`: `Published: true`, `Sites: [elryan]`, `Tags: [hardware]`, links to `[[alpha]]`
- `gamma.md`: `Published: true`, `Sites: [elryan]`, `Tags: [external, reference]`, no outgoing links
- `private.md`: `Published: false`, links to `[[alpha]]`
- `excluded.md`: In `5 - Journals/` subdirectory, `Published: true`, `Sites: [elryan]`
- `nofm.md`: No YAML frontmatter at all, just body text
- `selflink.md`: `Published: true`, `Sites: [elryan]`, contains `[[selflink]]` (self-reference)

`publish.toml`: same exclude globs as the real vault, `[sites] elryan = "test"`.

- [ ] **Step 2: Write failing test for graph construction**

```python
def test_build_graph_filters_correctly():
    g = build_graph(FIXTURE_PATH, "elryan")
    ids = {n["id"] for n in g["nodes"]}
    assert "alpha" in ids
    assert "beta" in ids
    assert "gamma" in ids
    assert "private" not in ids      # not Published
    assert "excluded" not in ids     # in excluded glob

def test_edges_only_between_published():
    g = build_graph(FIXTURE_PATH, "elryan")
    sources = {e["source"] for e in g["edges"]}
    assert "private" not in sources

def test_wikilinks_to_unpublished_stripped():
    g = build_graph(FIXTURE_PATH, "elryan")
    alpha = next(n for n in g["nodes"] if n["id"] == "alpha")
    assert "[[private]]" not in alpha["content"]
    assert "private" in alpha["content"]  # plain text remains

def test_no_frontmatter_note_skipped():
    g = build_graph(FIXTURE_PATH, "elryan")
    ids = {n["id"] for n in g["nodes"]}
    assert "nofm" not in ids  # no frontmatter = no Published: true

def test_self_link_does_not_crash():
    g = build_graph(FIXTURE_PATH, "elryan")
    selflink = next(n for n in g["nodes"] if n["id"] == "selflink")
    assert selflink is not None  # builds without error

def test_empty_graph():
    g = build_graph(FIXTURE_PATH, "nonexistent_site")
    assert g["nodes"] == []
    assert g["meta"]["nodeCount"] == 0
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `cd builder && python -m pytest tests/test_build.py -v`
Expected: FAIL (build module doesn't exist yet)

- [ ] **Step 4: Implement `build.py`**

Import `sys.path` to reach the vault's `.publish/publish.py` for `Vault`, `frontmatter`, `LINK`, `excluded`, `as_list`. Build `build_graph(vault_path, site)`:
1. Instantiate Vault (temporarily set VAULT to vault_path)
2. Filter notes using `v.sites_for(r)` checking for the target site
3. Build node dicts with id (slugified filename), title, tags, slug, excerpt (first 200 chars of body), content (full body with unpublished links stripped using publish.py's rewrite logic line 194-202), lastModified (file mtime)
4. Build edge dicts: for each published note, extract wikilinks that resolve to other published notes. Default edge type `excitatory`. If source note has tag `anti-pattern`, `failed`, or `warning`, edge type is `inhibitory`. If source or target has tag `technique` or `skill`, edge type is `modulatory`.
5. Count external URLs per node (regex for markdown links `[text](https://...)`)
6. Return `{"nodes": [...], "edges": [...], "meta": {"generated": iso_now, "nodeCount": n, "edgeCount": e}}`

CLI: `python build.py --vault PATH --site elryan --out site/data/graph.json [--private site/data/graph-private.json]`. Private flag builds full vault graph (skip publish filter).

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd builder && python -m pytest tests/test_build.py -v`
Expected: PASS

- [ ] **Step 6: Test against real vault (manual)**

Run: `python builder/build.py --vault "/media/elryan/The Arxives/Private/Documents/Zettelkasten" --site elryan --out /tmp/test-graph.json`
Expected: Outputs JSON with 0 nodes (no notes tagged for elryan yet). No crash.

- [ ] **Step 7: Commit**

```bash
git add builder/build.py builder/tests/
git commit -m "feat: graph builder with vault scan and publish filtering"
```

---

