from graphs import make_graph_with_self_link, make_test_graph
from metrics import compute_metrics


def get(g, nid):
    return next(n for n in g["nodes"] if n["id"] == nid)


def test_betweenness_centrality():
    g = compute_metrics(make_test_graph())
    assert get(g, "hub")["metrics"]["betweenness"] > 0.5
    assert get(g, "plain")["metrics"]["betweenness"] == 0


def test_clustering_coefficient():
    g = compute_metrics(make_test_graph())
    assert get(g, "clique_member")["metrics"]["clustering"] > 0.6
    assert get(g, "integrator")["metrics"]["clustering"] == 0


def test_fan_ratio_and_degrees():
    g = compute_metrics(make_test_graph())
    m = get(g, "integrator")["metrics"]
    assert (m["inDegree"], m["outDegree"], m["fanRatio"]) == (3, 1, 3.0)
    assert get(g, "x1")["metrics"]["fanRatio"] == 0  # in 0 / max(out 1, 1)


def test_self_link_metrics():
    g = compute_metrics(make_graph_with_self_link())
    assert "betweenness" in g["nodes"][0]["metrics"]
    assert g["nodes"][0]["metrics"]["inDegree"] == 0


def test_empty_and_tiny_graphs():
    assert compute_metrics({"nodes": [], "edges": []})["nodes"] == []
    g = compute_metrics({"nodes": [{"id": "a"}, {"id": "b"}], "edges": [{"source": "a", "target": "b"}, {"source": "a", "target": "zz"}]})
    assert g["nodes"][0]["metrics"]["outDegree"] == 1
    assert g["nodes"][1]["metrics"]["betweenness"] == 0
