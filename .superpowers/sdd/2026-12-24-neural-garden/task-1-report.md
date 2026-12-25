# Task 1 Report: Graph Builder

## Implemented
- `builder/build.py`: `build_graph(vault_path, site, private=False)`, `main()` CLI (`--vault --site --out [--private]`).
  Loads the vault's publish.py via importlib (fresh module per call), overrides its module globals
  (VAULT/RULES/SITES/MODULES/EXCLUDE) from the target vault's publish.toml, then reuses Vault, frontmatter,
  excluded, sites_for, links. Selection = same as `publish.py site` (external surface only).
- Link rewrite mirrors publish.py cmd_site: unpublished note -> alias or filename; excluded attachment -> alias.
- Edges: deduped, self-links dropped; modulatory (skill/technique on either end) wins over inhibitory
  (anti-pattern/failed/warning on source) wins over excitatory.
- externalUrlCount via `\[..\]\((https?://[^)\s]+)\)`; `?&=` URLs count once.
- Node ids slugified from filename; collisions get -2, -3 suffix.
- Private graph: all .md notes, no publish filter, links intact.
- Tests: 11 in `builder/tests/test_build.py`; fixture vault in `builder/tests/fixtures/`.

## TDD
RED: `ModuleNotFoundError: No module named 'build'` (collection error). GREEN: 11 passed.

## Real vault
elryan public: 0 nodes, 0 edges (as expected). Private: 1993 nodes, 5466 edges. No crash.

## Files
builder/build.py, builder/tests/test_build.py, builder/tests/fixtures/* (publish.toml, alpha, beta, gamma, private, nofm, selflink, "5 - Journals/excluded"), .gitignore

## Concerns
1. The brief's fixture toml `[exclude] globs = [...]` differs from the real vault format (top-level `exclude = [...]`).
   publish.py would iterate the dict keys, so exclusion would silently not work. build.py normalizes both forms.
   Fixture follows the brief. Real vault is unaffected.
2. Precedence modulatory > inhibitory when both apply is my choice (spec ambiguous).
3. publish.py path is hardcoded (PUBLISH_PY constant) to the real vault.
4. Private graph includes excluded folders (journals, finances) since "full vault"; keep graph-private.json out of any public deploy.
5. Edge also created for embeds (`![[x]]`) between kept notes.

## Fix report (review findings)
Changes:
1. `.gitignore`: added `site/data/graph-private.json`.
2. `build.py` rewrite(): embeds (`![[x]]`) of unpublished notes now return "" (links still become plain text). Fixture alpha.md gained `Embedded: ![[private]] end.`; new test `test_embed_of_unpublished_note_stripped_entirely` (also checks private graph keeps the embed).
3. `--publish-py` CLI flag (default = old hardcoded path); `build_graph(..., publish_py=)` and `load_publish` take it; missing path raises FileNotFoundError (API) / exits with "error: publish.py not found at ... (use --publish-py)" (CLI). New test `test_missing_publish_py_fails_clearly`.

Command: `cd builder && python -m pytest tests/test_build.py -v`
Output: 13 passed in 0.08s (11 original + 2 new).
