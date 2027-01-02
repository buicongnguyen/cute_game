/**
 * The cottage grows (house-upgrades.ts has the rules): how an upgraded piece looks, the card beside the "use" button with
 * its level, price and gain, the dust sheets of a new game, and what is hidden behind the cushions.
 *
 * It meets the house (start code) in one object, `cottage`: house-life.ts says what stands within reach and asks for the
 * look; the pieces go into the house's own two batches, so a level costs no draw call. Its card is written only when what
 * it says changes.
 */
import type { GameServices } from '../game-services.ts';
import type { SaveState } from '../model.ts';
import type { BuffDef } from '../content.ts';
import { FURNITURE } from '../house.ts';
import { activity, type ActivityId, type DecorPlacement } from '../house-activities.ts';
import { MAX_PIECE_LEVEL, PIECES, SECRETS, atLevel, canUpgradePiece, cottage, dusty, found, isPiece, pieceCost, pieceLevel, secretAt, secretReady, type CottageLook, type Piece } from '../house-upgrades.ts';

// ---- what a level looks like ----
const GOLD = '#f7b51f', LINEN = '#e6d2ac';
const KIT: Record<Piece, string> = { sofa: 'sofa', fire: 'fireplace', tea: 'kettle', easel: 'easel', bed: 'bed', bath: 'bathtub', sink: 'sink' };
/** From a level on: kit pieces beside the thing ([kit, x, z, y, scale, rot], metres from it) and new colours by material. */
interface Dress { add?: ReadonlyArray<readonly [kit: string, x: number, z: number, y?: number, scale?: number, rot?: number]>; paint?: Record<string, string> }
const Q = Math.PI / 2;
export const DRESS: Record<Piece, readonly [Dress, Dress, Dress, Dress]> = {
  sofa: [{ add: [['yarn_basket', -1.4, .42, 0, .75]] }, { paint: { 'Teal fabric': '#ef5a3c', 'Rose fabric': '#ffb92e', 'Sun fabric': '#2fb8a0' } }, { add: [['nightstand', -1.38, -.12], ['lamp_small', -1.38, -.12, .52, 1.1]] }, { add: [['plant_big', -2.05, -.05, 0, .85]], paint: { 'Wood dark': GOLD, 'Cream fabric': '#ffe2a0' } }],
  fire: [{ add: [['books', .02, -.5, 1.3, .9, Q]] }, { paint: { Brick: '#e2492f', 'Brick light': '#ffa24d' } }, { add: [['plant_small', .02, .55, 1.3, .55], ['yarn_basket', .25, 1.2, 0, .7]] }, { add: [['lamp_small', .02, .2, 1.3, .7], ['lamp_small', .02, -.18, 1.3, .7]], paint: { 'Wood dark': GOLD } }],
  tea: [{ add: [['books', .02, .36, 0, .7, .4]] }, { paint: { 'Sky paint': '#f0503c' } }, { add: [['plant_small', -.1, -.36, 0, .5]] }, { add: [['trophy', .05, .68, 0, .55]], paint: { 'Sky paint': GOLD, Charcoal: '#a8683f' } }],
  easel: [{ add: [['yarn_basket', .75, .1, 0, .6]] }, { paint: { Wood: '#ef6a4a', 'Wood dark': '#c9482f' } }, { add: [['painting', -.75, -.1, -.77, .9, .5], ['stool', .2, -.75]] }, { add: [['lamp_small', .2, -.75, .48, .8]], paint: { Wood: GOLD, 'Wood dark': '#d98a1a' } }],
  bed: [{ add: [['rug_round', 1.3, .7, 0, .5]] }, { paint: { 'Rose fabric': '#ef4a4a', 'Sun fabric': '#ffd23f', 'Cream fabric': '#ffdf9e' } }, { add: [['nightstand', 1.05, -.7], ['lamp_small', 1.05, -.7, .52, 1.1]] }, { add: [['plant_big', 1.75, -.72, 0, .8]], paint: { Wood: GOLD, 'Wood dark': '#d98a1a' } }],
  bath: [{ add: [['plant_small', 1.15, -.15]] }, { paint: { Porcelain: '#ff9d6e', White: '#fff1d2' } }, { add: [['stool', 1.2, .45, 0, .8], ['yarn_basket', -1.15, .2, 0, .5]] }, { add: [['lamp_small', 1.2, .45, .4, .6], ['lamp_small', -.82, -.3, .58, .4]], paint: { Steel: GOLD, White: '#ffe2a0' } }],
  sink: [{ add: [['plant_small', -.5, .05]] }, { paint: { 'Mint paint': '#ff8a5a' } }, { add: [['rug_round', 0, .75, 0, .4]] }, { add: [['lamp_small', -.5, -.1, 0, 1]], paint: { Steel: GOLD, 'Mint paint': '#ffb92e' } }],
};
const place = (kit: string) => FURNITURE.find(p => p.kit === kit)!;
/** What the house wears now: level pieces, colours, sheets, and the second duck once it was found. */
export function cottageLook(s: SaveState): CottageLook {
  const list: DecorPlacement[] = [], paints: CottageLook['paints'] = {}, still: string[] = [];
  let sig = '';
  for (const id of PIECES) {
    const level = pieceLevel(s, id), at = place(KIT[id]), covered = dusty(s, id); sig += covered ? '|d' : '|' + level;
    if (covered) { paints[KIT[id]] = { '*': LINEN }; still.push(id); continue; }
    for (const step of DRESS[id].slice(0, level - 1)) {
      for (const [kit, x, z, y = 0, scale = 1, rot = 0] of step.add ?? []) list.push({ kit, x: at.x + x, z: at.z + z, y: y + (id === 'tea' ? at.y ?? 0 : 0), scale, rot });
      if (step.paint) Object.assign(paints[KIT[id]] ??= {}, step.paint);
    }
  }
  if (found(s, 'duckling')) { const at = place('duck'); list.push({ kit: 'duck', x: at.x - .42, z: at.z + .1, y: at.y, scale: .6, rot: .5 }); sig += '|duck'; }
  return { sig, list, paints, still };
}

