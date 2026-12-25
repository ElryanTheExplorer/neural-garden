# Task 3 report
Commit 33b97a4. Approach: fallback (hand-drawn schematic, parametric generator in builder/sprites.py); NeuroMorpho API not used, per lead's recommendation. Sources cited in sprites.py docstring and about.html (Cajal 1909, Kandel, Ascoli 2007, Allen).
- 21 SVGs in site/sprites (largest purkinje.svg 8.1KB), colors per spec, viewBox 100x100.
- Sensory is pseudounipolar: off-axis soma on a coiled stem meeting a T-junction on a vertical peripheral/central axon.
- Purkinje: soma + trunk + recursive depth-6 fan tree.
- neuron-types.json: 7 entries; Purkinje description notes it is GABAergic, mapping is morphological.
- Verified by rasterizing with ImageMagick at 200px and at 40px (nearest-neighbor); all recognizable. Not viewed in a browser.
- Caveats: sprites are schematic, not SWC reconstructions; task text says "7 SVG files", delivered 21 per lead. The "classificationRule" text paraphrases builder/classify.py. Purkinje tree is somewhat bushy rather than strictly planar.

## Fix round (review)
- Basket: axon now M42 38L40 52L4 52 (and mirrored right: M58 38L60 52L96 52), so collaterals at x=24/40/60/76 start on the axon (y=52). Applies to full and mid.
- Pyramidal: twigs now start on basal dendrites at (30,68.5) and (70,68.5).
- Motor: hillock extended to (54,59), meeting first myelin segment.
- Regenerated all SVGs via sprites.py.
