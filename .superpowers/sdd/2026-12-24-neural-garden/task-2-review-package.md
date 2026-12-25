# Review Package — Task 2: Metrics + Classification

## Commits
ebaf8d9 feat: graph metrics (betweenness, clustering, fan ratio) and neuron classification

## Stat
 builder/build.py               | 13 ++++++-
 builder/classify.py            | 55 ++++++++++++++++++++++++++
 builder/metrics.py             | 87 ++++++++++++++++++++++++++++++++++++++++++
 builder/tests/graphs.py        | 62 ++++++++++++++++++++++++++++++
 builder/tests/test_build.py    |  7 ++++
 builder/tests/test_classify.py | 72 ++++++++++++++++++++++++++++++++++
 builder/tests/test_metrics.py  | 38 ++++++++++++++++++
 7 files changed, 332 insertions(+), 2 deletions(-)

## Full Diff
diff --git a/builder/build.py b/builder/build.py
index b957640..ca75684 100644
--- a/builder/build.py
+++ b/builder/build.py
@@ -3,20 +3,24 @@
 
 Reuses the vault's own publish.py (Vault, frontmatter, LINK, excluded, as_list) so the
 publish rules are applied exactly as the site exporter applies them. Stdlib only.
 
   build.py --vault PATH --site elryan --out site/data/graph.json [--private site/data/graph-private.json]
 """
 import argparse, importlib.util, json, re, sys, tomllib
 from datetime import datetime, timezone
 from pathlib import Path
 
+sys.path.insert(0, str(Path(__file__).resolve().parent))
+from metrics import compute_metrics  # noqa: E402
+from classify import classify_neurons  # noqa: E402
+
 PUBLISH_PY = Path("/media/elryan/The Arxives/Private/Documents/Zettelkasten/.publish/publish.py")
 
 INHIBITORY_TAGS = {"anti-pattern", "failed", "warning"}
 MODULATORY_TAGS = {"technique", "skill"}
 EXTERNAL_URL = re.compile(r"\[[^\]]*\]\((https?://[^)\s]+)\)")
 
 
 def load_publish(vault_path: Path, publish_py: Path = PUBLISH_PY):
     """Import a fresh copy of publish.py bound to vault_path's rules (it reads globals at import)."""
     publish_py = Path(publish_py)
@@ -111,37 +115,42 @@ def build_graph(vault_path, site: str, private: bool = False, publish_py=PUBLISH
         })
 
     tags = {ids[r]: tags_of(v.notes[r][0]) for r in keep}
     out_edges = [{"source": ids[a], "target": ids[b], "type": edge_type(tags[ids[a]], tags[ids[b]])}
                  for a, b in edges]
     return {"nodes": nodes, "edges": out_edges,
             "meta": {"generated": datetime.now(timezone.utc).isoformat(),
                      "nodeCount": len(nodes), "edgeCount": len(out_edges)}}
 
 
+def enrich(graph: dict) -> dict:
+    """Metrics + neuron types, computed independently per graph (public vs private)."""
+    return classify_neurons(compute_metrics(graph))
+
+
 def write_json(path, graph):
     path = Path(path)
     path.parent.mkdir(parents=True, exist_ok=True)
     path.write_text(json.dumps(graph, indent=1, ensure_ascii=False), encoding="utf-8")
 
 
 def main(argv=None):
     ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
     ap.add_argument("--vault", required=True)
     ap.add_argument("--site", required=True)
     ap.add_argument("--out", required=True)
     ap.add_argument("--publish-py", default=str(PUBLISH_PY), help="path to the vault's publish.py")
     ap.add_argument("--private", help="also write the full-vault graph (no publish filter) to this path")
     a = ap.parse_args(argv)
     if not Path(a.publish_py).is_file():
         sys.exit(f"error: publish.py not found at {a.publish_py} (use --publish-py)")
-    g = build_graph(a.vault, a.site, publish_py=a.publish_py)
+    g = enrich(build_graph(a.vault, a.site, publish_py=a.publish_py))
     write_json(a.out, g)
     print(f"{a.out}: {g['meta']['nodeCount']} nodes, {g['meta']['edgeCount']} edges")
     if a.private:
