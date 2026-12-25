# Re-Review Package — Task 1 Fix Round 1

## Commits
2750d53 fix: strip unpublished embeds, add --publish-py, ignore private graph

## Stat
 .gitignore                      |  1 +
 builder/build.py                | 22 +++++++++++++++-------
 builder/tests/fixtures/alpha.md |  1 +
 builder/tests/test_build.py     | 18 ++++++++++++++++++
 4 files changed, 35 insertions(+), 7 deletions(-)

## Full Diff
diff --git a/.gitignore b/.gitignore
index 6c56ff1..7f198c9 100644
--- a/.gitignore
+++ b/.gitignore
@@ -1,2 +1,3 @@
 __pycache__/
 .pytest_cache/
+site/data/graph-private.json
diff --git a/builder/build.py b/builder/build.py
index ab08348..b957640 100644
--- a/builder/build.py
+++ b/builder/build.py
@@ -10,23 +10,26 @@ import argparse, importlib.util, json, re, sys, tomllib
 from datetime import datetime, timezone
 from pathlib import Path
 
 PUBLISH_PY = Path("/media/elryan/The Arxives/Private/Documents/Zettelkasten/.publish/publish.py")
 
 INHIBITORY_TAGS = {"anti-pattern", "failed", "warning"}
 MODULATORY_TAGS = {"technique", "skill"}
 EXTERNAL_URL = re.compile(r"\[[^\]]*\]\((https?://[^)\s]+)\)")
 
 
-def load_publish(vault_path: Path):
+def load_publish(vault_path: Path, publish_py: Path = PUBLISH_PY):
     """Import a fresh copy of publish.py bound to vault_path's rules (it reads globals at import)."""
-    spec = importlib.util.spec_from_file_location("_vault_publish", PUBLISH_PY)
+    publish_py = Path(publish_py)
+    if not publish_py.is_file():
+        raise FileNotFoundError(f"publish.py not found at {publish_py} (use --publish-py)")
+    spec = importlib.util.spec_from_file_location("_vault_publish", publish_py)
     mod = importlib.util.module_from_spec(spec)
     spec.loader.exec_module(mod)  # evaluates against the real vault's toml; overridden below
     rules = tomllib.loads((vault_path / "publish.toml").read_text(encoding="utf-8")) \
         if (vault_path / "publish.toml").exists() else {}
     exclude = rules.get("exclude", [])
     if isinstance(exclude, dict):  # tolerate `[exclude] globs = [...]` as well as top-level `exclude = [...]`
         exclude = exclude.get("globs", [])
     mod.VAULT, mod.RULES = vault_path, rules
     mod.SITES, mod.MODULES, mod.EXCLUDE = rules.get("sites", {}), rules.get("modules", {}), exclude
     return mod
@@ -47,45 +50,47 @@ def as_list_(v):
 
 def edge_type(src_tags, dst_tags) -> str:
     s, d = {t.lower() for t in src_tags}, {t.lower() for t in dst_tags}
     if (s | d) & MODULATORY_TAGS:
         return "modulatory"
     if s & INHIBITORY_TAGS:
         return "inhibitory"
     return "excitatory"
 
 
-def build_graph(vault_path, site: str, private: bool = False) -> dict:
+def build_graph(vault_path, site: str, private: bool = False, publish_py=PUBLISH_PY) -> dict:
     vault_path = Path(vault_path).resolve()
-    pub = load_publish(vault_path)
+    pub = load_publish(vault_path, publish_py)
     v = pub.Vault()
     if private:  # full vault, publish filter skipped
         keep = sorted(r for r in v.notes if r.endswith(".md"))
     else:        # same selection as `publish.py site SITE` (external surface)
         keep = sorted(r for r in v.notes if any(s == site and sf == "external" for s, sf in v.sites_for(r)))
     keep_set = set(keep)
 
     ids, used = {}, set()
     for r in keep:
         base = slugify(Path(r).stem)
         nid, n = base, 2
         while nid in used:
             nid, n = f"{base}-{n}", n + 1
         used.add(nid)
         ids[r] = nid
 
     def rewrite(m, tgt):
-        target, alias = m.group(2), m.group(4)
+        bang, target, alias = m.group(1), m.group(2), m.group(4)
         if tgt and not tgt.endswith(".md"):  # attachment
             return (alias or "") if pub.excluded(tgt) else m.group(0)
         if tgt in keep_set:
             return m.group(0)
