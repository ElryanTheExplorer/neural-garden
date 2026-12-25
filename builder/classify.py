"""Neuron-type classification. Rules are evaluated in order; first match wins."""
from metrics import neighbors

SENSORY_TAGS = {"external", "photo", "datasheet", "reference"}


def _top(tag: str) -> str:
    return tag.split("/", 1)[0].lower()


def _threshold(values, frac):
    s = sorted(values)
    return s[int(frac * len(s))]


def classify_neurons(graph: dict) -> dict:
    """Add node["neuronType"] and node["classificationReason"]. Needs compute_metrics() first."""
    nodes = graph["nodes"]
    if not nodes:
        return graph
    by_id = {n["id"]: n for n in nodes}
    inhibitory_out = {}
    for e in graph["edges"]:
        if e.get("type") == "inhibitory" and e["source"] != e["target"]:
            inhibitory_out[e["source"]] = inhibitory_out.get(e["source"], 0) + 1
    nbrs = neighbors(graph)
    bc_thr = _threshold([n["metrics"]["betweenness"] for n in nodes], 0.85)
    cc_thr = _threshold([n["metrics"]["clustering"] for n in nodes], 0.75)

    for n in nodes:
        m, tags = n["metrics"], {t.lower() for t in n.get("tags", [])}
        ext = n.get("externalUrlCount", 0)
        if inhibitory_out.get(n["id"]):
            t, why = "basket", f"rule 1: {inhibitory_out[n['id']]} inhibitory outgoing edge(s)"
        elif m["inDegree"] == 0 and tags & SENSORY_TAGS:
            t, why = "sensory", f"rule 2: inDegree 0 with tag {sorted(tags & SENSORY_TAGS)[0]!r}"
        elif ext >= 2:
            t, why = "motor", f"rule 3: externalUrlCount {ext} >= 2"
        elif m["fanRatio"] >= 3.0 and m["inDegree"] >= 5:
            t, why = "purkinje", f"rule 4: fanRatio {m['fanRatio']:.2f} >= 3.0, inDegree {m['inDegree']} >= 5"
        elif m["betweenness"] > 0 and m["betweenness"] >= bc_thr:
            t, why = "pyramidal", f"rule 5: betweenness {m['betweenness']:.3f} in top 15% (threshold {bc_thr:.3f})"
        elif m["clustering"] > 0 and m["clustering"] >= cc_thr and _shared_top_tag(n["id"], nbrs, by_id):
            t, why = "stellate", (f"rule 6: clustering {m['clustering']:.3f} in top 25% (threshold {cc_thr:.3f}), "
                                  f"neighbors share top-level tag")
        else:
            t, why = "granule", "rule 7: default"
        n["neuronType"], n["classificationReason"] = t, why
    return graph


def _shared_top_tag(nid, nbrs, by_id) -> bool:
    """True if every neighbor carries at least one common top-level tag."""
    sets = [{_top(t) for t in by_id[x].get("tags", [])} for x in nbrs[nid]]
    return bool(sets) and bool(set.intersection(*sets))
