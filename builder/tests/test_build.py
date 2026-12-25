import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build import build_graph, main  # noqa: E402

FIXTURE_PATH = Path(__file__).resolve().parent / "fixtures"


def node(g, nid):
    return next(n for n in g["nodes"] if n["id"] == nid)


def test_build_graph_filters_correctly():
    g = build_graph(FIXTURE_PATH, "elryan")
    ids = {n["id"] for n in g["nodes"]}
    assert {"alpha", "beta", "gamma"} <= ids
    assert "private" not in ids
    assert "excluded" not in ids


def test_edges_only_between_published():
    g = build_graph(FIXTURE_PATH, "elryan")
    ids = {n["id"] for n in g["nodes"]}
    assert "private" not in {e["source"] for e in g["edges"]}
    assert all(e["source"] in ids and e["target"] in ids for e in g["edges"])
    assert {("alpha", "beta"), ("alpha", "gamma"), ("beta", "alpha")} <= {(e["source"], e["target"]) for e in g["edges"]}


def test_wikilinks_to_unpublished_stripped():
    alpha = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
    assert "[[private" not in alpha["content"]
    assert "private" in alpha["content"]
    assert "a secret friend" in alpha["content"]
    assert "[[beta]]" in alpha["content"]


def test_no_frontmatter_note_skipped():
    assert "nofm" not in {n["id"] for n in build_graph(FIXTURE_PATH, "elryan")["nodes"]}


def test_self_link_does_not_crash():
    g = build_graph(FIXTURE_PATH, "elryan")
    assert node(g, "selflink")
    assert not [e for e in g["edges"] if e["source"] == e["target"]]


def test_empty_graph():
    g = build_graph(FIXTURE_PATH, "nonexistent_site")
    assert g["nodes"] == []
    assert g["meta"]["nodeCount"] == 0


def test_external_urls_counted_as_single_urls():
    g = build_graph(FIXTURE_PATH, "elryan")
    assert node(g, "alpha")["externalUrlCount"] == 2
    assert node(g, "beta")["externalUrlCount"] == 0


def test_node_fields():
    n = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
    assert n["tags"] == ["hardware", "audio"]
    assert len(n["excerpt"]) <= 200
    assert n["lastModified"]


def test_edge_types(tmp_path):
    (tmp_path / "publish.toml").write_text('[sites]\ns = "t"\n')
    def w(name, tags, body):
        (tmp_path / f"{name}.md").write_text(f"---\nPublished: true\nSites: [s]\nTags: [{tags}]\n---\n{body}\n")
    w("a", "warning", "[[b]] [[c]]")
    w("b", "plain", "[[a]]")
    w("c", "skill", "")
    types = {(e["source"], e["target"]): e["type"] for e in build_graph(tmp_path, "s")["edges"]}
    assert types[("a", "b")] == "inhibitory"
    assert types[("b", "a")] == "excitatory"
    assert types[("a", "c")] == "modulatory"


def test_private_graph_includes_unpublished():
    g = build_graph(FIXTURE_PATH, "elryan", private=True)
    ids = {n["id"] for n in g["nodes"]}
    assert {"private", "nofm", "alpha"} <= ids
    assert "[[private]]" in node(g, "alpha")["content"]


def test_cli_writes_both_files(tmp_path):
    out, priv = tmp_path / "d" / "graph.json", tmp_path / "d" / "graph-private.json"
    main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(out), "--private", str(priv)])
    assert json.loads(out.read_text())["meta"]["nodeCount"] == 4
    assert json.loads(priv.read_text())["meta"]["nodeCount"] > 4


def test_embed_of_unpublished_note_stripped_entirely():
    alpha = node(build_graph(FIXTURE_PATH, "elryan"), "alpha")
    assert "![[" not in alpha["content"]
    assert "!private" not in alpha["content"]
    assert "Embedded:  end." in alpha["content"]
    assert "![[private]]" in node(build_graph(FIXTURE_PATH, "elryan", private=True), "alpha")["content"]


def test_missing_publish_py_fails_clearly(tmp_path):
    import pytest
    missing = tmp_path / "nope.py"
    with pytest.raises(FileNotFoundError, match="--publish-py"):
        build_graph(FIXTURE_PATH, "elryan", publish_py=missing)
    with pytest.raises(SystemExit):
        main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(tmp_path / "o.json"),
              "--publish-py", str(missing)])


def test_build_main_writes_metrics_and_types(tmp_path):
    out = tmp_path / "g.json"
    main(["--vault", str(FIXTURE_PATH), "--site", "elryan", "--out", str(out)])
    g = json.loads(out.read_text())
    assert all("metrics" in n and "neuronType" in n for n in g["nodes"])
