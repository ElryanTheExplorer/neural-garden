"""Neuron morphology sprite generator.

Writes 7 cell types x 3 zoom levels (full / -mid / -small) of 100x100 SVGs.

Provenance: the NeuroMorpho.Org SWC pipeline (download -> 2D projection ->
Douglas-Peucker -> normalise) was NOT used. These are hand-designed schematic
drawings, parametrically generated here so the process is reproducible. They
follow the classical morphology described in:
  - Ramon y Cajal, S. (1909/1911) Histologie du systeme nerveux de l'homme et
    des vertebres (pyramidal, Purkinje, granule, basket, DRG pseudounipolar).
  - Kandel et al., Principles of Neural Science (cell-type morphology).
Each is a diagram, not a reconstruction of a specific cell.

Detail levels: every element carries a level (1 = kept in all variants,
2 = mid and full, 3 = full only).  small = level 1, mid = levels 1-2.

Usage: python builder/sprites.py --out site/sprites/
"""
from __future__ import annotations

import argparse
import math
import random
from pathlib import Path

COLORS = {
    "pyramidal": "#c97b4a",
    "purkinje": "#8b7ec9",
    "stellate": "#7eb8a0",
    "basket": "#bf5a7a",
    "sensory": "#5a8fbf",
    "motor": "#c9a84a",
    "granule": "#9a9a9a",
}

# element: (kind, level, width, data); kind "p" = stroked path, "s" = filled soma
Elem = tuple


