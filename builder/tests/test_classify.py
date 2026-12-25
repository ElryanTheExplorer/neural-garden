from classify import classify_neurons
from graphs import E, make_classified_graph, make_graph_with_node, make_graph_with_self_link, mk, graph
from metrics import compute_metrics


def get(g, nid):
    return next(n for n in g["nodes"] if n["id"] == nid)


def test_basket_cell_rule():
    assert get(make_classified_graph(), "warning_node")["neuronType"] == "basket"


def test_sensory_drg_rule():
    assert get(make_classified_graph(), "datasheet")["neuronType"] == "sensory"


def test_motor_neuron_rule():
    assert get(make_classified_graph(), "shipped_project")["neuronType"] == "motor"


def test_purkinje_rule():
    n = get(make_classified_graph(), "purk")
    assert n["neuronType"] == "purkinje" and "rule 4" in n["classificationReason"]


def test_pyramidal_rule():
    assert get(make_classified_graph(), "bridge")["neuronType"] == "pyramidal"


def test_stellate_rule():
    assert get(make_classified_graph(), "st")["neuronType"] == "stellate"


def test_stellate_requires_shared_top_level_tag():
    nodes = [mk("a", ["x/1"]), mk("b", ["y/1"]), mk("c", ["z"])]
    g = classify_neurons(compute_metrics(graph(nodes, [E("a", "b"), E("b", "c"), E("a", "c")])))
    assert all(n["neuronType"] == "granule" for n in g["nodes"])


def test_classification_order_first_match_wins():
    """A top-15% betweenness hub (pyramidal-eligible, rule 5) with an inhibitory edge is basket (rule 1)."""
    def run(kind):
        nodes = [mk(i) for i in ("hub", "a", "b", "c", "d", "e")]
        edges = [E("hub", "a", kind), E("hub", "b"), E("hub", "c"), E("hub", "d"), E("hub", "e")]
        return get(classify_neurons(compute_metrics(graph(nodes, edges))), "hub")

    control = run("excitatory")
    assert control["neuronType"] == "pyramidal"  # without the inhibitory edge, rule 5 matches
    hub = run("inhibitory")
    assert hub["metrics"]["betweenness"] == control["metrics"]["betweenness"] > 0
    assert hub["neuronType"] == "basket" and "rule 1" in hub["classificationReason"]


def test_default_is_granule():
    assert get(make_classified_graph(), "plain_note")["neuronType"] == "granule"


def test_every_node_has_reason():
    g = make_classified_graph()
    assert all(n["classificationReason"].startswith("rule ") for n in g["nodes"])


def test_all_zero_metrics_do_not_make_everyone_pyramidal():
    g = classify_neurons(compute_metrics(graph([mk("a"), mk("b")], [])))
    assert {n["neuronType"] for n in g["nodes"]} == {"granule"}


def test_external_url_special_chars():
    """URLs with & ? = must be counted as one URL, not split."""
    g = make_graph_with_node(links=["[x](https://example.com/path?a=1&b=2)", "[y](https://other.com)"])
    g = classify_neurons(compute_metrics(g))
    assert g["nodes"][0]["externalUrlCount"] == 2
    assert g["nodes"][0]["neuronType"] == "motor"


def test_self_link_classifies():
    g = classify_neurons(compute_metrics(make_graph_with_self_link()))
    assert g["nodes"][0]["neuronType"] == "granule"