+        if bang:  # embed of an unpublished note: strip entirely
+            return ""
         return alias or Path(target).name  # unpublished note: plain text, no link
 
     nodes, edges, seen = [], [], set()
     for r in keep:
         fm, text = v.notes[r]
         parts, last = [], 0
         for m, tgt in v.links(r):
             parts += [text[last:m.start()], rewrite(m, tgt)]
             last = m.end()
             if tgt in keep_set and tgt != r and (r, tgt) not in seen:
@@ -117,23 +122,26 @@ def write_json(path, graph):
     path = Path(path)
     path.parent.mkdir(parents=True, exist_ok=True)
     path.write_text(json.dumps(graph, indent=1, ensure_ascii=False), encoding="utf-8")
 
 
 def main(argv=None):
     ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
     ap.add_argument("--vault", required=True)
     ap.add_argument("--site", required=True)
     ap.add_argument("--out", required=True)
+    ap.add_argument("--publish-py", default=str(PUBLISH_PY), help="path to the vault's publish.py")
     ap.add_argument("--private", help="also write the full-vault graph (no publish filter) to this path")
     a = ap.parse_args(argv)
-    g = build_graph(a.vault, a.site)
+    if not Path(a.publish_py).is_file():
+        sys.exit(f"error: publish.py not found at {a.publish_py} (use --publish-py)")
+    g = build_graph(a.vault, a.site, publish_py=a.publish_py)
     write_json(a.out, g)
     print(f"{a.out}: {g['meta']['nodeCount']} nodes, {g['meta']['edgeCount']} edges")
     if a.private:
-        p = build_graph(a.vault, a.site, private=True)
+        p = build_graph(a.vault, a.site, private=True, publish_py=a.publish_py)
         write_json(a.private, p)
         print(f"{a.private}: {p['meta']['nodeCount']} nodes, {p['meta']['edgeCount']} edges")
 
 
 if __name__ == "__main__":
     main()
diff --git a/builder/tests/fixtures/alpha.md b/builder/tests/fixtures/alpha.md
index d472d24..3c0465a 100644
--- a/builder/tests/fixtures/alpha.md
+++ b/builder/tests/fixtures/alpha.md
@@ -1,8 +1,9 @@
 ---
 Published: true
 Sites: [elryan]
 Tags: [hardware, audio]
 ---
 Alpha links to [[beta]] and [[gamma]].
 It also mentions [[private]] which is not published, and [[private|a secret friend]].
 See [docs](https://example.com/a?x=1&y=2=3) and [more](https://example.org/b).
+Embedded: ![[private]] end.
diff --git a/builder/tests/test_build.py b/builder/tests/test_build.py
index 5e17687..6ec0dcc 100644
--- a/builder/tests/test_build.py
+++ b/builder/tests/test_build.py
@@ -82,10 +82,28 @@ def test_private_graph_includes_unpublished():
     ids = {n["id"] for n in g["nodes"]}
     assert {"private", "nofm", "alpha"} <= ids
     assert "[[private]]" in node(g, "alpha")["content"]
 
 
 def test_cli_writes_both_files(tmp_path):
     out, priv = tmp_path / "d" / "graph.json", tmp_path / "d" / "graph-private.json"
     main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(out), "--private", str(priv)])
     assert json.loads(out.read_text())["meta"]["nodeCount"] == 4
     assert json.loads(priv.read_text())["meta"]["nodeCount"] > 4
+
+
+def test_embed_of_unpublished_note_stripped_entirely():
+    alpha = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
+    assert "![[" not in alpha["content"]
+    assert "!private" not in alpha["content"]
+    assert "Embedded:  end." in alpha["content"]
+    assert "![[private]]" in node(build_graph(FIXTURE_PATH, "elryan", private=True), "alpha")["content"]
+
+
+def test_missing_publish_py_fails_clearly(tmp_path):
+    import pytest
+    missing = tmp_path / "nope.py"
+    with pytest.raises(FileNotFoundError, match="--publish-py"):
+        build_graph(FIXTURE_PATH, "elryan", publish_py=missing)
+    with pytest.raises(SystemExit):
+        main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(tmp_path / "o.json"),
+              "--publish-py", str(missing)])
