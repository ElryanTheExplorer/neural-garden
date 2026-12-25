# SDD ledger — plan: docs/superpowers/plans/2026-12-24-neural-garden.md

## Pre-flight
- Spec: docs/superpowers/specs/2026-12-24-neural-garden-design.md
- Branch: neural-garden-v1
- Workspace: .superpowers/sdd/2026-12-24-neural-garden/

## Pre-flight Scan
Scan clean. No blocking conflicts found.
- T1→T2: `externalUrlCount` field on nodes is consistent across both tasks
- T4→T5: canvas.js circle→sprite replacement is planned and compatible
- T8: Ruling: Wrangler v4 `[site]` syntax may need `[assets]` — implementer adapts to current Wrangler API. Non-blocking.
- All tasks consistent with Global Constraints and each other.

## Tasks
| Task | Status | Commits | Notes |
|------|--------|---------|-------|
| 1: Graph Builder | complete | 2b33b2b..2750d53 | fix round 1/5 (3 addressed, 0 open) |
| 2: Metrics + Classification | complete | 2750d53..ebaf8d9 | review approved, 1 Important deferred |

## Deferred Minors (for final review)
- Task 1: Edge-type precedence (modulatory > inhibitory) untested
- Task 1: `as_list_` reimplements publish.py's `as_list`; crashes on non-string scalar
- Task 1: `[[Note#heading]]` may leak anchor into plain text
- Task 1: Wikilink display text doesn't map to slugified node ids
- Task 1: Non-excluded attachment embeds left as raw `![[img.png]]`
- Task 1: `test_wikilinks_to_unpublished_stripped` assertion too weak
- Task 1: `test_cli_writes_both_files` hardcodes node count
- Task 2: Ruling: `test_classification_order_first_match_wins` doesn't discriminate ordering — if/elif enforces it by construction; strengthen test at final review
- Task 2: Rule 6 reads "all neighbors same tag" as "common intersection" — confirm against design doc
- Task 2: `test_external_url_special_chars` only tests regex, not build_graph path
- Task 6: Ruling: static tethers satisfy brief's "tether line from node to panel" — live-updating on pan/zoom is an enhancement; defer to final review
- Task 6: minor (deferred): CSS specificity `.panel-center h2` beats `.panel-title` — title gets wrong margin
- Task 6: minor (deferred): stacking offset uses `panels.size` — after closing panels, new one can overlap existing
- Task 6: minor (deferred): bring-to-front re-appends element, resetting scroll position
- Task 6: minor (deferred): dead wikilinks look identical to working ones
- Task 6: minor (deferred): fenced code blocks, nested emphasis, image syntax not handled
- Task 6: minor (deferred): URLs containing `)` break link regex
- Task 6: minor (deferred): `_color` coupling to renderer-private field with no fallback
- Task 6: minor (deferred): `window.panels` debug handle left in
- Task 6: minor (deferred): no narrow-viewport layout
- Task 6: minor (deferred): JS slugify keeps accented letters but builder folds to ASCII — slug mismatch on accented filenames with differing Title frontmatter
- Task 6: minor (deferred): builder slug "note" collision for stems with no ASCII letters
- Task 6: minor (deferred): panel role="dialog" but no focus trap on open/close
- Task 7: Ruling: no-browser-verification is a process gap, not a code defect — tree logic tested programmatically; CSS layout deferred to final review
- Task 7: minor (deferred): removing active node jumps active tail to sibling branch
- Task 7: minor (deferred): re-opening already-open panel via wikilink from different panel creates no branch
- Task 7: minor (deferred): Cited In fallback becomes new root instead of branch
- Task 7: minor (deferred): fork indent is fixed 18px * indent, not aligned under parent dot
- Task 7: minor (deferred): clicking mid-chain dot dims descendants
- Task 7: minor (deferred): render() rebuilds all DOM, keyboard-focused dot loses focus
- Task 7: minor (deferred): app.js reads panels.byId directly (internal coupling)
- Task 7: minor (deferred): canvas.toScreen stale if panTo animates
- Task 8: Ruling: Step 1 (check existing infra) is a pre-deploy operation — implementer was instructed to skip wrangler commands; check happens when user approves deployment
- Task 8: minor (deferred): vault path hard-coded in package.json build script (machine-specific)
- Task 8: minor (deferred): no requirements.txt or venv for Python builder
- Task 8: minor (deferred): no package-lock.json (expected at config-only stage)
| 3: Neuron Sprites | complete | 33b97a4..5d7523b | fix round 1/5 (3 addressed, 0 open) |
| 4: Frontend Canvas | complete | a224c2e..73700b0 | fix round 1/5 (2 addressed, 0 open) |
| 5: Sprite Rendering + Tooltip | complete | 146343d..8137c70 | fix round 1/5 (2 addressed, 0 open) |
| 6: Content Panels | complete | 8137c70..082e71f | fix round 1/5 (2 addressed, 0 open); 1 Important deferred (static tethers) |
| 7: Thread Trail | complete | 082e71f..1888227 | fix round 1/5 (1 addressed, 0 open); 1 Important ruled (browser test = process gap) |
| 8: CF Worker Deployment | fix round 1 | 1888227..3c0e9ee | 1 Important to fix (private graph leak), 1 Important ruled (pre-deploy check) |
