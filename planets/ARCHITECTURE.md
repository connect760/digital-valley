# Milky Way · Planet America · Fifth Avenue — architecture notes

Status: the three review pieces were approved on 2026-12-07 and turned into the reusable DV 3D kit. The `mw_*` schema is applied to Supabase.

## What exists
| Layer | Where | Notes |
|---|---|---|
| Engine | `lib/playcanvas.min.js` (2.24.1, MIT, already in the site) | WebGL 2 by default, WebGPU with `?gpu=webgpu` |
| App shell | `planets/index.html`, `planets/js/main.js` | Sheets, enquiries, purchase *requests* (human approval, no payment taken), AI chat, 2D list view |
| Shared kit | `planets/js/kit.js`, `controls.js` | App setup, materials, meshes, camera post chain (bloom, vignette, SSAO, DOF), walk and orbit controls with collision and cinematic sequences |
| Fifth Avenue | `planets/js/dv3d/*` (DV 3D kit) + `planets/js/fifth/fifth.js` (layout) | `materials` (14 PBR presets + diamond), `lighting` (HDR RGBM probes, 6 time-of-day presets, jeweller and studio probes), `arch` (facades with real depth), `street`, `traffic`, `interior` (Halvane demo store), `gem` (57-facet brilliant + scintillation), `products` (real-scale jewellery and watch), `district` (generic assembly from a layout), `standards` (quality bar), `index` (public API). Fifth Avenue is now only a layout file. |
| Persistence | `planets/js/store.js` | Supabase when the `mw_*` tables exist and the member is signed in, otherwise this browser only |
| AI gateway | `api/mw-ai.js`, `lib/mw-ai-core.js` | Provider-independent (built-in default, optional Anthropic or OpenAI-compatible via env vars); controlled tools; consequential actions return proposals that the member must confirm |
| Graphics lab | `planets/bench/` | Same-scene PlayCanvas vs Three.js benchmark (Three r187 vendored in `lib/three/`, MIT), DV-VQX calculator, standard review views |
| Schema | `supabase/milky_way_economy.sql` | `mw_*` tables with row level security; applied 2026-12-07 (additive only) |

## Review views (same camera every time)
- Street block: `/planets/?planet=america&view=street&time=golden|morning|night`
- Shop interior: `/planets/?planet=america&view=inside`
- Product showcase: `/planets/?planet=america&place=p-ring` (also `p-watch`, `p-pendant`, `p-bracelet`)
- Add `&adaptive=0` to keep full quality, `&stats=1` for the performance overlay, `&quality=low|med|high` to force a tier.

## Adding a planet district
1. Add its frontage list (buildings with `side`, `z0`, `z1`, `type`, `floors`, storefront style, merchant, one `walkIn` flagship) and cross streets to `registry.js`.
2. Write a layout file like `fifth/fifth.js`: extent, block, context ranges, starting light preset, window displays, spawn and intro.
3. Call `buildDistrict(app, step, LAYOUT)` from `main.js` for that planet. Street, flagship interior, product close-up, probes, time of day, collision, traffic, pedestrians and adaptive quality come from the kit.
4. Check it against `dv3d/standards.js` and the graphics lab's review views before showing it to reviewers.

## Known limits
- Diamonds use environment refraction with a jeweller's light probe, not ray-traced light paths. Real stones need merchant-supplied scans.
- Cars are simple extruded shapes; pedestrians use the existing MIT Rocketbox avatars.
- Performance was only measured in a software renderer in CI; real numbers must come from the lab page on target phones.
- Unreal Pixel Streaming and paid assets are out of scope (cost money; need approval).
