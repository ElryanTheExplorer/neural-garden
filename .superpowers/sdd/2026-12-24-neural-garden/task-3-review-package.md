# Review Package — Task 3: Neuron Sprites

## Commits
33b97a4 feat: neuron morphology sprites (hand-drawn schematic fallback) with attribution

## Stat
 builder/sprites.py               | 188 +++++++++++++++++++++++++++++++++++++++
 site/about.html                  |  27 ++++++
 site/data/neuron-types.json      |  72 +++++++++++++++
 site/sprites/basket-mid.svg      |   1 +
 site/sprites/basket-small.svg    |   1 +
 site/sprites/basket.svg          |   1 +
 site/sprites/granule-mid.svg     |   1 +
 site/sprites/granule-small.svg   |   1 +
 site/sprites/granule.svg         |   1 +
 site/sprites/motor-mid.svg       |   1 +
 site/sprites/motor-small.svg     |   1 +
 site/sprites/motor.svg           |   1 +
 site/sprites/purkinje-mid.svg    |   1 +
 site/sprites/purkinje-small.svg  |   1 +
 site/sprites/purkinje.svg        |   1 +
 site/sprites/pyramidal-mid.svg   |   1 +
 site/sprites/pyramidal-small.svg |   1 +
 site/sprites/pyramidal.svg       |   1 +
 site/sprites/sensory-mid.svg     |   1 +
 site/sprites/sensory-small.svg   |   1 +
 site/sprites/sensory.svg         |   1 +
 site/sprites/stellate-mid.svg    |   1 +
 site/sprites/stellate-small.svg  |   1 +
 site/sprites/stellate.svg        |   1 +
 24 files changed, 308 insertions(+)