-        p = build_graph(a.vault, a.site, private=True, publish_py=a.publish_py)
+        p = enrich(build_graph(a.vault, a.site, private=True, publish_py=a.publish_py))
         write_json(a.private, p)
         print(f"{a.private}: {p['meta']['nodeCount']} nodes, {p['meta']['edgeCount']} edges")
 
 
 if __name__ == "__main__":
     main()
diff --git a/builder/classify.py b/builder/classify.py
new file mode 100644
index 0000000..4cdbf01
--- /dev/null
+++ b/builder/classify.py
@@ -0,0 +1,55 @@
+"""Neuron-type classification. Rules are evaluated in order; first match wins."""
+from metrics import neighbors
+
+SENSORY_TAGS = {"external", "photo", "datasheet", "reference"}
+
+
+def _top(tag: str) -> str:
+    return tag.split("/", 1)[0].lower()
+
+
+def _threshold(values, frac):
+    s = sorted(values)
+    return s[int(frac * len(s))]
+
+
+def classify_neurons(graph: dict) -> dict:
+    """Add node["neuronType"] and node["classificationReason"]. Needs compute_metrics() first."""
+    nodes = graph["nodes"]
+    if not nodes:
+        return graph
+    by_id = {n["id"]: n for n in nodes}
+    inhibitory_out = {}
+    for e in graph["edges"]:
+        if e.get("type") == "inhibitory" and e["source"] != e["target"]:
+            inhibitory_out[e["source"]] = inhibitory_out.get(e["source"], 0) + 1
+    nbrs = neighbors(graph)
+    bc_thr = _threshold([n["metrics"]["betweenness"] for n in nodes], 0.85)
+    cc_thr = _threshold([n["metrics"]["clustering"] for n in nodes], 0.75)
+
+    for n in nodes:
+        m, tags = n["metrics"], {t.lower() for t in n.get("tags", [])}
+        ext = n.get("externalUrlCount", 0)
+        if inhibitory_out.get(n["id"]):
+            t, why = "basket", f"rule 1: {inhibitory_out[n['id']]} inhibitory outgoing edge(s)"
+        elif m["inDegree"] == 0 and tags & SENSORY_TAGS:
+            t, why = "sensory", f"rule 2: inDegree 0 with tag {sorted(tags & SENSORY_TAGS)[0]!r}"
+        elif ext >= 2:
+            t, why = "motor", f"rule 3: externalUrlCount {ext} >= 2"
+        elif m["fanRatio"] >= 3.0 and m["inDegree"] >= 5:
+            t, why = "purkinje", f"rule 4: fanRatio {m['fanRatio']:.2f} >= 3.0, inDegree {m['inDegree']} >= 5"
+        elif m["betweenness"] > 0 and m["betweenness"] >= bc_thr:
+            t, why = "pyramidal", f"rule 5: betweenness {m['betweenness']:.3f} in top 15% (threshold {bc_thr:.3f})"
+        elif m["clustering"] > 0 and m["clustering"] >= cc_thr and _shared_top_tag(n["id"], nbrs, by_id):
+            t, why = "stellate", (f"rule 6: clustering {m['clustering']:.3f} in top 25% (threshold {cc_thr:.3f}), "
+                                  f"neighbors share top-level tag")
+        else:
+            t, why = "granule", "rule 7: default"
+        n["neuronType"], n["classificationReason"] = t, why
+    return graph
+
+
+def _shared_top_tag(nid, nbrs, by_id) -> bool:
+    """True if every neighbor carries at least one common top-level tag."""
+    sets = [{_top(t) for t in by_id[x].get("tags", [])} for x in nbrs[nid]]
+    return bool(sets) and bool(set.intersection(*sets))
diff --git a/builder/metrics.py b/builder/metrics.py
new file mode 100644
index 0000000..b0e18d1
--- /dev/null
+++ b/builder/metrics.py
@@ -0,0 +1,87 @@
+"""Graph metrics for the neural-garden graph. Stdlib only (Brandes betweenness in pure Python).
+
+Degrees are directed. Betweenness and clustering use the undirected view of the graph (a
+note is a bridge/cluster member regardless of link direction). Self-links, duplicate edges
+and edges to unknown nodes are ignored.
+"""
+from collections import deque
+
+
+def _structure(graph: dict):
+    ids = [n["id"] for n in graph["nodes"]]
+    known = set(ids)
+    directed = {(e["source"], e["target"]) for e in graph["edges"]
+                if e["source"] != e["target"] and e["source"] in known and e["target"] in known}
+    in_deg, out_deg = dict.fromkeys(ids, 0), dict.fromkeys(ids, 0)
+    nbrs = {i: set() for i in ids}
+    for s, t in directed:
+        out_deg[s] += 1
+        in_deg[t] += 1
+        nbrs[s].add(t)
+        nbrs[t].add(s)
+    return ids, nbrs, in_deg, out_deg
+
+
+def neighbors(graph: dict) -> dict:
+    """Undirected neighbor sets keyed by node id."""
+    return _structure(graph)[1]
+
+
+def _betweenness(ids, nbrs):
+    """Brandes' algorithm, unweighted, undirected; normalized to [0, 1]."""
+    bc = dict.fromkeys(ids, 0.0)
+    for s in ids:
+        stack, preds = [], {i: [] for i in ids}
+        sigma, dist = dict.fromkeys(ids, 0), dict.fromkeys(ids, -1)
+        sigma[s], dist[s] = 1, 0
+        q = deque([s])
+        while q:
+            v = q.popleft()
+            stack.append(v)
+            for w in nbrs[v]:
+                if dist[w] < 0:
+                    dist[w] = dist[v] + 1
+                    q.append(w)
+                if dist[w] == dist[v] + 1:
+                    sigma[w] += sigma[v]
+                    preds[w].append(v)
+        delta = dict.fromkeys(ids, 0.0)
+        while stack:
+            w = stack.pop()
+            for v in preds[w]:
+                delta[v] += sigma[v] / sigma[w] * (1 + delta[w])
+            if w != s:
+                bc[w] += delta[w]
+    n = len(ids)
+    # each undirected pair is counted from both ends, so divide by 2; max pairs = (n-1)(n-2)/2
+    scale = 1.0 / ((n - 1) * (n - 2)) if n > 2 else 0.0
+    return {i: min(1.0, bc[i] * scale) for i in ids}
+
+
+def _clustering(ids, nbrs):
+    out = {}
+    for i in ids:
+        ns = sorted(nbrs[i])
+        k = len(ns)
+        if k < 2:
+            out[i] = 0.0
+            continue
+        links = sum(1 for a in range(k) for b in range(a + 1, k) if ns[b] in nbrs[ns[a]])
+        out[i] = links / (k * (k - 1) / 2)
+    return out
+
+
+def compute_metrics(graph: dict) -> dict:
+    """Add node["metrics"] = {inDegree, outDegree, betweenness, clustering, fanRatio}. Mutates and returns graph."""
+    ids, nbrs, in_deg, out_deg = _structure(graph)
+    bc, cc = _betweenness(ids, nbrs), _clustering(ids, nbrs)
+    for n in graph["nodes"]:
+        i = n["id"]
+        n["metrics"] = {
+            "inDegree": in_deg[i],
+            "outDegree": out_deg[i],
+            "betweenness": round(bc[i], 6),
+            "clustering": round(cc[i], 6),
+            "fanRatio": in_deg[i] / max(out_deg[i], 1),
+        }
+    return graph
diff --git a/builder/tests/graphs.py b/builder/tests/graphs.py
new file mode 100644
index 0000000..5988427
--- /dev/null
+++ b/builder/tests/graphs.py
@@ -0,0 +1,62 @@
+"""In-memory graph builders for metrics/classify tests (independent of the file fixtures)."""
+import sys
+from pathlib import Path
+
+sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
+from build import EXTERNAL_URL  # noqa: E402
+
+
+def mk(nid, tags=(), ext=0, content=""):
+    return {"id": nid, "title": nid, "tags": list(tags), "slug": nid, "excerpt": "", "content": content,
+            "lastModified": "2026-01-01T00:00:00+00:00", "externalUrlCount": ext}
+
+
+def E(s, t, typ="excitatory"):
+    return {"source": s, "target": t, "type": typ}
+
+
+def graph(nodes, edges):
+    return {"nodes": nodes, "edges": edges, "meta": {}}
+
+
+def make_test_graph():
+    """10 nodes: hub (bridge), triangle c1/c2/clique_member, x1..x3 -> integrator -> hub, plain, y."""
+    ids = ["hub", "c1", "c2", "clique_member", "x1", "x2", "x3", "integrator", "plain", "y"]
+    edges = [E("hub", "c1"), E("c1", "c2"), E("c2", "clique_member"), E("clique_member", "c1"),
+             E("x1", "integrator"), E("x2", "integrator"), E("x3", "integrator"), E("integrator", "hub"),
+             E("plain", "hub"), E("y", "hub")]
+    return graph([mk(i) for i in ids], edges)
+
+
+def make_classified_graph():
+    nodes = [mk(i) for i in ["warning_node", "warning_hub", "shipped_project", "plain_note", "purk", "bridge",
+                             "st", "sa", "sb", "p1", "p2", "p3", "p4", "p5", "l1", "l2", "l3", "l4", "far1", "far2"]]
+    by = {n["id"]: n for n in nodes}
+    nodes.append(mk("datasheet", tags=["reference"]))
+    by["shipped_project"]["externalUrlCount"] = 2
+    for i in ("st", "sa", "sb"):
+        by[i]["tags"] = ["ml/vision"]
+    by["sa"]["tags"], by["sb"]["tags"] = ["ml/nlp"], ["ml/audio"]
+    edges = [
+        E("warning_node", "plain_note", "inhibitory"),
+        E("warning_hub", "l1", "inhibitory"),
+        E("warning_hub", "l2"), E("warning_hub", "l3"), E("warning_hub", "l4"),
+        E("datasheet", "purk"),
+        E("shipped_project", "far1"),
+        *[E(p, "purk") for p in ("p1", "p2", "p3", "p4", "p5")],  # purkinje: 5 in, 1 out
+        E("purk", "far2"),
+        E("l1", "bridge"), E("bridge", "far1"), E("far1", "far2"),  # bridge path
+        E("st", "sa"), E("st", "sb"), E("sa", "sb"),  # stellate triangle, shared top-level tag "ml"
+    ]
+    from classify import classify_neurons
+    from metrics import compute_metrics
+    return classify_neurons(compute_metrics(graph(nodes, edges)))
+
+
+def make_graph_with_node(links):
+    content = " ".join(links)
+    return graph([mk("only", ext=len(EXTERNAL_URL.findall(content)), content=content)], [])
+
+
+def make_graph_with_self_link():
+    return graph([mk("loop")], [E("loop", "loop")])
diff --git a/builder/tests/test_build.py b/builder/tests/test_build.py
index 6ec0dcc..65ffce5 100644
--- a/builder/tests/test_build.py
+++ b/builder/tests/test_build.py
@@ -100,10 +100,17 @@ def test_embed_of_unpublished_note_stripped_entirely():
 
 
 def test_missing_publish_py_fails_clearly(tmp_path):
     import pytest
     missing = tmp_path / "nope.py"
     with pytest.raises(FileNotFoundError, match="--publish-py"):
         build_graph(FIXTURE_PATH, "elryan", publish_py=missing)
     with pytest.raises(SystemExit):
         main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(tmp_path / "o.json"),
               "--publish-py", str(missing)])
