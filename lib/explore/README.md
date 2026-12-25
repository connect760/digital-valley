# Walk on any planet (/visit/<slug>)

`visit.html` loads `world.js` only when someone enters a planet. Nothing is stored per planet: `gen.js` turns the planet's
name into a complete design (land, sky, buildings, layout), and the same name always gives the same place.

- `gen.js` design rules. `arch.js` buildings. `land-worker.js` height field, erosion and baked light, off the main thread. `land.js` ground, sea, plants. `shade.js` light and haze. `people.js` avatars. `net.js` other visitors.
- Communities come from `data/community-planets.json` through `lib/planets.js`. A community never changes how its planet looks.
- `net.js` uses Supabase Realtime on the free plan. No typed text and no typed names are sent.
- `three.min.js` is Three.js r187 (MIT, licence in `lib/three/LICENSE`) with GLTFLoader and SkeletonUtils, reduced with esbuild.
- `rooms.js` fills the research hall and the ten community spaces of the planets in `FURNISHED` (`world.js`), so far TOI-700 e only. Its facts are checked by hand against the sources each card links to. Nothing a visitor draws, types or photographs leaves their device.
- For checks: `?still` stops the draw loop, `?solo` stays offline, `?tier=phone|desktop` forces a quality level.
