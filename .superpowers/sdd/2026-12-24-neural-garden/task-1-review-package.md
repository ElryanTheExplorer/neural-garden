# Review Package — Task 1: Graph Builder

## Commits
2b33b2b feat: graph builder with vault scan and publish filtering

## Stat
 .gitignore                                      |   2 +
 builder/build.py                                | 139 ++++++++++++++++++++++++
 builder/tests/fixtures/5 - Journals/excluded.md |   5 +
 builder/tests/fixtures/alpha.md                 |   8 ++
 builder/tests/fixtures/beta.md                  |   6 +
 builder/tests/fixtures/gamma.md                 |   6 +
 builder/tests/fixtures/nofm.md                  |   1 +
 builder/tests/fixtures/private.md               |   5 +
 builder/tests/fixtures/publish.toml             |   5 +
 builder/tests/fixtures/selflink.md              |   5 +
 builder/tests/test_build.py                     |  91 ++++++++++++++++
 11 files changed, 273 insertions(+)

## Full Diff
diff --git a/.gitignore b/.gitignore
new file mode 100644
index 0000000..6c56ff1
--- /dev/null
+++ b/.gitignore
@@ -0,0 +1,2 @@
+__pycache__/
+.pytest_cache/
diff --git a/builder/build.py b/builder/build.py
new file mode 100644
index 0000000..ab08348
--- /dev/null
+++ b/builder/build.py
@@ -0,0 +1,139 @@
+#!/usr/bin/env python3
+"""Build the neural-garden graph (nodes + edges) from an Obsidian vault.
+
+Reuses the vault's own publish.py (Vault, frontmatter, LINK, excluded, as_list) so the
+publish rules are applied exactly as the site exporter applies them. Stdlib only.
+
+  build.py --vault PATH --site elryan --out site/data/graph.json [--private site/data/graph-private.json]
+"""
+import argparse, importlib.util, json, re, sys, tomllib
+from datetime import datetime, timezone
+from pathlib import Path
+
+PUBLISH_PY = Path("/media/elryan/The Arxives/Private/Documents/Zettelkasten/.publish/publish.py")
+
+INHIBITORY_TAGS = {"anti-pattern", "failed", "warning"}
+MODULATORY_TAGS = {"technique", "skill"}
+EXTERNAL_URL = re.compile(r"\[[^\]]*\]\((https?://[^)\s]+)\)")
+
+
+def load_publish(vault_path: Path):
+    """Import a fresh copy of publish.py bound to vault_path's rules (it reads globals at import)."""
+    spec = importlib.util.spec_from_file_location("_vault_publish", PUBLISH_PY)
+    mod = importlib.util.module_from_spec(spec)
+    spec.loader.exec_module(mod)  # evaluates against the real vault's toml; overridden below
+    rules = tomllib.loads((vault_path / "publish.toml").read_text(encoding="utf-8")) \
+        if (vault_path / "publish.toml").exists() else {}
+    exclude = rules.get("exclude", [])
+    if isinstance(exclude, dict):  # tolerate `[exclude] globs = [...]` as well as top-level `exclude = [...]`
+        exclude = exclude.get("globs", [])
+    mod.VAULT, mod.RULES = vault_path, rules
+    mod.SITES, mod.MODULES, mod.EXCLUDE = rules.get("sites", {}), rules.get("modules", {}), exclude
+    return mod
+
+
+def slugify(name: str) -> str:
+    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "note"
+
+
+def tags_of(fm: dict) -> list:
+    t = fm.get("Tags") or fm.get("tags") or []
+    return [str(x) for x in as_list_(t)]
+
+
+def as_list_(v):
+    return [v] if isinstance(v, str) else list(v)
+
+
+def edge_type(src_tags, dst_tags) -> str:
+    s, d = {t.lower() for t in src_tags}, {t.lower() for t in dst_tags}
+    if (s | d) & MODULATORY_TAGS:
+        return "modulatory"
+    if s & INHIBITORY_TAGS:
+        return "inhibitory"
+    return "excitatory"
+
+
+def build_graph(vault_path, site: str, private: bool = False) -> dict:
+    vault_path = Path(vault_path).resolve()
+    pub = load_publish(vault_path)
+    v = pub.Vault()
+    if private:  # full vault, publish filter skipped
+        keep = sorted(r for r in v.notes if r.endswith(".md"))
+    else:        # same selection as `publish.py site SITE` (external surface)
+        keep = sorted(r for r in v.notes if any(s == site and sf == "external" for s, sf in v.sites_for(r)))
+    keep_set = set(keep)
+
+    ids, used = {}, set()
+    for r in keep:
+        base = slugify(Path(r).stem)
+        nid, n = base, 2
+        while nid in used:
+            nid, n = f"{base}-{n}", n + 1
+        used.add(nid)
+        ids[r] = nid
+
+    def rewrite(m, tgt):
+        target, alias = m.group(2), m.group(4)
+        if tgt and not tgt.endswith(".md"):  # attachment
+            return (alias or "") if pub.excluded(tgt) else m.group(0)
+        if tgt in keep_set:
+            return m.group(0)
+        return alias or Path(target).name  # unpublished note: plain text, no link
+
+    nodes, edges, seen = [], [], set()
+    for r in keep:
+        fm, text = v.notes[r]
+        parts, last = [], 0
+        for m, tgt in v.links(r):
+            parts += [text[last:m.start()], rewrite(m, tgt)]
+            last = m.end()
+            if tgt in keep_set and tgt != r and (r, tgt) not in seen:
+                seen.add((r, tgt))
+                edges.append((r, tgt))
+        text = "".join(parts) + text[last:]
+        _, body = pub.frontmatter(text)
+        stem = Path(r).stem
+        nodes.append({
+            "id": ids[r],
+            "title": fm.get("Title") or fm.get("title") or stem,
+            "tags": tags_of(fm),
+            "slug": fm.get("Slug") or ids[r],
+            "excerpt": body[:200],
+            "content": body,
+            "externalUrlCount": len(EXTERNAL_URL.findall(body)),
+            "lastModified": datetime.fromtimestamp((vault_path / r).stat().st_mtime, timezone.utc).isoformat(),
+        })
+
+    tags = {ids[r]: tags_of(v.notes[r][0]) for r in keep}
+    out_edges = [{"source": ids[a], "target": ids[b], "type": edge_type(tags[ids[a]], tags[ids[b]])}
+                 for a, b in edges]
+    return {"nodes": nodes, "edges": out_edges,
+            "meta": {"generated": datetime.now(timezone.utc).isoformat(),
+                     "nodeCount": len(nodes), "edgeCount": len(out_edges)}}
+
+
+def write_json(path, graph):
+    path = Path(path)
+    path.parent.mkdir(parents=True, exist_ok=True)
+    path.write_text(json.dumps(graph, indent=1, ensure_ascii=False), encoding="utf-8")
+
+
+def main(argv=None):
+    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
+    ap.add_argument("--vault", required=True)
+    ap.add_argument("--site", required=True)
+    ap.add_argument("--out", required=True)
+    ap.add_argument("--private", help="also write the full-vault graph (no publish filter) to this path")
+    a = ap.parse_args(argv)
+    g = build_graph(a.vault, a.site)
+    write_json(a.out, g)
+    print(f"{a.out}: {g['meta']['nodeCount']} nodes, {g['meta']['edgeCount']} edges")
+    if a.private:
+        p = build_graph(a.vault, a.site, private=True)
+        write_json(a.private, p)
+        print(f"{a.private}: {p['meta']['nodeCount']} nodes, {p['meta']['edgeCount']} edges")
+
+
+if __name__ == "__main__":
+    main()
diff --git a/builder/tests/fixtures/5 - Journals/excluded.md b/builder/tests/fixtures/5 - Journals/excluded.md
new file mode 100644
index 0000000..e92da09
--- /dev/null
+++ b/builder/tests/fixtures/5 - Journals/excluded.md	
@@ -0,0 +1,5 @@
+---
+Published: true
+Sites: [elryan]
+---
+Journal entry that must stay private.
diff --git a/builder/tests/fixtures/alpha.md b/builder/tests/fixtures/alpha.md
new file mode 100644
index 0000000..d472d24
--- /dev/null
+++ b/builder/tests/fixtures/alpha.md
@@ -0,0 +1,8 @@
+---
+Published: true
+Sites: [elryan]
+Tags: [hardware, audio]
+---
+Alpha links to [[beta]] and [[gamma]].
+It also mentions [[private]] which is not published, and [[private|a secret friend]].
+See [docs](https://example.com/a?x=1&y=2=3) and [more](https://example.org/b).
diff --git a/builder/tests/fixtures/beta.md b/builder/tests/fixtures/beta.md
new file mode 100644
index 0000000..be12a1a
--- /dev/null
+++ b/builder/tests/fixtures/beta.md
@@ -0,0 +1,6 @@
+---
+Published: true
+Sites: [elryan]
+Tags: [hardware]
+---
+Beta links back to [[alpha]].
diff --git a/builder/tests/fixtures/gamma.md b/builder/tests/fixtures/gamma.md
new file mode 100644
index 0000000..5a0ebd6
--- /dev/null
+++ b/builder/tests/fixtures/gamma.md
@@ -0,0 +1,6 @@
+---
+Published: true
+Sites: [elryan]
+Tags: [external, reference]
+---
+Gamma has no outgoing links.
diff --git a/builder/tests/fixtures/nofm.md b/builder/tests/fixtures/nofm.md
new file mode 100644
index 0000000..7a2cbd4
--- /dev/null
+++ b/builder/tests/fixtures/nofm.md
@@ -0,0 +1 @@
+Just body text with no frontmatter at all. [[alpha]]
diff --git a/builder/tests/fixtures/private.md b/builder/tests/fixtures/private.md
new file mode 100644
index 0000000..52dd811
--- /dev/null
+++ b/builder/tests/fixtures/private.md
@@ -0,0 +1,5 @@
+---
+Published: false
+Tags: [secret]
+---
+Private note linking to [[alpha]].
diff --git a/builder/tests/fixtures/publish.toml b/builder/tests/fixtures/publish.toml
new file mode 100644
index 0000000..e1cf826
--- /dev/null
+++ b/builder/tests/fixtures/publish.toml
@@ -0,0 +1,5 @@
+[sites]
+elryan = "test"
+
+[exclude]
+globs = ["*/5 - Journals/*"]
diff --git a/builder/tests/fixtures/selflink.md b/builder/tests/fixtures/selflink.md
new file mode 100644
index 0000000..524e525
--- /dev/null
+++ b/builder/tests/fixtures/selflink.md
@@ -0,0 +1,5 @@
+---
+Published: true
+Sites: [elryan]
+---
+I reference myself: [[selflink]].
diff --git a/builder/tests/test_build.py b/builder/tests/test_build.py
new file mode 100644
index 0000000..5e17687
--- /dev/null
+++ b/builder/tests/test_build.py
@@ -0,0 +1,91 @@
+import json, sys
+from pathlib import Path
+
+sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
+from build import build_graph, main  # noqa: E402
+
+FIXTURE_PATH = Path(__file__).resolve().parent / "fixtures"
+
+
+def node(g, nid):
+    return next(n for n in g["nodes"] if n["id"] == nid)
+
+
+def test_build_graph_filters_correctly():
+    g = build_graph(FIXTURE_PATH, "elryan")
+    ids = {n["id"] for n in g["nodes"]}
+    assert {"alpha", "beta", "gamma"} <= ids
+    assert "private" not in ids
+    assert "excluded" not in ids
+
+
+def test_edges_only_between_published():
+    g = build_graph(FIXTURE_PATH, "elryan")
+    ids = {n["id"] for n in g["nodes"]}
+    assert "private" not in {e["source"] for e in g["edges"]}
+    assert all(e["source"] in ids and e["target"] in ids for e in g["edges"])
+    assert {("alpha", "beta"), ("alpha", "gamma"), ("beta", "alpha")} <= {(e["source"], e["target"]) for e in g["edges"]}
+
+
+def test_wikilinks_to_unpublished_stripped():
+    alpha = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
+    assert "[[private" not in alpha["content"]
+    assert "private" in alpha["content"]
+    assert "a secret friend" in alpha["content"]
+    assert "[[beta]]" in alpha["content"]
+
+
+def test_no_frontmatter_note_skipped():
+    assert "nofm" not in {n["id"] for n in build_graph(FIXTURE_PATH, "elryan")["nodes"]}
+
+
+def test_self_link_does_not_crash():
+    g = build_graph(FIXTURE_PATH, "elryan")
+    assert node(g, "selflink")
+    assert not [e for e in g["edges"] if e["source"] == e["target"]]
+
+
+def test_empty_graph():
+    g = build_graph(FIXTURE_PATH, "nonexistent_site")
+    assert g["nodes"] == []
+    assert g["meta"]["nodeCount"] == 0
+
+
+def test_external_urls_counted_as_single_urls():
+    g = build_graph(FIXTURE_PATH, "elryan")
+    assert node(g, "alpha")["externalUrlCount"] == 2
+    assert node(g, "beta")["externalUrlCount"] == 0
+
+
+def test_node_fields():
+    n = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
+    assert n["tags"] == ["hardware", "audio"]
+    assert len(n["excerpt"]) <= 200
+    assert n["lastModified"]
+
+
+def test_edge_types(tmp_path):
+    (tmp_path / "publish.toml").write_text('[sites]\ns = "t"\n')
+    def w(name, tags, body):
+        (tmp_path / f"{name}.md").write_text(f"---\nPublished: true\nSites: [s]\nTags: [{tags}]\n---\n{body}\n")
+    w("a", "warning", "[[b]] [[c]]")
+    w("b", "plain", "[[a]]")
+    w("c", "skill", "")
+    types = {(e["source"], e["target"]): e["type"] for e in build_graph(tmp_path, "s")["edges"]}
+    assert types[("a", "b")] == "inhibitory"
+    assert types[("b", "a")] == "excitatory"
+    assert types[("a", "c")] == "modulatory"
+
+
+def test_private_graph_includes_unpublished():
+    g = build_graph(FIXTURE_PATH, "elryan", private=True)
+    ids = {n["id"] for n in g["nodes"]}
+    assert {"private", "nofm", "alpha"} <= ids
+    assert "[[private]]" in node(g, "alpha")["content"]
+
+
+def test_cli_writes_both_files(tmp_path):
+    out, priv = tmp_path / "d" / "graph.json", tmp_path / "d" / "graph-private.json"
+    main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(out), "--private", str(priv)])
+    assert json.loads(out.read_text())["meta"]["nodeCount"] == 4
+    assert json.loads(priv.read_text())["meta"]["nodeCount"] > 4
