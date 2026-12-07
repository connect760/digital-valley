/* Planet America · Fifth Avenue — the approved review district, now described as a layout for the
   reusable DV 3D district kit (../dv3d). Other planets add their own layout file in the same shape. */
import { buildDistrict, applyPreset } from '../dv3d/district.js';
import { LINE } from '../dv3d/street.js';
import { FIFTH_AVENUE, CROSSINGS } from '../registry.js';

export const FIFTH_LAYOUT = {
  id: 'fifth', planet: 'america', name: 'Fifth Avenue',
  frontage: FIFTH_AVENUE, crossings: CROSSINGS,
  extent: [-200, 200], block: [-60, 60], context: [[84, 200], [-200, -84]],
  preset: 'golden',
  windowDisplays: { 'demo-watchmaker': { kind: 'watch', productId: 'p-watch' }, 'demo-atelier': { kind: 'bag' } },
  spawn: { pos: [-11.2, 1.7, 57], yaw: 0, pitch: 0 },
  intro: [{ pos: [0, 70, 190], look: [0, 12, 30], ms: 1 }, { pos: [0, 26, 120], look: [0, 6, 20], ms: 4200 }, { pos: [-11.2, 1.7, 57], look: [LINE, 4.6, 44], ms: 3800 }],
};
export const buildFifth = (app, step) => buildDistrict(app, step, FIFTH_LAYOUT);
export { applyPreset };