def f(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def circ(cx, cy, r) -> str:
    return (f"M{f(cx - r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx + r)} {f(cy)}"
            f"A{f(r)} {f(r)} 0 1 0 {f(cx - r)} {f(cy)}Z")


def seg(x1, y1, x2, y2) -> str:
    return f"M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}"


def tree(out, x, y, ang, length, depth, max_depth, rng, spread, ratio=0.78, w0=2.0,
         lvl_of=lambda d: 1 if d <= 2 else 2 if d <= 4 else 3, jitter=0.25):
    """Recursive bifurcating dendrite; angle in degrees, 0 = up."""
    if depth > max_depth:
        return
    rad = math.radians(ang)
    x2, y2 = x + length * math.sin(rad), y - length * math.cos(rad)
    out.append(("p", lvl_of(depth), max(0.6, w0 * (0.8 ** depth)), seg(x, y, x2, y2)))
    for sgn in (-1, 1):
        da = spread * (1 + rng.uniform(-jitter, jitter))
        tree(out, x2, y2, ang + sgn * da, length * ratio * (1 + rng.uniform(-jitter, jitter)),
             depth + 1, max_depth, rng, spread, ratio, w0, lvl_of, jitter)


def pyramidal() -> list[Elem]:
    e: list[Elem] = [("s", 1, 0, "M50 44L61 67Q50 70 39 67Z")]
    e += [("p", 1, 2.6, "M50 46V22"), ("p", 1, 1.4, "M50 22L37 8"), ("p", 1, 1.4, "M50 22L63 8"),
          ("p", 2, 1.2, "M50 22V6"), ("p", 2, 1.1, "M50 33L36 26"), ("p", 2, 1.1, "M50 33L64 26"),
          ("p", 3, 0.9, "M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33"
                        "M64 26L72 24M64 26L68 33")]
    e += [("p", 1, 1.6, "M41 65L19 72"), ("p", 1, 1.6, "M59 65L81 72"),
          ("p", 2, 1.2, "M44 68L31 86"), ("p", 2, 1.2, "M56 68L69 86"),
          ("p", 3, 0.9, "M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95"
                        "M30 68.5L22 80M70 68.5L78 80")]
    e += [("p", 1, 1, "M50 68V99")]  # axon
    return e


def purkinje() -> list[Elem]:
    rng = random.Random(7)
    e: list[Elem] = [("s", 1, 0, circ(50, 84, 6))]
    e += [("p", 1, 2.8, "M50 78V62"), ("p", 1, 1, "M50 90V99")]
    # flat, fan-shaped espalier tree: narrow spread, many orders
    tree(e, 50, 62, 0, 13, 0, 6, rng, spread=22, ratio=0.82, w0=2.2)
    tree(e, 50, 62, -22, 10, 1, 4, rng, spread=26, ratio=0.80, w0=1.6)
    tree(e, 50, 62, 22, 10, 1, 4, rng, spread=26, ratio=0.80, w0=1.6)
    return e


def stellate() -> list[Elem]:
    rng = random.Random(3)
    e: list[Elem] = [("s", 1, 0, circ(50, 50, 7))]
    for i in range(6):
        ang = i * 60 + rng.uniform(-10, 10)
        tree(e, 50 + 6 * math.sin(math.radians(ang)), 50 - 6 * math.cos(math.radians(ang)),
             ang, 15, 0, 2, rng, spread=32, ratio=0.72, w0=1.8,
             lvl_of=lambda d: 1 if d == 0 else 2 if d == 1 else 3)
    e.append(("p", 3, 0.7, "M50 57Q46 70 52 78T48 92"))  # fine local axon
    return e


def basket() -> list[Elem]:
    e: list[Elem] = [("s", 1, 0, circ(50, 34, 7))]
    e += [("p", 1, 1.6, "M43 33L26 20"), ("p", 1, 1.6, "M57 33L74 20"), ("p", 1, 1.4, "M50 28V12"),
          ("p", 2, 1, "M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5")]
    # long transverse axon with descending collaterals ending in pericellular baskets
    e += [("p", 1, 1.3, "M42 38L40 52L4 52"), ("p", 1, 1.3, "M58 38L60 52L96 52")]
    e += [("p", 1, 1, "M24 52V76M76 52V76"), ("p", 2, 1, "M40 52V76M60 52V76"),
          ("p", 1, 1, circ(24, 76, 5) + circ(76, 76, 5)),
          ("p", 2, 1, circ(40, 76, 5) + circ(60, 76, 5)),
          ("p", 3, 0.8, "M24 81V90M76 81V90M40 81V92M60 81V92")]
    return e


def sensory() -> list[Elem]:
    """DRG pseudounipolar: soma sits OFF the axis on a short stem (T-junction)."""
    e: list[Elem] = [("s", 1, 0, circ(24, 52, 11))]
    # stem with initial glomerulus-like coil, meeting the through-axon at the T
    e += [("p", 1, 1.8, "M35 52C39 44 43 60 48 52S54 47 62 52")]
    e += [("p", 1, 2.2, "M62 99V52"), ("p", 1, 2.2, "M62 52V4")]  # peripheral | central
    e += [("p", 2, 1.2, "M62 8L52 2M62 8L72 2M62 14L54 10M62 14L70 10"),
          ("p", 2, 1.2, "M62 92L52 97M62 92L72 97"),
          ("p", 3, 0.9, "M52 2L47 4M72 2L77 4M52 97L47 99M72 97L77 99")]
    return e


def motor() -> list[Elem]:
    e: list[Elem] = [("s", 1, 0, "M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z")]
    e += [("p", 1, 2, "M28 34L12 18"), ("p", 1, 2, "M44 31L56 14"), ("p", 1, 2, "M24 44L8 50"),
          ("p", 2, 1.2, "M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44"),
          ("p", 3, 0.9, "M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8")]
    # axon: hillock, then myelinated internodes with nodes of Ranvier (gaps)
    e += [("p", 1, 1.2, "M44 44L54 59")]
    e += [("p", 1, 5, "M54 59L64 72M66 74L76 86"), ("p", 2, 5, "M78 88L90 97")]
    e += [("p", 3, 1.2, "M64 72L66 74M76 86L78 88")]
    return e


def granule() -> list[Elem]:
    e: list[Elem] = [("s", 1, 0, circ(50, 56, 8))]
    # short claw-ended dendrites (3-4) below, ascending axon splitting into parallel fibres
    e += [("p", 1, 1.4, "M45 62L34 76M50 64V80M55 62L66 76"),
          ("p", 2, 1.1, "M34 76L26 74M34 76L36 84M50 80L46 88M50 80L54 88M66 76L74 74M66 76L64 84"),
          ("p", 3, 0.9, "M26 74L22 80M36 84L32 88M46 88L42 90M54 88L58 90M74 74L78 80M64 84L68 88")]
    e += [("p", 1, 1.4, "M50 48V20"), ("p", 1, 1.4, "M8 20H92")]
    e += [("p", 2, 1, "M8 20L4 24M92 20L96 24")]
    return e


BUILDERS = {"pyramidal": pyramidal, "purkinje": purkinje, "stellate": stellate,
            "basket": basket, "sensory": sensory, "motor": motor, "granule": granule}
VARIANTS = {"": 3, "-mid": 2, "-small": 1}


def render(kind: str, maxlevel: int) -> str:
    color = COLORS[kind]
    scale = {3: 1.0, 2: 1.15, 1: 1.7}[maxlevel]
    parts = []
    for typ, lvl, w, d in BUILDERS[kind]():
        if lvl > maxlevel:
            continue
        if typ == "s":
            parts.append(f'<path d="{d}" fill="{color}" stroke="none"/>')
        else:
            parts.append(f'<path d="{d}" stroke-width="{f(w * scale)}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" '
            f'stroke="{color}" stroke-linecap="round" stroke-linejoin="round">'
            + "".join(parts) + "</svg>\n")


def generate_sprites(output_dir: Path) -> list[Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for kind in BUILDERS:
        for suffix, lvl in VARIANTS.items():
            p = output_dir / f"{kind}{suffix}.svg"
            p.write_text(render(kind, lvl))
            written.append(p)
    return written


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=Path("site/sprites"))
    for p in generate_sprites(ap.parse_args().out):
        print(p, p.stat().st_size)
