### Task 2: Graph Metrics and Neuron Classification

**Files:**
- Create: `builder/metrics.py`
- Create: `builder/classify.py`
- Create: `builder/tests/test_metrics.py`
- Create: `builder/tests/test_classify.py`
- Modify: `builder/build.py` (call metrics + classify after graph construction)

**Interfaces:**
- Consumes: `build_graph()` output dict from Task 1
- Produces: `compute_metrics(graph: dict) -> dict` adds `metrics` to each node. `classify_neurons(graph: dict) -> dict` adds `neuronType` to each node. Both mutate and return the graph dict.

- [ ] **Step 1: Create test fixture for metrics**

Extend fixtures with a 10-node graph that exercises all classification rules:
- Node with inhibitory outgoing edge → basket
- Node with in-degree=0 and tag `reference` → sensory
- Node with ≥2 external URLs → motor
- Node with fan ratio ≥3:1 and in-degree ≥5 → purkinje
- Node with high betweenness → pyramidal
- Node with high clustering, all neighbors same top-level tag → stellate
- Default node → granule

- [ ] **Step 2: Write failing tests for metrics**

```python
def test_betweenness_centrality():
    g = make_test_graph()  # 10-node fixture
    g = compute_metrics(g)
    hub = next(n for n in g["nodes"] if n["id"] == "hub")
    assert hub["metrics"]["betweenness"] > 0.5

def test_clustering_coefficient():
    g = make_test_graph()
    g = compute_metrics(g)
    clique = next(n for n in g["nodes"] if n["id"] == "clique_member")
    assert clique["metrics"]["clustering"] > 0.6

def test_fan_ratio():
    g = make_test_graph()
    g = compute_metrics(g)
    integrator = next(n for n in g["nodes"] if n["id"] == "integrator")
    assert integrator["metrics"]["fanRatio"] >= 3.0
```

- [ ] **Step 3: Implement `metrics.py`**

`compute_metrics(graph: dict) -> dict`:
1. Build adjacency lists (directed) from edges
2. **Betweenness centrality:** Use Brandes' algorithm (or `networkx.betweenness_centrality` if available as optional dep, with a pure-Python fallback for environments without it). Normalize to [0, 1].
3. **Clustering coefficient:** For each node, count edges between its neighbors divided by possible edges. Use undirected view.
4. **In-degree, out-degree:** Direct count from edge lists.
5. **Fan ratio:** `in_degree / max(out_degree, 1)`
6. Add `metrics` dict to each node: `{inDegree, outDegree, betweenness, clustering, fanRatio}`

- [ ] **Step 4: Run metrics tests**

Run: `python -m pytest tests/test_metrics.py -v`
Expected: PASS

- [ ] **Step 5: Write failing tests for classification**

```python
def test_basket_cell_rule():
    g = make_classified_graph()
    node = next(n for n in g["nodes"] if n["id"] == "warning_node")
    assert node["neuronType"] == "basket"

def test_sensory_drg_rule():
    g = make_classified_graph()
    node = next(n for n in g["nodes"] if n["id"] == "datasheet")
    assert node["neuronType"] == "sensory"

def test_motor_neuron_rule():
    g = make_classified_graph()
    node = next(n for n in g["nodes"] if n["id"] == "shipped_project")
    assert node["neuronType"] == "motor"

def test_classification_order_first_match_wins():
    """A node matching both basket (rule 1) and pyramidal (rule 5) should be basket."""
    g = make_classified_graph()
    node = next(n for n in g["nodes"] if n["id"] == "warning_hub")
    assert node["neuronType"] == "basket"

def test_default_is_granule():
    g = make_classified_graph()
    node = next(n for n in g["nodes"] if n["id"] == "plain_note")
    assert node["neuronType"] == "granule"

def test_external_url_special_chars():
    """URLs with & ? = must be counted as one URL, not split."""
    g = make_graph_with_node(links=["[x](https://example.com/path?a=1&b=2)", "[y](https://other.com)"])
    g = compute_metrics(g)
    g = classify_neurons(g)
    node = g["nodes"][0]
    assert node["neuronType"] == "motor"  # 2 external URLs

def test_self_link_metrics():
    """Self-referencing node must not crash metrics computation."""
    g = make_graph_with_self_link()
    g = compute_metrics(g)  # should complete without error
    node = g["nodes"][0]
    assert "betweenness" in node["metrics"]
```

- [ ] **Step 6: Implement `classify.py`**

`classify_neurons(graph: dict) -> dict`:
Evaluate rules in order per node (first match wins):
1. Has ≥1 inhibitory outgoing edge → `"basket"`
2. In-degree = 0 AND any tag in `{"external", "photo", "datasheet", "reference"}` → `"sensory"`
3. `externalUrlCount >= 2` → `"motor"` (count set by build.py in Task 1)
4. `fanRatio >= 3.0 AND inDegree >= 5` → `"purkinje"`
5. Betweenness in top 15% of all nodes → `"pyramidal"` (compute threshold from `sorted(betweenness_values)[int(0.85 * n)]`)
6. Clustering in top 25% AND all neighbors share same top-level tag (prefix before first `/`) → `"stellate"`
7. Default → `"granule"`

Add `classificationReason` string to each node explaining which rule matched and the triggering metric value.

- [ ] **Step 7: Run classification tests**

Run: `python -m pytest tests/test_classify.py -v`
Expected: PASS

- [ ] **Step 8: Wire metrics + classify into build.py**

After `build_graph()`, call `compute_metrics(g)` then `classify_neurons(g)`. Add `externalUrlCount` field during graph construction (Task 1 already counts external URLs).

- [ ] **Step 9: Run all builder tests**

Run: `python -m pytest builder/tests/ -v`
Expected: ALL PASS

- [ ] **Step 10: Commit**

```bash
git add builder/metrics.py builder/classify.py builder/tests/
git commit -m "feat: graph metrics (betweenness, clustering, fan ratio) and neuron classification"
```

---

