import { CROPS } from './content.ts';

/**
 * Fruit trees: crops that take hours (the eight fruit, content.ts FRUIT_FACTS; a field crop is ripe within 40 minutes). They grow at their own pace:
 * fertilizer is refused for them (user decision, round 28), so a stack of spores cannot turn the best crops into a
 * minutes-long loop. Shared by the rules (model.ts fertilize), the bed panel and the tree models (crop-cards.ts).
 */
export const TREE_CROP_MS = 3 * 3_600_000;
/** Field crops whose models wait in crops-later.glb until the first one is planted (art/compress-models.mjs SPLITS): not needed in the first levels. */
export const isLaterCrop = (crop: string) => crop === 'bean' || CROPS[crop].level >= 5;
export const isTreeCrop = (crop: string) => (Object.hasOwn(CROPS, crop) ? CROPS[crop].duration : 0) >= TREE_CROP_MS;
