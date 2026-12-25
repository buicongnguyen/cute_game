import * as T from 'three';
import { emberKit } from './assets.ts';

/**
 * The stone hand that holds the village's Ember (art/blender/kit/build_ember.py): the stone, one draw, and its coal, cold
 * or lit. It takes the place of the old well: the same entity, the same dialog. world.ts puts a plain bowl there until the file has come.
 */
export function dressHand(hand: T.Group, lit: boolean) {
  for (const p of emberKit.mergedParts('stone_hand')!) { const stone = new T.Mesh(p.geometry, p.material); stone.applyMatrix4(p.matrix); stone.castShadow = stone.receiveShadow = true; hand.add(stone); }
  hand.add(emberKit.instance('hand_coal_cold')!, emberKit.instance('hand_coal_lit')!); lightHand(hand, lit);
}
/** Shows the cold or the lit coal. */
export function lightHand(hand: T.Object3D, lit: boolean) { for (const o of hand.children) if (o.name) o.visible = o.name.endsWith('lit') === lit; }
