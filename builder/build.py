#!/usr/bin/env python3
"""Build the neural-garden graph (nodes + edges) from an Obsidian vault.

Reuses the vault's own publish.py (Vault, frontmatter, LINK, excluded, as_list) so the
publish rules are applied exactly as the site exporter applies them. Stdlib only.

  build.py --vault PATH --site elryan --out site/data/graph.json [--private site/data/graph-private.json]
"""
import argparse, importlib.util, json, re, sys, tomllib
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from metrics import compute_metrics  # noqa: E402
from classify import classify_neurons  # noqa: E402

PUBLISH_PY = Path("/media/elryan/The Arxives/Private/Documents/Zettelkasten/.publish/publish.py")

INHIBITORY_TAGS = {"anti-pattern", "failed", "warning"}
MODULATORY_TAGS = {"technique", "skill"}
EXTERNAL_URL = re.compile(r"\[[^\]]*\]\((https?://[^)\s]+)\)")


def load_publish(vault_path: Path, publish_py: Path = PUBLISH_PY):
    """Import a fresh copy of publish.py bound to vault_path's rules (it reads globals at import)."""
    publish_py = Path(publish_py)
    if not publish_py.is_file():
        raise FileNotFoundError(f"publish.py not found at {publish_py} (use --publish-py)")
    spec = importlib.util.spec_from_file_location("_vault_publish", publish_py)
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


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "note"


def tags_of(fm: dict) -> list:
    t = fm.get("Tags") or fm.get("tags") or []
    return [str(x) for x in as_list_(t)]


def as_list_(v):
    if v is None:
        return []
    if isinstance(v, str):
        return [v]
    try:
        return list(v)
    except TypeError:
        return [str(v)]


def edge_type(src_tags, dst_tags) -> str:
    s, d = {t.lower() for t in src_tags}, {t.lower() for t in dst_tags}
    if (s | d) & MODULATORY_TAGS:
        return "modulatory"
    if s & INHIBITORY_TAGS:
        return "inhibitory"
    return "excitatory"


def build_graph(vault_path, site: str, private: bool = False, publish_py=PUBLISH_PY) -> dict:
    vault_path = Path(vault_path).resolve()
    pub = load_publish(vault_path, publish_py)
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
        bang, target, alias = m.group(1), m.group(2), m.group(4)
        if tgt and not tgt.endswith(".md"):  # attachment
            return (alias or "") if pub.excluded(tgt) else m.group(0)
        if tgt in keep_set:
            return m.group(0)
        if bang:  # embed of an unpublished note: strip entirely
            return ""
        return alias or Path(target).name  # unpublished note: plain text, no link

    nodes, edges, seen = [], [], set()
    for r in keep:
        fm, text = v.notes[r]
        parts, last = [], 0
        for m, tgt in v.links(r):
            parts += [text[last:m.start()], rewrite(m, tgt)]
            last = m.end()
            if tgt in keep_set and tgt != r and (r, tgt) not in seen:
                seen.add((r, tgt))
                edges.append((r, tgt))
        text = "".join(parts) + text[last:]
        _, body = pub.frontmatter(text)
        stem = Path(r).stem
        nodes.append({
            "id": ids[r],
            "title": fm.get("Title") or fm.get("title") or stem,
            "tags": tags_of(fm),
            "slug": fm.get("Slug") or ids[r],
            "excerpt": body[:200],
            "content": body,
            "externalUrlCount": len(EXTERNAL_URL.findall(body)),
            "lastModified": datetime.fromtimestamp((vault_path / r).stat().st_mtime, timezone.utc).isoformat(),
        })

    tags = {ids[r]: tags_of(v.notes[r][0]) for r in keep}
    out_edges = [{"source": ids[a], "target": ids[b], "type": edge_type(tags[ids[a]], tags[ids[b]])}
                 for a, b in edges]
    return {"nodes": nodes, "edges": out_edges,
            "meta": {"generated": datetime.now(timezone.utc).isoformat(),
                     "nodeCount": len(nodes), "edgeCount": len(out_edges)}}


def enrich(graph: dict) -> dict:
    """Metrics + neuron types, computed independently per graph (public vs private)."""
    return classify_neurons(compute_metrics(graph))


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
    g = enrich(build_graph(a.vault, a.site, publish_py=a.publish_py))
    write_json(a.out, g)
    print(f"{a.out}: {g['meta']['nodeCount']} nodes, {g['meta']['edgeCount']} edges")
    if a.private:
        p = enrich(build_graph(a.vault, a.site, private=True, publish_py=a.publish_py))
        write_json(a.private, p)
        print(f"{a.private}: {p['meta']['nodeCount']} nodes, {p['meta']['edgeCount']} edges")


if __name__ == "__main__":
    main()
