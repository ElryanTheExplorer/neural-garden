"""Graph metrics for the neural-garden graph. Stdlib only (Brandes betweenness in pure Python).

Degrees are directed. Betweenness and clustering use the undirected view of the graph (a
note is a bridge/cluster member regardless of link direction). Self-links, duplicate edges
and edges to unknown nodes are ignored.
"""
from collections import deque


def _structure(graph: dict):
    ids = [n["id"] for n in graph["nodes"]]
    known = set(ids)
    directed = {(e["source"], e["target"]) for e in graph["edges"]
                if e["source"] != e["target"] and e["source"] in known and e["target"] in known}
    in_deg, out_deg = dict.fromkeys(ids, 0), dict.fromkeys(ids, 0)
    nbrs = {i: set() for i in ids}
    for s, t in directed:
        out_deg[s] += 1
        in_deg[t] += 1
        nbrs[s].add(t)
        nbrs[t].add(s)
    return ids, nbrs, in_deg, out_deg


def neighbors(graph: dict) -> dict:
    """Undirected neighbor sets keyed by node id."""
    return _structure(graph)[1]


def _betweenness(ids, nbrs):
    """Brandes' algorithm, unweighted, undirected; normalized to [0, 1]."""
    bc = dict.fromkeys(ids, 0.0)
    for s in ids:
        stack, preds = [], {i: [] for i in ids}
        sigma, dist = dict.fromkeys(ids, 0), dict.fromkeys(ids, -1)
        sigma[s], dist[s] = 1, 0
        q = deque([s])
        while q:
            v = q.popleft()
            stack.append(v)
            for w in nbrs[v]:
                if dist[w] < 0:
                    dist[w] = dist[v] + 1
                    q.append(w)
                if dist[w] == dist[v] + 1:
                    sigma[w] += sigma[v]
                    preds[w].append(v)
        delta = dict.fromkeys(ids, 0.0)
        while stack:
            w = stack.pop()
            for v in preds[w]:
                delta[v] += sigma[v] / sigma[w] * (1 + delta[w])
            if w != s:
                bc[w] += delta[w]
    n = len(ids)
    # each undirected pair is counted from both ends, so divide by 2; max pairs = (n-1)(n-2)/2
    scale = 1.0 / ((n - 1) * (n - 2)) if n > 2 else 0.0
    return {i: min(1.0, bc[i] * scale) for i in ids}


def _clustering(ids, nbrs):
    out = {}
    for i in ids:
        ns = sorted(nbrs[i])
        k = len(ns)
        if k < 2:
            out[i] = 0.0
            continue
        links = sum(1 for a in range(k) for b in range(a + 1, k) if ns[b] in nbrs[ns[a]])
        out[i] = links / (k * (k - 1) / 2)
    return out


def _ordinal(n: int) -> str:
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def compute_metrics(graph: dict) -> dict:
    """Add node["metrics"] = {inDegree, outDegree, betweenness, clustering, fanRatio}. Mutates and returns graph."""
    ids, nbrs, in_deg, out_deg = _structure(graph)
    bc, cc = _betweenness(ids, nbrs), _clustering(ids, nbrs)
    order = sorted(ids, key=lambda i: (-bc[i], i))
    total = len(order)
    rank = {i: f"{_ordinal(r)} of {total}" for r, i in enumerate(order, 1)}
    for n in graph["nodes"]:
        i = n["id"]
        n["metrics"] = {
            "inDegree": in_deg[i],
            "outDegree": out_deg[i],
            "betweenness": round(bc[i], 6),
            "clustering": round(cc[i], 6),
            "fanRatio": in_deg[i] / max(out_deg[i], 1),
            "rank": rank[i],
        }
    return graph
