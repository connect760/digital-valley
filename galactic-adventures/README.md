# Galactic Adventures — The Journey Home

An independently contributed original game by **Rumaisah**, age 11, Grade 6, Digital Valley Academy USA. Developed for Planet America, Digital Valley. The character art is an approved concept, not a screenshot. All game assets are original procedural geometry, original generated concept art and original Starbound instrumental.

## Development preview

- Browser/WebGL 2, self-contained folder, shared existing MIT Three.js library.
- Playable solo campaign: ten compact prototype arenas, persistent solo mission progress, mining, construction, movement, jumping, moving platforms, checkpoints, fictional alien encounters, weapons/suit rewards, level 5 rescue and flying companion ZYLO, level 10 spaceship gate and Earth reunion text.
- The starter appearance can be customized without payments (suit colours, hair, complexion and hair style); transparent helmets are universal.
- WASD, space, mouse look, left-click mine/hit, right-click build, mouse wheel/1–2 selection, Shift crouch-speed, Ctrl sprint, F5 view, Q jetpack after Level 1, G guidance after ZYLO rescue, Esc pause. Limited touch controls included.
- Sound: original Starbound instrumental (music starts only on explicit click), simple synthetic feedback effects, no external media services.
- Cooperative **experimental** room codes with real Supabase presence/broadcast, host-owned prototype mission snapshots and peer avatars, bounded peer list of 7. Not production-authoritative: public Realtime topics are not secure access control; verified admission leases, disconnect/recovery, authorization and 7-device tests are release prerequisites. No chat, typed names, personal profile data, purchases or payment infrastructure.
- No dependencies/build changes, database migrations or changes to existing world logic. Entry link is visible only on Planet America.

## Release gate

Before public launch, complete art direction and game balancing, browser/device/keyboard/mouse/touch testing, performance and accessibility, actual seven-client co-op validation with server-side room admission and authoritative shared persistence, reconnect tests, child-safety review, privacy and rights review, sound polish, full narrative cinematic production, and release approval from Rumaisah and Digital Valley. The draft PR is not a production launch.

The ten worlds are fictional and inspired by the Milky Way; they are not mapped onto confirmed astronomical discoveries. The hero is a concept image; the playable astronaut and ZYLO meshes are initial procedural prototypes, not final asset-quality models.

## Visual revision v0.2
- Seven explorer starter presets, transparent helmets and original rounded procedural astronaut meshes; separate live rotating model preview.
- 56 discoverable inventory pieces (7 palettes × 8 equipment slots). Pick up with F, inspect/equip with E; no payments. Personal equipment persists locally; experimental crew messages validate and show player loadouts.
- Level 1 has a short skippable opening, crash-landed escape pod, real 3D terrain, dense instanced grass, cliffs, a valley skyline, scan beacons (R), safe jumping challenges, mining, relay repair and a final elevated outlook. Ten minutes is an intended first-play target, not a locked timer or a measured playtest result.
- ZYLO's iridescent floating model and pastel particle system, with a short protective shield when calling for guidance near hostile aliens.
- The seven-character art and the Level 1 environmental concept remain visual references. The actual game geometry is procedural and still requires professionally rigged meshes, detailed PBR textures, tuned animation and measured real-device rendering to achieve the reference-level cinematic appearance.

Art targets: [seven astronauts](suit-studio-seven.webp) and [Planet America vista](america-concept.webp). These are concept images; neither is presented as a game screenshot. 
Local checks: `node galactic-adventures/test.mjs` and `node galactic-adventures/test-runtime.mjs`.
Later-level combat preview includes target lock (C), evasive movement (X), stamina and telegraphed fictional guardian strikes, plus standard browser gamepad input. Level 1 contains no combat.