+
+
+def test_build_main_writes_metrics_and_types(tmp_path):
+    out = tmp_path / "g.json"
+    main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(out)])
+    g = json.loads(out.read_text())
+    assert all("metrics" in n and "neuronType" in n for n in g["nodes"])
diff --git a/builder/tests/test_classify.py b/builder/tests/test_classify.py
new file mode 100644
index 0000000..2706b0d
--- /dev/null
+++ b/builder/tests/test_classify.py
@@ -0,0 +1,72 @@
+from classify import classify_neurons
+from graphs import E, make_classified_graph, make_graph_with_node, make_graph_with_self_link, mk, graph
+from metrics import compute_metrics
+
+
+def get(g, nid):
+    return next(n for n in g["nodes"] if n["id"] == nid)
+
+
+def test_basket_cell_rule():
+    assert get(make_classified_graph(), "warning_node")["neuronType"] == "basket"
+
+
+def test_sensory_drg_rule():
+    assert get(make_classified_graph(), "datasheet")["neuronType"] == "sensory"
+
+
+def test_motor_neuron_rule():
+    assert get(make_classified_graph(), "shipped_project")["neuronType"] == "motor"
+
+
+def test_purkinje_rule():
+    n = get(make_classified_graph(), "purk")
+    assert n["neuronType"] == "purkinje" and "rule 4" in n["classificationReason"]
+
+
+def test_pyramidal_rule():
+    assert get(make_classified_graph(), "bridge")["neuronType"] == "pyramidal"
+
+
+def test_stellate_rule():
+    assert get(make_classified_graph(), "st")["neuronType"] == "stellate"
+
+
+def test_stellate_requires_shared_top_level_tag():
+    nodes = [mk("a", ["x/1"]), mk("b", ["y/1"]), mk("c", ["z"])]
+    g = classify_neurons(compute_metrics(graph(nodes, [E("a", "b"), E("b", "c"), E("a", "c")])))
+    assert all(n["neuronType"] == "granule" for n in g["nodes"])
+
+
+def test_classification_order_first_match_wins():
+    """warning_hub is a high-betweenness hub with an inhibitory edge: basket beats pyramidal."""
+    g = make_classified_graph()
+    node = get(g, "warning_hub")
+    assert node["metrics"]["betweenness"] > 0 and node["neuronType"] == "basket"
+
+
+def test_default_is_granule():
+    assert get(make_classified_graph(), "plain_note")["neuronType"] == "granule"
+
+
+def test_every_node_has_reason():
+    g = make_classified_graph()
+    assert all(n["classificationReason"].startswith("rule ") for n in g["nodes"])
+
+
+def test_all_zero_metrics_do_not_make_everyone_pyramidal():
+    g = classify_neurons(compute_metrics(graph([mk("a"), mk("b")], [])))
+    assert {n["neuronType"] for n in g["nodes"]} == {"granule"}
+
+
+def test_external_url_special_chars():
+    """URLs with & ? = must be counted as one URL, not split."""
+    g = make_graph_with_node(links=["[x](https://example.com/path?a=1&b=2)", "[y](https://other.com)"])
+    g = classify_neurons(compute_metrics(g))
+    assert g["nodes"][0]["externalUrlCount"] == 2
+    assert g["nodes"][0]["neuronType"] == "motor"
+
+
+def test_self_link_classifies():
+    g = classify_neurons(compute_metrics(make_graph_with_self_link()))
+    assert g["nodes"][0]["neuronType"] == "granule"
diff --git a/builder/tests/test_metrics.py b/builder/tests/test_metrics.py
new file mode 100644
index 0000000..930fbb1
--- /dev/null
+++ b/builder/tests/test_metrics.py
@@ -0,0 +1,38 @@
+from graphs import make_graph_with_self_link, make_test_graph
+from metrics import compute_metrics
+
+
+def get(g, nid):
+    return next(n for n in g["nodes"] if n["id"] == nid)
+
+
+def test_betweenness_centrality():
+    g = compute_metrics(make_test_graph())
+    assert get(g, "hub")["metrics"]["betweenness"] > 0.5
+    assert get(g, "plain")["metrics"]["betweenness"] == 0
+
+
+def test_clustering_coefficient():
+    g = compute_metrics(make_test_graph())
+    assert get(g, "clique_member")["metrics"]["clustering"] > 0.6
+    assert get(g, "integrator")["metrics"]["clustering"] == 0
+
+
+def test_fan_ratio_and_degrees():
+    g = compute_metrics(make_test_graph())
+    m = get(g, "integrator")["metrics"]
+    assert (m["inDegree"], m["outDegree"], m["fanRatio"]) == (3, 1, 3.0)
+    assert get(g, "x1")["metrics"]["fanRatio"] == 0  # in 0 / max(out 1, 1)
+
+
+def test_self_link_metrics():
+    g = compute_metrics(make_graph_with_self_link())
+    assert "betweenness" in g["nodes"][0]["metrics"]
+    assert g["nodes"][0]["metrics"]["inDegree"] == 0
+
+
+def test_empty_and_tiny_graphs():
+    assert compute_metrics({"nodes": [], "edges": []})["nodes"] == []
+    g = compute_metrics({"nodes": [{"id": "a"}, {"id": "b"}], "edges": [{"source": "a", "target": "b"}, {"source": "a", "target": "zz"}]})
+    assert g["nodes"][0]["metrics"]["outDegree"] == 1
+    assert g["nodes"][1]["metrics"]["betweenness"] == 0
