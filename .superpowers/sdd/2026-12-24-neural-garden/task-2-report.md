# Task 2 report: metrics + classification
Status: DONE_WITH_CONCERNS. Commit ebaf8d9. 32 tests pass (builder/tests).

Files: builder/metrics.py, builder/classify.py, builder/tests/{graphs,test_metrics,test_classify}.py, test_build.py (+1 test), build.py (enrich() called in main for public and private graphs independently).

Decisions / deviations:
- Betweenness uses the undirected view (Brandes, pure Python, normalized to [0,1]). Directed betweenness cannot reach the brief's hub > 0.5 threshold in a 10-node graph. Degrees remain directed.
- Rules 5 and 6 additionally require the metric > 0, so all-zero graphs do not classify every node as pyramidal/stellate (ties at threshold 0).
- Stellate "neighbors share top-level tag" = every neighbor has at least one common top-level tag (intersection non-empty); neighbors are undirected.
- Self-links, duplicate edges, edges to unknown ids are ignored in metrics.
- compute_metrics/classify are wired in main(), not inside build_graph(), so Task 1 build_graph tests/output are unchanged.
- Brief's helper fixtures are in tests/graphs.py (in-memory). networkx cross-check not run (not installed).
