# Re-Review Package — Task 3 Fix Round 1

## Commits
5d7523b fix: connect basket collaterals, pyramidal twigs, motor hillock

## Stat
 builder/sprites.py            | 8 ++++----
 site/sprites/basket-mid.svg   | 2 +-
 site/sprites/basket-small.svg | 2 +-
 site/sprites/basket.svg       | 2 +-
 site/sprites/motor-mid.svg    | 2 +-
 site/sprites/motor-small.svg  | 2 +-
 site/sprites/motor.svg        | 2 +-
 site/sprites/pyramidal.svg    | 2 +-
 8 files changed, 11 insertions(+), 11 deletions(-)

## Full Diff
diff --git a/builder/sprites.py b/builder/sprites.py
index 7e6e90f..b6f5302 100644
--- a/builder/sprites.py
+++ b/builder/sprites.py
@@ -66,21 +66,21 @@ def tree(out, x, y, ang, length, depth, max_depth, rng, spread, ratio=0.78, w0=2
 
 def pyramidal() -> list[Elem]:
     e: list[Elem] = [("s", 1, 0, "M50 44L61 67Q50 70 39 67Z")]
     e += [("p", 1, 2.6, "M50 46V22"), ("p", 1, 1.4, "M50 22L37 8"), ("p", 1, 1.4, "M50 22L63 8"),
           ("p", 2, 1.2, "M50 22V6"), ("p", 2, 1.1, "M50 33L36 26"), ("p", 2, 1.1, "M50 33L64 26"),
           ("p", 3, 0.9, "M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33"
                         "M64 26L72 24M64 26L68 33")]
     e += [("p", 1, 1.6, "M41 65L19 72"), ("p", 1, 1.6, "M59 65L81 72"),
           ("p", 2, 1.2, "M44 68L31 86"), ("p", 2, 1.2, "M56 68L69 86"),
           ("p", 3, 0.9, "M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95"
-                        "M30 78L22 80M70 78L78 80")]
+                        "M30 68.5L22 80M70 68.5L78 80")]
     e += [("p", 1, 1, "M50 68V99")]  # axon
     return e
 
 
 def purkinje() -> list[Elem]:
     rng = random.Random(7)
     e: list[Elem] = [("s", 1, 0, circ(50, 84, 6))]
     e += [("p", 1, 2.8, "M50 78V62"), ("p", 1, 1, "M50 90V99")]
     # flat, fan-shaped espalier tree: narrow spread, many orders
     tree(e, 50, 62, 0, 13, 0, 6, rng, spread=22, ratio=0.82, w0=2.2)
@@ -99,22 +99,22 @@ def stellate() -> list[Elem]:
              lvl_of=lambda d: 1 if d == 0 else 2 if d == 1 else 3)
     e.append(("p", 3, 0.7, "M50 57Q46 70 52 78T48 92"))  # fine local axon
     return e
 
 
 def basket() -> list[Elem]:
     e: list[Elem] = [("s", 1, 0, circ(50, 34, 7))]
     e += [("p", 1, 1.6, "M43 33L26 20"), ("p", 1, 1.6, "M57 33L74 20"), ("p", 1, 1.4, "M50 28V12"),
           ("p", 2, 1, "M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5")]
     # long transverse axon with descending collaterals ending in pericellular baskets
-    e += [("p", 1, 1.3, "M42 38L18 52L4 52"), ("p", 1, 1.3, "M58 38L82 52L96 52")]
-    e += [("p", 1, 1, "M24 52V76M76 52V76"), ("p", 2, 1, "M40 49V76M60 49V76"),
+    e += [("p", 1, 1.3, "M42 38L40 52L4 52"), ("p", 1, 1.3, "M58 38L60 52L96 52")]
+    e += [("p", 1, 1, "M24 52V76M76 52V76"), ("p", 2, 1, "M40 52V76M60 52V76"),
           ("p", 1, 1, circ(24, 76, 5) + circ(76, 76, 5)),
           ("p", 2, 1, circ(40, 76, 5) + circ(60, 76, 5)),
           ("p", 3, 0.8, "M24 81V90M76 81V90M40 81V92M60 81V92")]
     return e
 
 
 def sensory() -> list[Elem]:
     """DRG pseudounipolar: soma sits OFF the axis on a short stem (T-junction)."""
     e: list[Elem] = [("s", 1, 0, circ(24, 52, 11))]
     # stem with initial glomerulus-like coil, meeting the through-axon at the T
@@ -125,21 +125,21 @@ def sensory() -> list[Elem]:
           ("p", 3, 0.9, "M52 2L47 4M72 2L77 4M52 97L47 99M72 97L77 99")]
     return e
 
 
 def motor() -> list[Elem]:
     e: list[Elem] = [("s", 1, 0, "M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z")]
     e += [("p", 1, 2, "M28 34L12 18"), ("p", 1, 2, "M44 31L56 14"), ("p", 1, 2, "M24 44L8 50"),
           ("p", 2, 1.2, "M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44"),
           ("p", 3, 0.9, "M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8")]
     # axon: hillock, then myelinated internodes with nodes of Ranvier (gaps)