## Full Diff
diff --git a/builder/sprites.py b/builder/sprites.py
new file mode 100644
index 0000000..7e6e90f
--- /dev/null
+++ b/builder/sprites.py
@@ -0,0 +1,188 @@
+"""Neuron morphology sprite generator.
+
+Writes 7 cell types x 3 zoom levels (full / -mid / -small) of 100x100 SVGs.
+
+Provenance: the NeuroMorpho.Org SWC pipeline (download -> 2D projection ->
+Douglas-Peucker -> normalise) was NOT used. These are hand-designed schematic
+drawings, parametrically generated here so the process is reproducible. They
+follow the classical morphology described in:
+  - Ramon y Cajal, S. (1909/1911) Histologie du systeme nerveux de l'homme et
+    des vertebres (pyramidal, Purkinje, granule, basket, DRG pseudounipolar).
+  - Kandel et al., Principles of Neural Science (cell-type morphology).
+Each is a diagram, not a reconstruction of a specific cell.
+
+Detail levels: every element carries a level (1 = kept in all variants,
+2 = mid and full, 3 = full only).  small = level 1, mid = levels 1-2.
+
+Usage: python builder/sprites.py --out site/sprites/
+"""
+from __future__ import annotations
+
+import argparse
+import math
+import random
+from pathlib import Path
+
+COLORS = {
+    "pyramidal": "#c97b4a",
+    "purkinje": "#8b7ec9",
+    "stellate": "#7eb8a0",
+    "basket": "#bf5a7a",
+    "sensory": "#5a8fbf",
+    "motor": "#c9a84a",
+    "granule": "#9a9a9a",
+}
+
+# element: (kind, level, width, data); kind "p" = stroked path, "s" = filled soma
+Elem = tuple
+
+
+def f(v: float) -> str:
+    return f"{v:.1f}".rstrip("0").rstrip(".")
+
+
+def circ(cx, cy, r) -> str:
+    return (f"M{f(cx - r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx + r)} {f(cy)}"
+            f"A{f(r)} {f(r)} 0 1 0 {f(cx - r)} {f(cy)}Z")
+
+
+def seg(x1, y1, x2, y2) -> str:
+    return f"M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}"
+
+
+def tree(out, x, y, ang, length, depth, max_depth, rng, spread, ratio=0.78, w0=2.0,
+         lvl_of=lambda d: 1 if d <= 2 else 2 if d <= 4 else 3, jitter=0.25):
+    """Recursive bifurcating dendrite; angle in degrees, 0 = up."""
+    if depth > max_depth:
+        return
+    rad = math.radians(ang)
+    x2, y2 = x + length * math.sin(rad), y - length * math.cos(rad)
+    out.append(("p", lvl_of(depth), max(0.6, w0 * (0.8 ** depth)), seg(x, y, x2, y2)))
+    for sgn in (-1, 1):
+        da = spread * (1 + rng.uniform(-jitter, jitter))
+        tree(out, x2, y2, ang + sgn * da, length * ratio * (1 + rng.uniform(-jitter, jitter)),
+             depth + 1, max_depth, rng, spread, ratio, w0, lvl_of, jitter)
+
+
+def pyramidal() -> list[Elem]:
+    e: list[Elem] = [("s", 1, 0, "M50 44L61 67Q50 70 39 67Z")]
+    e += [("p", 1, 2.6, "M50 46V22"), ("p", 1, 1.4, "M50 22L37 8"), ("p", 1, 1.4, "M50 22L63 8"),
+          ("p", 2, 1.2, "M50 22V6"), ("p", 2, 1.1, "M50 33L36 26"), ("p", 2, 1.1, "M50 33L64 26"),
+          ("p", 3, 0.9, "M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33"
+                        "M64 26L72 24M64 26L68 33")]
+    e += [("p", 1, 1.6, "M41 65L19 72"), ("p", 1, 1.6, "M59 65L81 72"),
+          ("p", 2, 1.2, "M44 68L31 86"), ("p", 2, 1.2, "M56 68L69 86"),
+          ("p", 3, 0.9, "M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95"
+                        "M30 78L22 80M70 78L78 80")]
+    e += [("p", 1, 1, "M50 68V99")]  # axon
+    return e
+
+
+def purkinje() -> list[Elem]:
+    rng = random.Random(7)
+    e: list[Elem] = [("s", 1, 0, circ(50, 84, 6))]
+    e += [("p", 1, 2.8, "M50 78V62"), ("p", 1, 1, "M50 90V99")]
+    # flat, fan-shaped espalier tree: narrow spread, many orders
+    tree(e, 50, 62, 0, 13, 0, 6, rng, spread=22, ratio=0.82, w0=2.2)
+    tree(e, 50, 62, -22, 10, 1, 4, rng, spread=26, ratio=0.80, w0=1.6)
+    tree(e, 50, 62, 22, 10, 1, 4, rng, spread=26, ratio=0.80, w0=1.6)
+    return e
+
+
+def stellate() -> list[Elem]:
+    rng = random.Random(3)
+    e: list[Elem] = [("s", 1, 0, circ(50, 50, 7))]
+    for i in range(6):
+        ang = i * 60 + rng.uniform(-10, 10)
+        tree(e, 50 + 6 * math.sin(math.radians(ang)), 50 - 6 * math.cos(math.radians(ang)),
+             ang, 15, 0, 2, rng, spread=32, ratio=0.72, w0=1.8,
+             lvl_of=lambda d: 1 if d == 0 else 2 if d == 1 else 3)
+    e.append(("p", 3, 0.7, "M50 57Q46 70 52 78T48 92"))  # fine local axon
+    return e
+
+
+def basket() -> list[Elem]:
+    e: list[Elem] = [("s", 1, 0, circ(50, 34, 7))]
+    e += [("p", 1, 1.6, "M43 33L26 20"), ("p", 1, 1.6, "M57 33L74 20"), ("p", 1, 1.4, "M50 28V12"),
+          ("p", 2, 1, "M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5")]
+    # long transverse axon with descending collaterals ending in pericellular baskets
+    e += [("p", 1, 1.3, "M42 38L18 52L4 52"), ("p", 1, 1.3, "M58 38L82 52L96 52")]
+    e += [("p", 1, 1, "M24 52V76M76 52V76"), ("p", 2, 1, "M40 49V76M60 49V76"),
+          ("p", 1, 1, circ(24, 76, 5) + circ(76, 76, 5)),
+          ("p", 2, 1, circ(40, 76, 5) + circ(60, 76, 5)),
+          ("p", 3, 0.8, "M24 81V90M76 81V90M40 81V92M60 81V92")]
+    return e
+
+
+def sensory() -> list[Elem]:
+    """DRG pseudounipolar: soma sits OFF the axis on a short stem (T-junction)."""
+    e: list[Elem] = [("s", 1, 0, circ(24, 52, 11))]
+    # stem with initial glomerulus-like coil, meeting the through-axon at the T
+    e += [("p", 1, 1.8, "M35 52C39 44 43 60 48 52S54 47 62 52")]
+    e += [("p", 1, 2.2, "M62 99V52"), ("p", 1, 2.2, "M62 52V4")]  # peripheral | central
+    e += [("p", 2, 1.2, "M62 8L52 2M62 8L72 2M62 14L54 10M62 14L70 10"),
+          ("p", 2, 1.2, "M62 92L52 97M62 92L72 97"),
+          ("p", 3, 0.9, "M52 2L47 4M72 2L77 4M52 97L47 99M72 97L77 99")]
+    return e
+
+
+def motor() -> list[Elem]:
+    e: list[Elem] = [("s", 1, 0, "M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z")]
+    e += [("p", 1, 2, "M28 34L12 18"), ("p", 1, 2, "M44 31L56 14"), ("p", 1, 2, "M24 44L8 50"),
+          ("p", 2, 1.2, "M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44"),
+          ("p", 3, 0.9, "M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8")]
+    # axon: hillock, then myelinated internodes with nodes of Ranvier (gaps)
+    e += [("p", 1, 1.2, "M44 44L52 56")]
+    e += [("p", 1, 5, "M54 59L64 72M66 74L76 86"), ("p", 2, 5, "M78 88L90 97")]
+    e += [("p", 3, 1.2, "M64 72L66 74M76 86L78 88")]
+    return e
+
+
+def granule() -> list[Elem]:
+    e: list[Elem] = [("s", 1, 0, circ(50, 56, 8))]
+    # short claw-ended dendrites (3-4) below, ascending axon splitting into parallel fibres
+    e += [("p", 1, 1.4, "M45 62L34 76M50 64V80M55 62L66 76"),
+          ("p", 2, 1.1, "M34 76L26 74M34 76L36 84M50 80L46 88M50 80L54 88M66 76L74 74M66 76L64 84"),
+          ("p", 3, 0.9, "M26 74L22 80M36 84L32 88M46 88L42 90M54 88L58 90M74 74L78 80M64 84L68 88")]
+    e += [("p", 1, 1.4, "M50 48V20"), ("p", 1, 1.4, "M8 20H92")]
+    e += [("p", 2, 1, "M8 20L4 24M92 20L96 24")]
+    return e
+
+
+BUILDERS = {"pyramidal": pyramidal, "purkinje": purkinje, "stellate": stellate,
+            "basket": basket, "sensory": sensory, "motor": motor, "granule": granule}
+VARIANTS = {"": 3, "-mid": 2, "-small": 1}
+
+
+def render(kind: str, maxlevel: int) -> str:
+    color = COLORS[kind]
+    scale = {3: 1.0, 2: 1.15, 1: 1.7}[maxlevel]
+    parts = []
+    for typ, lvl, w, d in BUILDERS[kind]():
+        if lvl > maxlevel:
+            continue
+        if typ == "s":
+            parts.append(f'<path d="{d}" fill="{color}" stroke="none"/>')
+        else:
+            parts.append(f'<path d="{d}" stroke-width="{f(w * scale)}"/>')
+    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" '
+            f'stroke="{color}" stroke-linecap="round" stroke-linejoin="round">'
+            + "".join(parts) + "</svg>\n")
+
+
+def generate_sprites(output_dir: Path) -> list[Path]:
+    output_dir.mkdir(parents=True, exist_ok=True)
+    written = []
+    for kind in BUILDERS:
+        for suffix, lvl in VARIANTS.items():
+            p = output_dir / f"{kind}{suffix}.svg"
+            p.write_text(render(kind, lvl))
+            written.append(p)
+    return written
+
+
+if __name__ == "__main__":
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--out", type=Path, default=Path("site/sprites"))
+    for p in generate_sprites(ap.parse_args().out):
+        print(p, p.stat().st_size)
diff --git a/site/about.html b/site/about.html
new file mode 100644
index 0000000..1274232
--- /dev/null
+++ b/site/about.html
@@ -0,0 +1,27 @@
+<!DOCTYPE html>
+<html lang="en">
+<head>
+<meta charset="utf-8">
+<meta name="viewport" content="width=device-width, initial-scale=1">
+<title>About - Neural Garden</title>
+<style>
+body{background:#14141a;color:#d8d8e0;font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:3rem auto;padding:0 1rem}
+a{color:#7eb8a0}h1,h2{font-weight:600}code{color:#c9a84a}
+</style>
+</head>
+<body>
+<h1>About the Neural Garden</h1>
+<p>Each note in this garden is drawn as a neuron. Its shape is chosen from the note's position in the link graph (bridges, integrators, local clusters, and so on). The mapping is morphological and functional, not pharmacological: for example, Purkinje cells are GABAergic, but are used here as "integrators" because of their enormous dendritic trees.</p>
+
+<h2>Sprites</h2>
+<p>The neuron sprites are schematic hand-drawn diagrams generated by <code>builder/sprites.py</code>. They follow classical morphology (Ram&oacute;n y Cajal's drawings; <em>Principles of Neural Science</em>, Kandel et al.) and are not reconstructions of specific cells. They are not copied from or derived from NeuroMorpho.Org or Allen Institute files.</p>
+
+<h2>Data sources and attribution</h2>
+<ul>
+<li><a href="https://neuromorpho.org">NeuroMorpho.Org</a>, the open archive of digitally reconstructed neurons, informed the choice of reference morphologies. Please cite: Ascoli GA, Donohue DE, Halavi M (2007). NeuroMorpho.Org: a central resource for neuronal morphologies. <em>J Neurosci</em> 27(35):9247-9251. <a href="https://doi.org/10.1523/JNEUROSCI.2055-07.2007">doi:10.1523/JNEUROSCI.2055-07.2007</a>. Individual reconstructions, if used, must be credited to their original authors.</li>
+<li><a href="https://celltypes.brain-map.org">Allen Cell Types Database</a>, &copy; Allen Institute for Brain Science, informed the cell-type descriptions and firing patterns. Allen Institute data are made available under the <a href="https://alleninstitute.org/terms-of-use/">Allen Institute Terms of Use</a>. Please cite: Allen Institute for Brain Science (2015). Allen Cell Types Database. Available from <a href="https://celltypes.brain-map.org">celltypes.brain-map.org</a>.</li>
+<li>Kandel ER, et al. <em>Principles of Neural Science</em>, McGraw-Hill; Ram&oacute;n y Cajal S (1909-1911), <em>Histologie du syst&egrave;me nerveux de l'homme et des vert&eacute;br&eacute;s</em>.</li>
+</ul>
+<p><a href="index.html">Back to the garden</a></p>
+</body>
+</html>
diff --git a/site/data/neuron-types.json b/site/data/neuron-types.json
new file mode 100644
index 0000000..808110c
--- /dev/null
+++ b/site/data/neuron-types.json
@@ -0,0 +1,72 @@
+{
+  "pyramidal": {
+    "name": "Pyramidal Cell",
+    "description": "A principal cortical neuron with a triangular soma, a single thick apical dendrite ascending toward the pial surface, and a skirt of basal dendrites. Its long axon projects out of the local circuit, making it the brain's main long-range broadcaster. Here it marks notes that bridge otherwise separate regions of the graph.",
+    "layer": "Cortical Layers II/III and V",
+    "neurotransmitter": "Glutamate (excitatory)",
+    "firingPattern": "Regular spiking (adapting)",
+    "synapticInputs": "~10,000",
+    "color": "#c97b4a",
+    "classificationRule": "Betweenness centrality in the top 15% of the graph (a bridge between clusters)."
+  },
+  "purkinje": {
+    "name": "Purkinje Cell",
+    "description": "A large cerebellar neuron whose flat, fan-shaped dendritic tree is among the most elaborate in the nervous system, receiving input from up to ~200,000 parallel-fibre synapses. Mapped here by morphology and integrative role (many inputs converging onto one cell), not by transmitter: Purkinje cells are in fact GABAergic.",
+    "layer": "Cerebellar Purkinje cell layer (between molecular and granular layers)",
+    "neurotransmitter": "GABA (inhibitory)",
+    "firingPattern": "Simple spikes (tonic, 50-100 Hz) plus climbing-fibre complex spikes",
+    "synapticInputs": "~200,000",
+    "color": "#8b7ec9",
+    "classificationRule": "Fan-in ratio >= 3.0 and at least 5 incoming links (an integrator of many sources)."
+  },
+  "stellate": {
+    "name": "Stellate Cell",
+    "description": "A small interneuron with a roughly star-shaped arrangement of short, radiating dendrites and a local axon. It stays inside its own neighbourhood, wiring tightly connected local groups.",
+    "layer": "Cerebellar molecular layer / cortical layer IV (spiny stellate)",
+    "neurotransmitter": "GABA (inhibitory) in cerebellum; glutamate (excitatory) for cortical spiny stellate",
+    "firingPattern": "Regular or fast spiking, local",
+    "synapticInputs": "~1,000-5,000",
+    "color": "#7eb8a0",
+    "classificationRule": "Clustering coefficient in the top 25% and all neighbours share a top-level tag (a tight local cluster)."
+  },
+  "basket": {
+    "name": "Basket Cell",
+    "description": "An interneuron with a long, mostly transverse axon whose collaterals wrap around the somata of target cells in basket-like terminals. It exerts powerful perisomatic inhibition and sculpts the activity of its targets.",
+    "layer": "Cerebellar molecular layer (lower); cortical layers II-VI (large basket cells)",
+    "neurotransmitter": "GABA (inhibitory)",
+    "firingPattern": "Fast spiking (parvalbumin-positive in cortex)",
+    "synapticInputs": "~2,000-6,000",
+    "color": "#bf5a7a",
+    "classificationRule": "Has at least one outgoing inhibitory edge."
+  },
+  "sensory": {
+    "name": "Sensory Neuron (DRG)",
+    "description": "A dorsal root ganglion cell is pseudounipolar: its soma sits off to the side on a single short stem that forks in a T-junction into a peripheral process and a central process, so signals bypass the soma. It carries information from the outside world into the nervous system.",
+    "layer": "Dorsal root ganglion (peripheral nervous system)",
+    "neurotransmitter": "Glutamate (excitatory); some peptides such as substance P",
+    "firingPattern": "Tonic or rapidly adapting, stimulus-dependent",
+    "synapticInputs": "Few (receives sensory transduction, not synaptic input)",
+    "color": "#5a8fbf",
+    "classificationRule": "No incoming links and tagged external, photo, datasheet or reference (a note that brings in outside information)."
+  },
+  "motor": {
+    "name": "Motor Neuron",
+    "description": "A large multipolar spinal or cortical output cell with a big soma, many dendrites and one long myelinated axon that ends on muscle at the neuromuscular junction. It translates integrated signals into action.",
+    "layer": "Ventral horn of spinal cord (alpha motor neuron); cortical layer V (upper motor neuron)",
+    "neurotransmitter": "Acetylcholine at the muscle (excitatory); glutamate for upper motor neurons",
+    "firingPattern": "Regular, rate-coded tonic firing",
+    "synapticInputs": "~10,000",
+    "color": "#c9a84a",
+    "classificationRule": "Links out to two or more external URLs (a note that acts on the outside world)."
+  },
+  "granule": {
+    "name": "Granule Cell",
+    "description": "A very small, numerous neuron with a tiny round soma, a few short claw-ended dendrites and an ascending axon that splits in a T into parallel fibres. Granule cells are the cerebellum's most abundant neuron and the default, ordinary building block here.",
+    "layer": "Cerebellar granular layer; dentate gyrus granule cell layer",
+    "neurotransmitter": "Glutamate (excitatory)",
+    "firingPattern": "Sparse, high-frequency bursts",
+    "synapticInputs": "Few (~4 dendritic claws)",
+    "color": "#9a9a9a",
+    "classificationRule": "Default when no other rule matches."
+  }
+}
\ No newline at end of file
diff --git a/site/sprites/basket-mid.svg b/site/sprites/basket-mid.svg
new file mode 100644
index 0000000..1f9ec7e
--- /dev/null
+++ b/site/sprites/basket-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.8"/><path d="M57 33L74 20" stroke-width="1.8"/><path d="M50 28V12" stroke-width="1.6"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1.1"/><path d="M42 38L18 52L4 52" stroke-width="1.5"/><path d="M58 38L82 52L96 52" stroke-width="1.5"/><path d="M24 52V76M76 52V76" stroke-width="1.1"/><path d="M40 49V76M60 49V76" stroke-width="1.1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1.1"/></svg>
diff --git a/site/sprites/basket-small.svg b/site/sprites/basket-small.svg
new file mode 100644
index 0000000..a458c2b
--- /dev/null
+++ b/site/sprites/basket-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="2.7"/><path d="M57 33L74 20" stroke-width="2.7"/><path d="M50 28V12" stroke-width="2.4"/><path d="M42 38L18 52L4 52" stroke-width="2.2"/><path d="M58 38L82 52L96 52" stroke-width="2.2"/><path d="M24 52V76M76 52V76" stroke-width="1.7"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.7"/></svg>
diff --git a/site/sprites/basket.svg b/site/sprites/basket.svg
new file mode 100644
index 0000000..802bdef
--- /dev/null
+++ b/site/sprites/basket.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.6"/><path d="M57 33L74 20" stroke-width="1.6"/><path d="M50 28V12" stroke-width="1.4"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1"/><path d="M42 38L18 52L4 52" stroke-width="1.3"/><path d="M58 38L82 52L96 52" stroke-width="1.3"/><path d="M24 52V76M76 52V76" stroke-width="1"/><path d="M40 49V76M60 49V76" stroke-width="1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1"/><path d="M24 81V90M76 81V90M40 81V92M60 81V92" stroke-width="0.8"/></svg>
diff --git a/site/sprites/granule-mid.svg b/site/sprites/granule-mid.svg
new file mode 100644
index 0000000..31bb38a
--- /dev/null
+++ b/site/sprites/granule-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#9a9a9a" stroke-linecap="round" stroke-linejoin="round"><path d="M42 56A8 8 0 1 0 58 56A8 8 0 1 0 42 56Z" fill="#9a9a9a" stroke="none"/><path d="M45 62L34 76M50 64V80M55 62L66 76" stroke-width="1.6"/><path d="M34 76L26 74M34 76L36 84M50 80L46 88M50 80L54 88M66 76L74 74M66 76L64 84" stroke-width="1.3"/><path d="M50 48V20" stroke-width="1.6"/><path d="M8 20H92" stroke-width="1.6"/><path d="M8 20L4 24M92 20L96 24" stroke-width="1.1"/></svg>
diff --git a/site/sprites/granule-small.svg b/site/sprites/granule-small.svg
new file mode 100644
index 0000000..66314c9
--- /dev/null
+++ b/site/sprites/granule-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#9a9a9a" stroke-linecap="round" stroke-linejoin="round"><path d="M42 56A8 8 0 1 0 58 56A8 8 0 1 0 42 56Z" fill="#9a9a9a" stroke="none"/><path d="M45 62L34 76M50 64V80M55 62L66 76" stroke-width="2.4"/><path d="M50 48V20" stroke-width="2.4"/><path d="M8 20H92" stroke-width="2.4"/></svg>
diff --git a/site/sprites/granule.svg b/site/sprites/granule.svg
new file mode 100644
index 0000000..9f5e5b0
--- /dev/null
+++ b/site/sprites/granule.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#9a9a9a" stroke-linecap="round" stroke-linejoin="round"><path d="M42 56A8 8 0 1 0 58 56A8 8 0 1 0 42 56Z" fill="#9a9a9a" stroke="none"/><path d="M45 62L34 76M50 64V80M55 62L66 76" stroke-width="1.4"/><path d="M34 76L26 74M34 76L36 84M50 80L46 88M50 80L54 88M66 76L74 74M66 76L64 84" stroke-width="1.1"/><path d="M26 74L22 80M36 84L32 88M46 88L42 90M54 88L58 90M74 74L78 80M64 84L68 88" stroke-width="0.9"/><path d="M50 48V20" stroke-width="1.4"/><path d="M8 20H92" stroke-width="1.4"/><path d="M8 20L4 24M92 20L96 24" stroke-width="1"/></svg>
diff --git a/site/sprites/motor-mid.svg b/site/sprites/motor-mid.svg
new file mode 100644
index 0000000..5df4178
--- /dev/null
+++ b/site/sprites/motor-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2.3"/><path d="M44 31L56 14" stroke-width="2.3"/><path d="M24 44L8 50" stroke-width="2.3"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.4"/><path d="M44 44L52 56" stroke-width="1.4"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5.8"/><path d="M78 88L90 97" stroke-width="5.8"/></svg>
diff --git a/site/sprites/motor-small.svg b/site/sprites/motor-small.svg
new file mode 100644
index 0000000..871a4f4
--- /dev/null
+++ b/site/sprites/motor-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="3.4"/><path d="M44 31L56 14" stroke-width="3.4"/><path d="M24 44L8 50" stroke-width="3.4"/><path d="M44 44L52 56" stroke-width="2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="8.5"/></svg>
diff --git a/site/sprites/motor.svg b/site/sprites/motor.svg
new file mode 100644
index 0000000..29fc33b
--- /dev/null
+++ b/site/sprites/motor.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2"/><path d="M44 31L56 14" stroke-width="2"/><path d="M24 44L8 50" stroke-width="2"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.2"/><path d="M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8" stroke-width="0.9"/><path d="M44 44L52 56" stroke-width="1.2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5"/><path d="M78 88L90 97" stroke-width="5"/><path d="M64 72L66 74M76 86L78 88" stroke-width="1.2"/></svg>
diff --git a/site/sprites/purkinje-mid.svg b/site/sprites/purkinje-mid.svg
new file mode 100644
index 0000000..f9ee9ee
--- /dev/null
+++ b/site/sprites/purkinje-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#8b7ec9" stroke-linecap="round" stroke-linejoin="round"><path d="M44 84A6 6 0 1 0 56 84A6 6 0 1 0 44 84Z" fill="#8b7ec9" stroke="none"/><path d="M50 78V62" stroke-width="3.2"/><path d="M50 90V99" stroke-width="1.1"/><path d="M50 62L50 49" stroke-width="2.5"/><path d="M50 49L47 40.7" stroke-width="2"/><path d="M47 40.7L43.1 36.6" stroke-width="1.6"/><path d="M43.1 36.6L39.1 34.9" stroke-width="1.3"/><path d="M39.1 34.9L35.5 34.5" stroke-width="1"/><path d="M39.1 34.9L36.8 32.3" stroke-width="1"/><path d="M43.1 36.6L41.3 31.2" stroke-width="1.3"/><path d="M41.3 31.2L38.1 27.3" stroke-width="1"/><path d="M41.3 31.2L41.9 27.4" stroke-width="1"/><path d="M47 40.7L47 35.1" stroke-width="1.6"/><path d="M47 35.1L45.9 31.5" stroke-width="1.3"/><path d="M45.9 31.5L44.3 29.1" stroke-width="1"/><path d="M45.9 31.5L46.1 28.6" stroke-width="1"/><path d="M47 35.1L48.3 31.4" stroke-width="1.3"/><path d="M48.3 31.4L48 27.6" stroke-width="1"/><path d="M48.3 31.4L50.3 28.9" stroke-width="1"/><path d="M50 49L53.3 40.6" stroke-width="2"/><path d="M53.3 40.6L54 32.2" stroke-width="1.6"/><path d="M54 32.2L52.4 25.6" stroke-width="1.3"/><path d="M52.4 25.6L48.8 21" stroke-width="1"/><path d="M52.4 25.6L53.3 21.1" stroke-width="1"/><path d="M54 32.2L57.1 26.2" stroke-width="1.3"/><path d="M57.1 26.2L58 21.3" stroke-width="1"/><path d="M57.1 26.2L61.6 21.6" stroke-width="1"/><path d="M53.3 40.6L57.7 36.7" stroke-width="1.6"/><path d="M57.7 36.7L59.5 32.4" stroke-width="1.3"/><path d="M59.5 32.4L59.5 27.9" stroke-width="1"/><path d="M59.5 32.4L62.5 29.8" stroke-width="1"/><path d="M57.7 36.7L62.6 35.1" stroke-width="1.3"/><path d="M62.6 35.1L66.7 32.3" stroke-width="1"/><path d="M62.6 35.1L66.9 35.5" stroke-width="1"/><path d="M50 62L46.3 52.7" stroke-width="1.5"/><path d="M46.3 52.7L40.7 48.2" stroke-width="1.2"/><path d="M40.7 48.2L35.3 46.8" stroke-width="0.9"/><path d="M35.3 46.8L31.7 47.6" stroke-width="0.8"/><path d="M35.3 46.8L31.6 44.4" stroke-width="0.8"/><path d="M40.7 48.2L37.4 42" stroke-width="0.9"/><path d="M37.4 42L33 38.2" stroke-width="0.8"/><path d="M37.4 42L37.7 36.3" stroke-width="0.8"/><path d="M46.3 52.7L46.7 46.6" stroke-width="1.2"/><path d="M46.7 46.6L45.3 42" stroke-width="0.9"/><path d="M45.3 42L43 39.3" stroke-width="0.8"/><path d="M45.3 42L45.6 37.6" stroke-width="0.8"/><path d="M46.7 46.6L49.2 43.1" stroke-width="0.9"/><path d="M49.2 43.1L49.8 39.8" stroke-width="0.8"/><path d="M49.2 43.1L51.5 41.6" stroke-width="0.8"/><path d="M50 62L53.7 52.7" stroke-width="1.5"/><path d="M53.7 52.7L53.7 45.7" stroke-width="1.2"/><path d="M53.7 45.7L51.5 41.4" stroke-width="0.9"/><path d="M51.5 41.4L47.8 38.5" stroke-width="0.8"/><path d="M51.5 41.4L51.8 37.5" stroke-width="0.8"/><path d="M53.7 45.7L56.5 40.3" stroke-width="0.9"/><path d="M56.5 40.3L56.9 36.6" stroke-width="0.8"/><path d="M56.5 40.3L60.8 37" stroke-width="0.8"/><path d="M53.7 52.7L59.4 47.7" stroke-width="1.2"/><path d="M59.4 47.7L61.7 43.2" stroke-width="0.9"/><path d="M61.7 43.2L62.1 38.4" stroke-width="0.8"/><path d="M61.7 43.2L64.4 41.2" stroke-width="0.8"/><path d="M59.4 47.7L64.5 46" stroke-width="0.9"/><path d="M64.5 46L68.1 42.4" stroke-width="0.8"/><path d="M64.5 46L68.4 46.4" stroke-width="0.8"/></svg>
diff --git a/site/sprites/purkinje-small.svg b/site/sprites/purkinje-small.svg
new file mode 100644
index 0000000..e1604a5
--- /dev/null
+++ b/site/sprites/purkinje-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#8b7ec9" stroke-linecap="round" stroke-linejoin="round"><path d="M44 84A6 6 0 1 0 56 84A6 6 0 1 0 44 84Z" fill="#8b7ec9" stroke="none"/><path d="M50 78V62" stroke-width="4.8"/><path d="M50 90V99" stroke-width="1.7"/><path d="M50 62L50 49" stroke-width="3.7"/><path d="M50 49L47 40.7" stroke-width="3"/><path d="M47 40.7L43.1 36.6" stroke-width="2.4"/><path d="M47 40.7L47 35.1" stroke-width="2.4"/><path d="M50 49L53.3 40.6" stroke-width="3"/><path d="M53.3 40.6L54 32.2" stroke-width="2.4"/><path d="M53.3 40.6L57.7 36.7" stroke-width="2.4"/><path d="M50 62L46.3 52.7" stroke-width="2.2"/><path d="M46.3 52.7L40.7 48.2" stroke-width="1.7"/><path d="M46.3 52.7L46.7 46.6" stroke-width="1.7"/><path d="M50 62L53.7 52.7" stroke-width="2.2"/><path d="M53.7 52.7L53.7 45.7" stroke-width="1.7"/><path d="M53.7 52.7L59.4 47.7" stroke-width="1.7"/></svg>
diff --git a/site/sprites/purkinje.svg b/site/sprites/purkinje.svg
new file mode 100644
index 0000000..c68c2c9
--- /dev/null
+++ b/site/sprites/purkinje.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#8b7ec9" stroke-linecap="round" stroke-linejoin="round"><path d="M44 84A6 6 0 1 0 56 84A6 6 0 1 0 44 84Z" fill="#8b7ec9" stroke="none"/><path d="M50 78V62" stroke-width="2.8"/><path d="M50 90V99" stroke-width="1"/><path d="M50 62L50 49" stroke-width="2.2"/><path d="M50 49L47 40.7" stroke-width="1.8"/><path d="M47 40.7L43.1 36.6" stroke-width="1.4"/><path d="M43.1 36.6L39.1 34.9" stroke-width="1.1"/><path d="M39.1 34.9L35.5 34.5" stroke-width="0.9"/><path d="M35.5 34.5L32.8 35" stroke-width="0.7"/><path d="M32.8 35L31.1 35.8" stroke-width="0.6"/><path d="M32.8 35L30 34.3" stroke-width="0.6"/><path d="M35.5 34.5L33.3 33" stroke-width="0.7"/><path d="M33.3 33L31.7 32.6" stroke-width="0.6"/><path d="M33.3 33L32.2 31.4" stroke-width="0.6"/><path d="M39.1 34.9L36.8 32.3" stroke-width="0.9"/><path d="M36.8 32.3L34.2 31" stroke-width="0.7"/><path d="M34.2 31L32.1 30.7" stroke-width="0.6"/><path d="M34.2 31L32.4 28.8" stroke-width="0.6"/><path d="M36.8 32.3L35.7 29.4" stroke-width="0.7"/><path d="M35.7 29.4L34 27.4" stroke-width="0.6"/><path d="M35.7 29.4L35.9 27" stroke-width="0.6"/><path d="M43.1 36.6L41.3 31.2" stroke-width="1.1"/><path d="M41.3 31.2L38.1 27.3" stroke-width="0.9"/><path d="M38.1 27.3L34.3 24.9" stroke-width="0.7"/><path d="M34.3 24.9L29.7 24.1" stroke-width="0.6"/><path d="M34.3 24.9L31.9 22.1" stroke-width="0.6"/><path d="M38.1 27.3L36.7 24" stroke-width="0.7"/><path d="M36.7 24L34.4 21.4" stroke-width="0.6"/><path d="M36.7 24L37 20.5" stroke-width="0.6"/><path d="M41.3 31.2L41.9 27.4" stroke-width="0.9"/><path d="M41.9 27.4L41.5 24.7" stroke-width="0.7"/><path d="M41.5 24.7L40.4 22.8" stroke-width="0.6"/><path d="M41.5 24.7L41.9 22.5" stroke-width="0.6"/><path d="M41.9 27.4L43.2 25.4" stroke-width="0.7"/><path d="M43.2 25.4L43.5 23.1" stroke-width="0.6"/><path d="M43.2 25.4L44.9 24" stroke-width="0.6"/><path d="M47 40.7L47 35.1" stroke-width="1.4"/><path d="M47 35.1L45.9 31.5" stroke-width="1.1"/><path d="M45.9 31.5L44.3 29.1" stroke-width="0.9"/><path d="M44.3 29.1L42.1 27.3" stroke-width="0.7"/><path d="M42.1 27.3L40.3 26.8" stroke-width="0.6"/><path d="M42.1 27.3L40.9 24.7" stroke-width="0.6"/><path d="M44.3 29.1L43.8 27.1" stroke-width="0.7"/><path d="M43.8 27.1L42.9 25.9" stroke-width="0.6"/><path d="M43.8 27.1L44 25.8" stroke-width="0.6"/><path d="M45.9 31.5L46.1 28.6" stroke-width="0.9"/><path d="M46.1 28.6L45.4 26" stroke-width="0.7"/><path d="M45.4 26L43.8 24" stroke-width="0.6"/><path d="M45.4 26L45.8 23.5" stroke-width="0.6"/><path d="M46.1 28.6L46.8 26.9" stroke-width="0.7"/><path d="M46.8 26.9L47 25.6" stroke-width="0.6"/><path d="M46.8 26.9L48.2 25.7" stroke-width="0.6"/><path d="M47 35.1L48.3 31.4" stroke-width="1.1"/><path d="M48.3 31.4L48 27.6" stroke-width="0.9"/><path d="M48 27.6L46.4 24.9" stroke-width="0.7"/><path d="M46.4 24.9L44 23.2" stroke-width="0.6"/><path d="M46.4 24.9L46.1 22.4" stroke-width="0.6"/><path d="M48 27.6L49.1 24.8" stroke-width="0.7"/><path d="M49.1 24.8L49.2 21.8" stroke-width="0.6"/><path d="M49.1 24.8L51.3 23" stroke-width="0.6"/><path d="M48.3 31.4L50.3 28.9" stroke-width="0.9"/><path d="M50.3 28.9L51.1 27" stroke-width="0.7"/><path d="M51.1 27L50.9 25.2" stroke-width="0.6"/><path d="M51.1 27L52.1 26" stroke-width="0.6"/><path d="M50.3 28.9L52.5 27.5" stroke-width="0.7"/><path d="M52.5 27.5L54.2 25.6" stroke-width="0.6"/><path d="M52.5 27.5L55.1 27.1" stroke-width="0.6"/><path d="M50 49L53.3 40.6" stroke-width="1.8"/><path d="M53.3 40.6L54 32.2" stroke-width="1.4"/><path d="M54 32.2L52.4 25.6" stroke-width="1.1"/><path d="M52.4 25.6L48.8 21" stroke-width="0.9"/><path d="M48.8 21L44.7 18.5" stroke-width="0.7"/><path d="M44.7 18.5L40.3 17.8" stroke-width="0.6"/><path d="M44.7 18.5L42.6 15.2" stroke-width="0.6"/><path d="M48.8 21L47.6 16.4" stroke-width="0.7"/><path d="M47.6 16.4L45 13" stroke-width="0.6"/><path d="M47.6 16.4L48.3 11.9" stroke-width="0.6"/><path d="M52.4 25.6L53.3 21.1" stroke-width="0.9"/><path d="M53.3 21.1L53 17.4" stroke-width="0.7"/><path d="M53 17.4L51.9 15" stroke-width="0.6"/><path d="M53 17.4L53.7 14.2" stroke-width="0.6"/><path d="M53.3 21.1L55.7 17.1" stroke-width="0.7"/><path d="M55.7 17.1L56.4 13.4" stroke-width="0.6"/><path d="M55.7 17.1L58.5 15" stroke-width="0.6"/><path d="M54 32.2L57.1 26.2" stroke-width="1.1"/><path d="M57.1 26.2L58 21.3" stroke-width="0.9"/><path d="M58 21.3L57.1 17.2" stroke-width="0.7"/><path d="M57.1 17.2L55 13.5" stroke-width="0.6"/><path d="M57.1 17.2L57.4 13.3" stroke-width="0.6"/><path d="M58 21.3L60.2 18.3" stroke-width="0.7"/><path d="M60.2 18.3L61.3 14.9" stroke-width="0.6"/><path d="M60.2 18.3L62.7 16.9" stroke-width="0.6"/><path d="M57.1 26.2L61.6 21.6" stroke-width="0.9"/><path d="M61.6 21.6L64.6 16.1" stroke-width="0.7"/><path d="M64.6 16.1L65.1 11.3" stroke-width="0.6"/><path d="M64.6 16.1L68 13.2" stroke-width="0.6"/><path d="M61.6 21.6L66 19.6" stroke-width="0.7"/><path d="M66 19.6L68.3 16.9" stroke-width="0.6"/><path d="M66 19.6L69 19.3" stroke-width="0.6"/><path d="M53.3 40.6L57.7 36.7" stroke-width="1.4"/><path d="M57.7 36.7L59.5 32.4" stroke-width="1.1"/><path d="M59.5 32.4L59.5 27.9" stroke-width="0.9"/><path d="M59.5 27.9L58.2 24.4" stroke-width="0.7"/><path d="M58.2 24.4L55.6 21.8" stroke-width="0.6"/><path d="M58.2 24.4L58.3 21.6" stroke-width="0.6"/><path d="M59.5 27.9L60.6 25" stroke-width="0.7"/><path d="M60.6 25L60.7 22.1" stroke-width="0.6"/><path d="M60.6 25L62.1 23.1" stroke-width="0.6"/><path d="M59.5 32.4L62.5 29.8" stroke-width="0.9"/><path d="M62.5 29.8L64.5 26.4" stroke-width="0.7"/><path d="M64.5 26.4L65 23.5" stroke-width="0.6"/><path d="M64.5 26.4L67 24.3" stroke-width="0.6"/><path d="M62.5 29.8L64.7 28.9" stroke-width="0.7"/><path d="M64.7 28.9L66 27.7" stroke-width="0.6"/><path d="M64.7 28.9L67.1 28.9" stroke-width="0.6"/><path d="M57.7 36.7L62.6 35.1" stroke-width="1.1"/><path d="M62.6 35.1L66.7 32.3" stroke-width="0.9"/><path d="M66.7 32.3L68.8 28.6" stroke-width="0.7"/><path d="M68.8 28.6L69.2 24.5" stroke-width="0.6"/><path d="M68.8 28.6L72.2 26.2" stroke-width="0.6"/><path d="M66.7 32.3L69.7 31.5" stroke-width="0.7"/><path d="M69.7 31.5L71.7 30.2" stroke-width="0.6"/><path d="M69.7 31.5L72.5 31.9" stroke-width="0.6"/><path d="M62.6 35.1L66.9 35.5" stroke-width="0.9"/><path d="M66.9 35.5L69.6 34.6" stroke-width="0.7"/><path d="M69.6 34.6L71 33.2" stroke-width="0.6"/><path d="M69.6 34.6L72.4 34.9" stroke-width="0.6"/><path d="M66.9 35.5L70.2 37.4" stroke-width="0.7"/><path d="M70.2 37.4L72.6 37.6" stroke-width="0.6"/><path d="M70.2 37.4L71.6 39.2" stroke-width="0.6"/><path d="M50 62L46.3 52.7" stroke-width="1.3"/><path d="M46.3 52.7L40.7 48.2" stroke-width="1"/><path d="M40.7 48.2L35.3 46.8" stroke-width="0.8"/><path d="M35.3 46.8L31.7 47.6" stroke-width="0.7"/><path d="M35.3 46.8L31.6 44.4" stroke-width="0.7"/><path d="M40.7 48.2L37.4 42" stroke-width="0.8"/><path d="M37.4 42L33 38.2" stroke-width="0.7"/><path d="M37.4 42L37.7 36.3" stroke-width="0.7"/><path d="M46.3 52.7L46.7 46.6" stroke-width="1"/><path d="M46.7 46.6L45.3 42" stroke-width="0.8"/><path d="M45.3 42L43 39.3" stroke-width="0.7"/><path d="M45.3 42L45.6 37.6" stroke-width="0.7"/><path d="M46.7 46.6L49.2 43.1" stroke-width="0.8"/><path d="M49.2 43.1L49.8 39.8" stroke-width="0.7"/><path d="M49.2 43.1L51.5 41.6" stroke-width="0.7"/><path d="M50 62L53.7 52.7" stroke-width="1.3"/><path d="M53.7 52.7L53.7 45.7" stroke-width="1"/><path d="M53.7 45.7L51.5 41.4" stroke-width="0.8"/><path d="M51.5 41.4L47.8 38.5" stroke-width="0.7"/><path d="M51.5 41.4L51.8 37.5" stroke-width="0.7"/><path d="M53.7 45.7L56.5 40.3" stroke-width="0.8"/><path d="M56.5 40.3L56.9 36.6" stroke-width="0.7"/><path d="M56.5 40.3L60.8 37" stroke-width="0.7"/><path d="M53.7 52.7L59.4 47.7" stroke-width="1"/><path d="M59.4 47.7L61.7 43.2" stroke-width="0.8"/><path d="M61.7 43.2L62.1 38.4" stroke-width="0.7"/><path d="M61.7 43.2L64.4 41.2" stroke-width="0.7"/><path d="M59.4 47.7L64.5 46" stroke-width="0.8"/><path d="M64.5 46L68.1 42.4" stroke-width="0.7"/><path d="M64.5 46L68.4 46.4" stroke-width="0.7"/></svg>
diff --git a/site/sprites/pyramidal-mid.svg b/site/sprites/pyramidal-mid.svg
new file mode 100644
index 0000000..f97aa4f
--- /dev/null
+++ b/site/sprites/pyramidal-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c97b4a" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44L61 67Q50 70 39 67Z" fill="#c97b4a" stroke="none"/><path d="M50 46V22" stroke-width="3"/><path d="M50 22L37 8" stroke-width="1.6"/><path d="M50 22L63 8" stroke-width="1.6"/><path d="M50 22V6" stroke-width="1.4"/><path d="M50 33L36 26" stroke-width="1.3"/><path d="M50 33L64 26" stroke-width="1.3"/><path d="M41 65L19 72" stroke-width="1.8"/><path d="M59 65L81 72" stroke-width="1.8"/><path d="M44 68L31 86" stroke-width="1.4"/><path d="M56 68L69 86" stroke-width="1.4"/><path d="M50 68V99" stroke-width="1.1"/></svg>
diff --git a/site/sprites/pyramidal-small.svg b/site/sprites/pyramidal-small.svg
new file mode 100644
index 0000000..b7baab0
--- /dev/null
+++ b/site/sprites/pyramidal-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c97b4a" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44L61 67Q50 70 39 67Z" fill="#c97b4a" stroke="none"/><path d="M50 46V22" stroke-width="4.4"/><path d="M50 22L37 8" stroke-width="2.4"/><path d="M50 22L63 8" stroke-width="2.4"/><path d="M41 65L19 72" stroke-width="2.7"/><path d="M59 65L81 72" stroke-width="2.7"/><path d="M50 68V99" stroke-width="1.7"/></svg>
diff --git a/site/sprites/pyramidal.svg b/site/sprites/pyramidal.svg
new file mode 100644
index 0000000..3a8d397
--- /dev/null
+++ b/site/sprites/pyramidal.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c97b4a" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44L61 67Q50 70 39 67Z" fill="#c97b4a" stroke="none"/><path d="M50 46V22" stroke-width="2.6"/><path d="M50 22L37 8" stroke-width="1.4"/><path d="M50 22L63 8" stroke-width="1.4"/><path d="M50 22V6" stroke-width="1.2"/><path d="M50 33L36 26" stroke-width="1.1"/><path d="M50 33L64 26" stroke-width="1.1"/><path d="M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33M64 26L72 24M64 26L68 33" stroke-width="0.9"/><path d="M41 65L19 72" stroke-width="1.6"/><path d="M59 65L81 72" stroke-width="1.6"/><path d="M44 68L31 86" stroke-width="1.2"/><path d="M56 68L69 86" stroke-width="1.2"/><path d="M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95M30 78L22 80M70 78L78 80" stroke-width="0.9"/><path d="M50 68V99" stroke-width="1"/></svg>
diff --git a/site/sprites/sensory-mid.svg b/site/sprites/sensory-mid.svg
new file mode 100644
index 0000000..02d3497
--- /dev/null
+++ b/site/sprites/sensory-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#5a8fbf" stroke-linecap="round" stroke-linejoin="round"><path d="M13 52A11 11 0 1 0 35 52A11 11 0 1 0 13 52Z" fill="#5a8fbf" stroke="none"/><path d="M35 52C39 44 43 60 48 52S54 47 62 52" stroke-width="2.1"/><path d="M62 99V52" stroke-width="2.5"/><path d="M62 52V4" stroke-width="2.5"/><path d="M62 8L52 2M62 8L72 2M62 14L54 10M62 14L70 10" stroke-width="1.4"/><path d="M62 92L52 97M62 92L72 97" stroke-width="1.4"/></svg>
diff --git a/site/sprites/sensory-small.svg b/site/sprites/sensory-small.svg
new file mode 100644
index 0000000..a7a1c1e
--- /dev/null
+++ b/site/sprites/sensory-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#5a8fbf" stroke-linecap="round" stroke-linejoin="round"><path d="M13 52A11 11 0 1 0 35 52A11 11 0 1 0 13 52Z" fill="#5a8fbf" stroke="none"/><path d="M35 52C39 44 43 60 48 52S54 47 62 52" stroke-width="3.1"/><path d="M62 99V52" stroke-width="3.7"/><path d="M62 52V4" stroke-width="3.7"/></svg>
diff --git a/site/sprites/sensory.svg b/site/sprites/sensory.svg
new file mode 100644
index 0000000..5c735e8
--- /dev/null
+++ b/site/sprites/sensory.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#5a8fbf" stroke-linecap="round" stroke-linejoin="round"><path d="M13 52A11 11 0 1 0 35 52A11 11 0 1 0 13 52Z" fill="#5a8fbf" stroke="none"/><path d="M35 52C39 44 43 60 48 52S54 47 62 52" stroke-width="1.8"/><path d="M62 99V52" stroke-width="2.2"/><path d="M62 52V4" stroke-width="2.2"/><path d="M62 8L52 2M62 8L72 2M62 14L54 10M62 14L70 10" stroke-width="1.2"/><path d="M62 92L52 97M62 92L72 97" stroke-width="1.2"/><path d="M52 2L47 4M72 2L77 4M52 97L47 99M72 97L77 99" stroke-width="0.9"/></svg>
diff --git a/site/sprites/stellate-mid.svg b/site/sprites/stellate-mid.svg
new file mode 100644
index 0000000..b6dc23d
--- /dev/null
+++ b/site/sprites/stellate-mid.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#7eb8a0" stroke-linecap="round" stroke-linejoin="round"><path d="M43 50A7 7 0 1 0 57 50A7 7 0 1 0 43 50Z" fill="#7eb8a0" stroke="none"/><path d="M49.5 44L48.1 29.1" stroke-width="2.1"/><path d="M48.1 29.1L41.9 21.1" stroke-width="1.7"/><path d="M48.1 29.1L52.2 18.3" stroke-width="1.7"/><path d="M55.5 47.7L69.4 42" stroke-width="2.1"/><path d="M69.4 42L76.4 30.9" stroke-width="1.7"/><path d="M69.4 42L79.5 43.7" stroke-width="1.7"/><path d="M54.7 53.7L66.5 63" stroke-width="2.1"/><path d="M66.5 63L78.4 64" stroke-width="1.7"/><path d="M66.5 63L70 75.3" stroke-width="1.7"/><path d="M51 55.9L53.4 70.7" stroke-width="2.1"/><path d="M53.4 70.7L59.6 79" stroke-width="1.7"/><path d="M53.4 70.7L48.8 81.2" stroke-width="1.7"/><path d="M45.4 53.8L33.8 63.4" stroke-width="2.1"/><path d="M33.8 63.4L30.5 74.4" stroke-width="1.7"/><path d="M33.8 63.4L22.6 65" stroke-width="1.7"/><path d="M44.5 47.5L30.9 41.3" stroke-width="2.1"/><path d="M30.9 41.3L21.7 43.3" stroke-width="1.7"/><path d="M30.9 41.3L26 32" stroke-width="1.7"/></svg>
diff --git a/site/sprites/stellate-small.svg b/site/sprites/stellate-small.svg
new file mode 100644
index 0000000..db99a0f
--- /dev/null
+++ b/site/sprites/stellate-small.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#7eb8a0" stroke-linecap="round" stroke-linejoin="round"><path d="M43 50A7 7 0 1 0 57 50A7 7 0 1 0 43 50Z" fill="#7eb8a0" stroke="none"/><path d="M49.5 44L48.1 29.1" stroke-width="3.1"/><path d="M55.5 47.7L69.4 42" stroke-width="3.1"/><path d="M54.7 53.7L66.5 63" stroke-width="3.1"/><path d="M51 55.9L53.4 70.7" stroke-width="3.1"/><path d="M45.4 53.8L33.8 63.4" stroke-width="3.1"/><path d="M44.5 47.5L30.9 41.3" stroke-width="3.1"/></svg>
diff --git a/site/sprites/stellate.svg b/site/sprites/stellate.svg
new file mode 100644
index 0000000..782952f
--- /dev/null
+++ b/site/sprites/stellate.svg
@@ -0,0 +1 @@
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#7eb8a0" stroke-linecap="round" stroke-linejoin="round"><path d="M43 50A7 7 0 1 0 57 50A7 7 0 1 0 43 50Z" fill="#7eb8a0" stroke="none"/><path d="M49.5 44L48.1 29.1" stroke-width="1.8"/><path d="M48.1 29.1L41.9 21.1" stroke-width="1.4"/><path d="M41.9 21.1L34.5 18.7" stroke-width="1.2"/><path d="M41.9 21.1L40.3 12.2" stroke-width="1.2"/><path d="M48.1 29.1L52.2 18.3" stroke-width="1.4"/><path d="M52.2 18.3L49.8 10.3" stroke-width="1.2"/><path d="M52.2 18.3L58.3 14" stroke-width="1.2"/><path d="M55.5 47.7L69.4 42" stroke-width="1.8"/><path d="M69.4 42L76.4 30.9" stroke-width="1.4"/><path d="M76.4 30.9L76.7 20.1" stroke-width="1.2"/><path d="M76.4 30.9L83.2 26.7" stroke-width="1.2"/><path d="M69.4 42L79.5 43.7" stroke-width="1.4"/><path d="M79.5 43.7L86.6 41.1" stroke-width="1.2"/><path d="M79.5 43.7L85.6 50.4" stroke-width="1.2"/><path d="M54.7 53.7L66.5 63" stroke-width="1.8"/><path d="M66.5 63L78.4 64" stroke-width="1.4"/><path d="M78.4 64L87.7 60.2" stroke-width="1.2"/><path d="M78.4 64L83.3 68.8" stroke-width="1.2"/><path d="M66.5 63L70 75.3" stroke-width="1.4"/><path d="M70 75.3L76.3 82.7" stroke-width="1.2"/><path d="M70 75.3L66.2 83.7" stroke-width="1.2"/><path d="M51 55.9L53.4 70.7" stroke-width="1.8"/><path d="M53.4 70.7L59.6 79" stroke-width="1.4"/><path d="M59.6 79L65.3 81.1" stroke-width="1.2"/><path d="M59.6 79L59.3 86" stroke-width="1.2"/><path d="M53.4 70.7L48.8 81.2" stroke-width="1.4"/><path d="M48.8 81.2L51 89.2" stroke-width="1.2"/><path d="M48.8 81.2L41.4 85" stroke-width="1.2"/><path d="M45.4 53.8L33.8 63.4" stroke-width="1.8"/><path d="M33.8 63.4L30.5 74.4" stroke-width="1.4"/><path d="M30.5 74.4L31.8 83.1" stroke-width="1.2"/><path d="M30.5 74.4L25.5 78.3" stroke-width="1.2"/><path d="M33.8 63.4L22.6 65" stroke-width="1.4"/><path d="M22.6 65L16.6 69.6" stroke-width="1.2"/><path d="M22.6 65L14.1 61.6" stroke-width="1.2"/><path d="M44.5 47.5L30.9 41.3" stroke-width="1.8"/><path d="M30.9 41.3L21.7 43.3" stroke-width="1.4"/><path d="M21.7 43.3L16.7 47.5" stroke-width="1.2"/><path d="M21.7 43.3L15.8 40.6" stroke-width="1.2"/><path d="M30.9 41.3L26 32" stroke-width="1.4"/><path d="M26 32L21 28.4" stroke-width="1.2"/><path d="M26 32L26 25.2" stroke-width="1.2"/><path d="M50 57Q46 70 52 78T48 92" stroke-width="0.7"/></svg>