// ---- words ----
/** Secret → its picture, its title, what is found, and what the card says while it still waits. */
export const FINDS: Record<string, readonly [icon: string, title: string, text: string, hint: string]> = {
  key: ['🗝️', 'A key behind the cushion', 'A small brass key, and half a biscuit. The label says: "SPARE. DO NOT LOSE. W."', 'Something rattles in here. A better sofa might let go of it.'],
  tin: ['🍯', 'A tin behind the tea', '"TEA FOR GUESTS." Inside are a jar of honey and a list of all the guests. Pepper. Pepper. Pepper.', 'There is a shelf behind the kettle. You can not reach it yet.'],
  letter: ['✉️', 'A letter behind the painting', '"Dear Pepper, I tried to paint your soup. It looks like a pond with carrots. I am sorry. W."', 'The canvas is thicker than it should be. Better paint might show why.'],
  duckling: ['🦆', 'A second duck', 'Under the tub sits a smaller duck with a tag round its neck: "FIRST MATE." It moves in at once.', 'Something very small squeaks back from under the tub.'],
  scarf: ['🧣', 'A scarf in the chimney wall', 'It is very long. One end says SPROUT. The other end is not finished. Pepper has never seen it before. She is holding the needles.', 'A brick is frozen stuck. Warm the forest, and it may come loose.'],
  cows: ['🐄', "Barley's list, under the mattress", '"Cows who snore: Daisy. Cows who do not snore: none. Cows who say it is me: all."', 'The mattress crackles like paper. First calm the bear in the canyon.'],
  wrappers: ['🍬', 'Something sweet behind the pipe', 'Eleven sweet wrappers and one left sock. On the wall, in soap: "NIB WAS NOT HERE."', 'A trail of sugar ends here. It smells of a cake, on a pink planet.'],
  drawer: ['📖', 'The last page in the drawer', '"To whoever keeps the house next: the third plank by the door creaks. Do not mend it. It tells you that somebody has come home. W."', 'A locked drawer. It wants a key, and a house with every piece at level 3.'],
};
const CLEANED: Partial<Record<Piece, string>> = {
  sofa: 'Under the sheet: a sofa! And a great deal of dust.', tea: 'The kettle sneezes once and shines again.', easel: 'Somebody painted here. Now it is your turn.', bath: 'Under the sheet sits a duck. It has been waiting.', sink: 'You can see your face in it again. Hello!',
};
const BUFFS: Record<string, string> = { regen: 'regeneration', def: 'defence', haste: 'attack speed', speed: 'movement speed', luck: 'luck', xp: 'experience' };
type Say = GameServices['t'];
const num = (v: number) => String(Math.round(v * 10) / 10);
/** What the next level changes, in plain words: only the numbers that move. */
export function gains(id: Piece, level: number, t: Say): string[] {
  const plan = activity(id)!, now = atLevel(plan, level), next = atLevel(plan, level + 1), out: string[] = [];
  const key = Object.keys(now.buff ?? {}).find(k => k !== 'time') as keyof BuffDef | undefined;
  if (key) {
    const a = now.buff![key]!, b = next.buff![key]!, show = (v: number) => key === 'regen' || key === 'def' ? `+${v}` : `+${Math.round(v * 100)}%`;
    if (a !== b) out.push(`${show(a)} → ${show(b)} ${t(BUFFS[key])}`);
    if (now.buff!.time !== next.buff!.time) out.push(t('lasts {from} → {to} min', { from: num(now.buff!.time / 60), to: num(next.buff!.time / 60) }));
  } else if (now.xpShare !== next.xpShare) out.push(t('{from}% → {to}% of a level per painting', { from: num(now.xpShare! * 100), to: num(next.xpShare! * 100) }));
  if (now.cooldownMin !== next.cooldownMin) out.push(t('ready again after {from} → {to} min', { from: num(now.cooldownMin!), to: num(next.cooldownMin!) }));
  return out;
}
const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
type Words = Pick<GameServices, 't'> & { mini(id: string): string; have(id: string): number; name(id: string): string };
/** The card for the thing within reach, or '' when it has nothing to say. */
export function cardHtml(s: SaveState, id: ActivityId, w: Words): string {
  if (dusty(s, id)) return '';
  const { t } = w, secret = secretAt(s, id), ready = !!secret && secretReady(s, secret), piece = isPiece(id) ? id : null; if (!piece && !secret) return '';
  const level = pieceLevel(s, id), top = level >= MAX_PIECE_LEVEL;
  let html = `<div class="hc-head"><strong>${esc(t(activity(id)!.name))}</strong>${piece ? `<span class="hc-pips" role="img" aria-label="${esc(t('Level {level} / {max}', { level, max: MAX_PIECE_LEVEL }))}">${Array.from({ length: MAX_PIECE_LEVEL }, (_, n) => `<i class="${n < level ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>`;
  if (ready) html += `<button type="button" class="hc-find" data-cottage="find">✨ ${esc(t('Look closer'))}</button>`;
  else if (secret) html += `<p class="hc-hint">${esc(t(FINDS[secret.id][3]))}</p>`;
  if (piece && !top) {
    const cost = pieceCost(piece, level), can = canUpgradePiece(s, piece);
    html += `<p class="hc-gain">${gains(piece, level, t).map(esc).join('<br>')}</p><button type="button" class="hc-up${can ? '' : ' short'}" data-cottage="upgrade"><b>⬆ ${esc(t('Upgrade'))}</b><span class="hc-cost"><span class="${s.energy >= cost.energy ? '' : 'lack'}">ϟ ${cost.energy}</span>${Object.entries(cost.materials).map(([item, n]) => `<span class="${w.have(item) >= n! ? '' : 'lack'}" title="${esc(w.name(item))}">${w.mini(item)}${Math.min(w.have(item), 999)}/${n}</span>`).join('')}</span></button>`;
  } else if (piece) html += `<p class="hc-gain">★ ${esc(t('As good as it gets'))}</p>`;
  return html;
}
/** The finds so far, under the bookshelf's collection log. */
export function findsHtml(s: SaveState, t: Say): string {
  const mine = SECRETS.filter(x => found(s, x.id));
  return `<h4 class="house-h">🗝️ ${esc(t('Secrets of the house'))} · ${mine.length}/${SECRETS.length}</h4>${mine.length ? `<ul class="house-list">${mine.map(x => `<li>${FINDS[x.id][0]} ${esc(t(FINDS[x.id][1]))}<small>${esc(t(FINDS[x.id][2]))}</small></li>`).join('')}</ul>` : `<p class="fineprint">${esc(t('Nothing found yet. Make the furniture better and keep your eyes open.'))}</p>`}`;
}

// The sheet comes as text inside this chunk, as in low-health.ts. Node tests have no bundler and no page: they get none.
const sheets: Record<string, string> = typeof document === 'undefined' ? {} : import.meta.glob('./cottage.css', { query: '?inline', import: 'default', eager: true });
/** Seconds between two sparkles over a waiting secret, and between two looks at the card. */
const SPARKLE = 1.3, LOOK = .15;

export function mount(s: GameServices) {
  if (typeof document === 'undefined') return;
  const { t, world } = s, rules = s.story.rules, style = document.createElement('style'); style.textContent = Object.values(sheets).join(''); document.head.append(style);
  const card = document.createElement('div'); card.id = 'house-care'; card.hidden = true; document.body.append(card);
  const words: Words = { t, mini: s.story.mini, have: id => rules.pantry(s.state(), id), name: id => t(rules.ITEMS[id]?.name ?? id) };
  let shown = '', at: ActivityId | null = null, look = 0, sparkle = 0, busy = false;
  const spot = (id: string) => { const a = activity(id)!; return { x: a.at.x, y: a.y, z: a.at.z }; };
  /** One request at a time; an answer that lands outdoors changes the save and shows nothing there. */
  const ask = async <T>(type: string, id: string, done: (r: T) => void) => { if (busy) return; busy = true; const before = s.state(); try { const r = await s.perform<T>(type, { id }); if (r && world.interior && s.state() === before) done(r); } finally { busy = false; look = 0; } };
  const cheer = (id: string, colors: string[], n = 34) => { const p = spot(id); world.fx?.burst(p, { n, color: colors, glow: true, size: .11, speed: 3, up: 4.2, gravity: 3, life: 1.1, y: .1 }); world.fx?.ring({ x: p.x, z: p.z }, { color: colors[0], from: .3, to: 2.2, life: .6 }); };
  const upgrade = (id: Piece) => ask<{ level: number }>('houseUpgrade', id, r => {
    cheer(id, ['#ffd84a', '#fff3b0', '#ff9d4a']); world.fx?.text(spot(id), t('Level {level}!', { level: r.level }), 'callout'); s.tone('rewardMedium');
    s.toast(t('{name} is now level {level}!', { name: t(activity(id)!.name), level: r.level }), activity(id)!.icon);
  });
  const find = (id: string, where: ActivityId) => ask<{ energy: number; items: Record<string, number> }>('houseFind', id, r => {
    const [icon, title, text] = FINDS[id], n = SECRETS.filter(x => found(s.state(), x.id)).length; cheer(where, ['#ffe36b', '#ffffff', '#ffb04a'], 24); s.tone('rewardLarge');
    s.openDialog('house-find', t(title), `<div class="hc-found"><span class="hc-found-icon">${icon}</span><p>${esc(t(text))}</p><div class="hc-prize"><span>ϟ +${r.energy}</span>${Object.entries(r.items).map(([item, k]) => `<span>${s.story.mini(item)} ${esc(words.name(item))} ×${k}</span>`).join('')}</div><p class="fineprint">${esc(t('{count} of {total} secrets found. Read them again at the bookshelf in the study.', { count: n, total: SECRETS.length }))}</p></div><div class="button-row"><button class="primary" data-action="close">${esc(t('Lovely!'))}</button></div>`, t('A SECRET OF THE HOUSE'), icon);
  });
  card.addEventListener('click', event => {
    const action = (event.target as HTMLElement).closest<HTMLElement>('[data-cottage]')?.dataset.cottage, id = at; if (!action || !id || cottage.near !== id) return;
    const secret = secretAt(s.state(), id);
    if (action === 'upgrade' && isPiece(id)) void upgrade(id); else if (action === 'find' && secret) void find(secret.id, id);
  });
  Object.assign(cottage, {
    look: cottageLook,
    verb: (id: ActivityId) => dusty(s.state(), id) ? t('Pull off the sheet') : null,
    use: (id: ActivityId) => {
      if (!dusty(s.state(), id)) return false;
      void ask<{ id: Piece }>('houseClean', id, () => { cheer(id, ['#f3e3c0', '#ffffff', '#e6cf9f'], 30); s.tone('pop'); s.toast(t(CLEANED[id as Piece] ?? ''), '🧹'); });
      return true;
    },
    finds: () => findsHtml(s.state(), t),
  } satisfies Partial<typeof cottage>);
  s.onFrame(dt => {
    if ((look -= dt) <= 0) {
      look = LOOK; at = world.interior ? cottage.near : null;
      const html = at ? cardHtml(s.state(), at, words) : '';
      if (html !== shown) { shown = html; if (html) card.innerHTML = html; card.hidden = !html; }
    }
    if (world.interior && (sparkle -= dt) <= 0) {
      sparkle = SPARKLE;
      if (!s.modal()) for (const x of SECRETS) if (secretReady(s.state(), x)) world.fx?.burst(spot(x.at), { n: 4, color: ['#ffe36b', '#fff8d0'], glow: true, size: .09, speed: .7, up: 1.6, gravity: -.4, life: 1.2, y: .25, spread: 2 });
    }
  });
}