-    e += [("p", 1, 1.2, "M44 44L52 56")]
+    e += [("p", 1, 1.2, "M44 44L54 59")]
     e += [("p", 1, 5, "M54 59L64 72M66 74L76 86"), ("p", 2, 5, "M78 88L90 97")]
     e += [("p", 3, 1.2, "M64 72L66 74M76 86L78 88")]
     return e
 
 
 def granule() -> list[Elem]:
     e: list[Elem] = [("s", 1, 0, circ(50, 56, 8))]
     # short claw-ended dendrites (3-4) below, ascending axon splitting into parallel fibres
     e += [("p", 1, 1.4, "M45 62L34 76M50 64V80M55 62L66 76"),
           ("p", 2, 1.1, "M34 76L26 74M34 76L36 84M50 80L46 88M50 80L54 88M66 76L74 74M66 76L64 84"),
diff --git a/site/sprites/basket-mid.svg b/site/sprites/basket-mid.svg
index 1f9ec7e..600105a 100644
--- a/site/sprites/basket-mid.svg
+++ b/site/sprites/basket-mid.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.8"/><path d="M57 33L74 20" stroke-width="1.8"/><path d="M50 28V12" stroke-width="1.6"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1.1"/><path d="M42 38L18 52L4 52" stroke-width="1.5"/><path d="M58 38L82 52L96 52" stroke-width="1.5"/><path d="M24 52V76M76 52V76" stroke-width="1.1"/><path d="M40 49V76M60 49V76" stroke-width="1.1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1.1"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.8"/><path d="M57 33L74 20" stroke-width="1.8"/><path d="M50 28V12" stroke-width="1.6"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1.1"/><path d="M42 38L40 52L4 52" stroke-width="1.5"/><path d="M58 38L60 52L96 52" stroke-width="1.5"/><path d="M24 52V76M76 52V76" stroke-width="1.1"/><path d="M40 52V76M60 52V76" stroke-width="1.1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1.1"/></svg>
diff --git a/site/sprites/basket-small.svg b/site/sprites/basket-small.svg
index a458c2b..70d477c 100644
--- a/site/sprites/basket-small.svg
+++ b/site/sprites/basket-small.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="2.7"/><path d="M57 33L74 20" stroke-width="2.7"/><path d="M50 28V12" stroke-width="2.4"/><path d="M42 38L18 52L4 52" stroke-width="2.2"/><path d="M58 38L82 52L96 52" stroke-width="2.2"/><path d="M24 52V76M76 52V76" stroke-width="1.7"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.7"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="2.7"/><path d="M57 33L74 20" stroke-width="2.7"/><path d="M50 28V12" stroke-width="2.4"/><path d="M42 38L40 52L4 52" stroke-width="2.2"/><path d="M58 38L60 52L96 52" stroke-width="2.2"/><path d="M24 52V76M76 52V76" stroke-width="1.7"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1.7"/></svg>
diff --git a/site/sprites/basket.svg b/site/sprites/basket.svg
index 802bdef..7ead006 100644
--- a/site/sprites/basket.svg
+++ b/site/sprites/basket.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.6"/><path d="M57 33L74 20" stroke-width="1.6"/><path d="M50 28V12" stroke-width="1.4"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1"/><path d="M42 38L18 52L4 52" stroke-width="1.3"/><path d="M58 38L82 52L96 52" stroke-width="1.3"/><path d="M24 52V76M76 52V76" stroke-width="1"/><path d="M40 49V76M60 49V76" stroke-width="1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1"/><path d="M24 81V90M76 81V90M40 81V92M60 81V92" stroke-width="0.8"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#bf5a7a" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34A7 7 0 1 0 57 34A7 7 0 1 0 43 34Z" fill="#bf5a7a" stroke="none"/><path d="M43 33L26 20" stroke-width="1.6"/><path d="M57 33L74 20" stroke-width="1.6"/><path d="M50 28V12" stroke-width="1.4"/><path d="M26 20L14 18M26 20L22 8M74 20L86 18M74 20L78 8M50 12L42 5M50 12L58 5" stroke-width="1"/><path d="M42 38L40 52L4 52" stroke-width="1.3"/><path d="M58 38L60 52L96 52" stroke-width="1.3"/><path d="M24 52V76M76 52V76" stroke-width="1"/><path d="M40 52V76M60 52V76" stroke-width="1"/><path d="M19 76A5 5 0 1 0 29 76A5 5 0 1 0 19 76ZM71 76A5 5 0 1 0 81 76A5 5 0 1 0 71 76Z" stroke-width="1"/><path d="M35 76A5 5 0 1 0 45 76A5 5 0 1 0 35 76ZM55 76A5 5 0 1 0 65 76A5 5 0 1 0 55 76Z" stroke-width="1"/><path d="M24 81V90M76 81V90M40 81V92M60 81V92" stroke-width="0.8"/></svg>
diff --git a/site/sprites/motor-mid.svg b/site/sprites/motor-mid.svg
index 5df4178..4505f0e 100644
--- a/site/sprites/motor-mid.svg
+++ b/site/sprites/motor-mid.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2.3"/><path d="M44 31L56 14" stroke-width="2.3"/><path d="M24 44L8 50" stroke-width="2.3"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.4"/><path d="M44 44L52 56" stroke-width="1.4"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5.8"/><path d="M78 88L90 97" stroke-width="5.8"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2.3"/><path d="M44 31L56 14" stroke-width="2.3"/><path d="M24 44L8 50" stroke-width="2.3"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.4"/><path d="M44 44L54 59" stroke-width="1.4"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5.8"/><path d="M78 88L90 97" stroke-width="5.8"/></svg>
diff --git a/site/sprites/motor-small.svg b/site/sprites/motor-small.svg
index 871a4f4..36f0585 100644
--- a/site/sprites/motor-small.svg
+++ b/site/sprites/motor-small.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="3.4"/><path d="M44 31L56 14" stroke-width="3.4"/><path d="M24 44L8 50" stroke-width="3.4"/><path d="M44 44L52 56" stroke-width="2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="8.5"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="3.4"/><path d="M44 31L56 14" stroke-width="3.4"/><path d="M24 44L8 50" stroke-width="3.4"/><path d="M44 44L54 59" stroke-width="2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="8.5"/></svg>
diff --git a/site/sprites/motor.svg b/site/sprites/motor.svg
index 29fc33b..5366527 100644
--- a/site/sprites/motor.svg
+++ b/site/sprites/motor.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2"/><path d="M44 31L56 14" stroke-width="2"/><path d="M24 44L8 50" stroke-width="2"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.2"/><path d="M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8" stroke-width="0.9"/><path d="M44 44L52 56" stroke-width="1.2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5"/><path d="M78 88L90 97" stroke-width="5"/><path d="M64 72L66 74M76 86L78 88" stroke-width="1.2"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c9a84a" stroke-linecap="round" stroke-linejoin="round"><path d="M32 32L42 28L50 36L46 47L35 51L25 47L22 37Z" fill="#c9a84a" stroke="none"/><path d="M28 34L12 18" stroke-width="2"/><path d="M44 31L56 14" stroke-width="2"/><path d="M24 44L8 50" stroke-width="2"/><path d="M12 18L4 22M12 18L10 6M56 14L68 12M56 14L52 4M8 50L4 62M8 50L2 44" stroke-width="1.2"/><path d="M24 40L10 34M38 50L30 62M30 62L22 70M46 22L40 8" stroke-width="0.9"/><path d="M44 44L54 59" stroke-width="1.2"/><path d="M54 59L64 72M66 74L76 86" stroke-width="5"/><path d="M78 88L90 97" stroke-width="5"/><path d="M64 72L66 74M76 86L78 88" stroke-width="1.2"/></svg>
diff --git a/site/sprites/pyramidal.svg b/site/sprites/pyramidal.svg
index 3a8d397..00907c9 100644
--- a/site/sprites/pyramidal.svg
+++ b/site/sprites/pyramidal.svg
@@ -1 +1 @@
-<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c97b4a" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44L61 67Q50 70 39 67Z" fill="#c97b4a" stroke="none"/><path d="M50 46V22" stroke-width="2.6"/><path d="M50 22L37 8" stroke-width="1.4"/><path d="M50 22L63 8" stroke-width="1.4"/><path d="M50 22V6" stroke-width="1.2"/><path d="M50 33L36 26" stroke-width="1.1"/><path d="M50 33L64 26" stroke-width="1.1"/><path d="M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33M64 26L72 24M64 26L68 33" stroke-width="0.9"/><path d="M41 65L19 72" stroke-width="1.6"/><path d="M59 65L81 72" stroke-width="1.6"/><path d="M44 68L31 86" stroke-width="1.2"/><path d="M56 68L69 86" stroke-width="1.2"/><path d="M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95M30 78L22 80M70 78L78 80" stroke-width="0.9"/><path d="M50 68V99" stroke-width="1"/></svg>
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#c97b4a" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44L61 67Q50 70 39 67Z" fill="#c97b4a" stroke="none"/><path d="M50 46V22" stroke-width="2.6"/><path d="M50 22L37 8" stroke-width="1.4"/><path d="M50 22L63 8" stroke-width="1.4"/><path d="M50 22V6" stroke-width="1.2"/><path d="M50 33L36 26" stroke-width="1.1"/><path d="M50 33L64 26" stroke-width="1.1"/><path d="M37 8L31 4M37 8L42 3M63 8L69 4M63 8L58 3M36 26L28 24M36 26L32 33M64 26L72 24M64 26L68 33" stroke-width="0.9"/><path d="M41 65L19 72" stroke-width="1.6"/><path d="M59 65L81 72" stroke-width="1.6"/><path d="M44 68L31 86" stroke-width="1.2"/><path d="M56 68L69 86" stroke-width="1.2"/><path d="M19 72L8 69M19 72L12 85M81 72L92 69M81 72L88 85M31 86L25 95M69 86L75 95M30 68.5L22 80M70 68.5L78 80" stroke-width="0.9"/><path d="M50 68V99" stroke-width="1"/></svg>
