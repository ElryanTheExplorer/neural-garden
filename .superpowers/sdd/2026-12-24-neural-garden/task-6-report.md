# Task 6 report
Created site/js/markdown.js (DOM-only renderer, also exports extractLinks, slugify) and site/js/panels.js (PanelManager).
Modified: app.js (wires click -> openPanel, empty click/Escape -> closeAll), canvas.js (added onEmptyClick, toScreen), garden.css (replaced the old side-drawer #panels with a full-viewport overlay + panel styles).
Testing: headless chromium harness (removed after): panel opens, side flips left on overflow, wikilink opens 2nd panel, tether lines drawn, close/closeAll work, 3000px note scrolls (panel 430px in 713px viewport), `<img onerror>` and javascript: URLs inert, no innerHTML. Not tested: real mouse clicks on the live canvas (headless only loaded index without errors).
Concerns: tethers are static (anchor captured at click; don't follow pan/zoom/sim); test graph has empty content so wikilinks only verified in the harness; reopening an already-open node brings it to front instead of duplicating; panel ordering stack offset uses open-panel count.

## Review fixes
- markdown.js: exported makeButton (tabindex=0, role=button, Enter/Space activate) applied to wikilinks, neighbour links, Cited In links; slugify now Unicode-aware (\p{L}\p{N}).
- panels.js: role=dialog + aria-label on .panel; bySlug skips empty slugs.
- Test: temporary headless-chromium harness (chromium --headless --dump-dom on a page importing PanelManager). Output: allbtn=true dialog=dialog open=a,c slug=æ-æœ-èªž emptyMapped=false
allbtn='+ok+' dialog='+p.element.getAttribute('role')+' open='+ids+' slug='+slugify('æ—¥æœ¬èªž')+' emptyMapped='+pm2.bySlug.has('');
