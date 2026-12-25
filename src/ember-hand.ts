import * as T from 'three';
import { emberKit, type KitPart } from './assets.ts';
import { toonMaterial } from './toon.ts';

/**
 * The stone hand that holds the village's Ember (art/blender/kit/build_ember.py): the stone, one draw, and its coal, cold
 * or lit. It takes the place of the old well: the same entity, the same dialog. Until its file is there a plain bowl stands in.
 */
const part = (p: KitPart, name: string, shadow: boolean) => { const m = new T.Mesh(p.geometry, p.material); m.name = name; m.applyMatrix4(p.matrix); m.castShadow = shadow; m.receiveShadow = true; return m; };
export function dressHand(hand: T.Group, lit: boolean) {
  if (hand.userData.dressed) return false;
  if (!emberKit.ready) {
    if (!hand.children.length) { const bowl = new T.Mesh(new T.CylinderGeometry(1.4, 1.1, .85, 14), toonMaterial({ color: '#b697c2' })); bowl.position.y = .42; bowl.castShadow = true; hand.add(bowl); }
    return false;
  }
  for (const o of [...hand.children]) { hand.remove(o); const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose(); }
  const coal = new T.Group(), ember = new T.Group(); coal.name = 'coal-cold'; ember.name = 'coal-lit';
  for (const p of emberKit.mergedParts('stone_hand') ?? []) hand.add(part(p, 'stone-hand', true));
  for (const p of emberKit.mergedParts('hand_coal_cold') ?? []) coal.add(part(p, 'coal', false));
  for (const p of emberKit.mergedParts('hand_coal_lit') ?? []) ember.add(part(p, 'coal', false));
  hand.add(coal, ember); hand.userData.dressed = true; lightHand(hand, lit); return true;
}
/** Shows the cold or the lit coal. */
export function lightHand(hand: T.Object3D, lit: boolean) { for (const o of hand.children) if (o.name.startsWith('coal-')) o.visible = (o.name === 'coal-lit') === lit; }
