"""In-memory graph builders for metrics/classify tests (independent of the file fixtures)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build import EXTERNAL_URL  # noqa: E402


def mk(nid, tags=(), ext=0, content=""):
    return {"id": nid, "title": nid, "tags": list(tags), "slug": nid, "excerpt": "", "content": content,
            "lastModified": "2026-01-01T00:00:00+00:00", "externalUrlCount": ext}


def E(s, t, typ="excitatory"):
    return {"source": s, "target": t, "type": typ}


def graph(nodes, edges):
    return {"nodes": nodes, "edges": edges, "meta": {}}


def make_test_graph():
    """10 nodes: hub (bridge), triangle c1/c2/clique_member, x1..x3 -> integrator -> hub, plain, y."""
    ids = ["hub", "c1", "c2", "clique_member", "x1", "x2", "x3", "integrator", "plain", "y"]
    edges = [E("hub", "c1"), E("c1", "c2"), E("c2", "clique_member"), E("clique_member", "c1"),
             E("x1", "integrator"), E("x2", "integrator"), E("x3", "integrator"), E("integrator", "hub"),
             E("plain", "hub"), E("y", "hub")]
    return graph([mk(i) for i in ids], edges)


def make_classified_graph():
    nodes = [mk(i) for i in ["warning_node", "warning_hub", "shipped_project", "plain_note", "purk", "bridge",
                             "st", "sa", "sb", "p1", "p2", "p3", "p4", "p5", "l1", "l2", "l3", "l4", "far1", "far2"]]
    by = {n["id"]: n for n in nodes}
    nodes.append(mk("datasheet", tags=["reference"]))
    by["shipped_project"]["externalUrlCount"] = 2
    for i in ("st", "sa", "sb"):
        by[i]["tags"] = ["ml/vision"]
    by["sa"]["tags"], by["sb"]["tags"] = ["ml/nlp"], ["ml/audio"]
    edges = [
        E("warning_node", "plain_note", "inhibitory"),
        E("warning_hub", "l1", "inhibitory"),
        E("warning_hub", "l2"), E("warning_hub", "l3"), E("warning_hub", "l4"),
        E("datasheet", "purk"),
        E("shipped_project", "far1"),
        *[E(p, "purk") for p in ("p1", "p2", "p3", "p4", "p5")],  # purkinje: 5 in, 1 out
        E("purk", "far2"),
        E("l1", "bridge"), E("bridge", "far1"), E("far1", "far2"),  # bridge path
        E("st", "sa"), E("st", "sb"), E("sa", "sb"),  # stellate triangle, shared top-level tag "ml"
    ]
    from classify import classify_neurons
    from metrics import compute_metrics
    return classify_neurons(compute_metrics(graph(nodes, edges)))


def make_graph_with_node(links):
    content = " ".join(links)
    return graph([mk("only", ext=len(EXTERNAL_URL.findall(content)), content=content)], [])


def make_graph_with_self_link():
    return graph([mk("loop")], [E("loop", "loop")])
