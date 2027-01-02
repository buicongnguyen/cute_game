/**
 * Life inside the cottage (house-ui.ts wires it): the "use" prompt for the nearest activity and its glowing ring,
 * what each activity does when used (house-activities.ts rules through the 'houseUse' action, feedback with fx,
 * sound and toasts), the trophy wall and collection log panels, friends' speech bubbles and the radio's music box.
 *
 * Per frame it only measures distances to a fixed list and moves one bubble; the prompt's DOM changes only when the
 * nearest activity (or its cooldown second) changes.
 */
import { viewWidth, viewHeight } from './viewport.ts';
import { t } from './i18n.ts';
import type { Entity, World } from './world.ts';
import type { HouseSession, ActivityEntity } from './house-session.ts';
import { TalkBag, lineFor, exchangeFor, bossLine, bossSelfLine } from './house-talk.ts';
import type { RoomId } from './house.ts';
import { ACTIVITIES, activity, collectionLog, cooldownLeft, decorPlacements, decorSignature, friendLabel, ownActivity, trophies, photos, type Activity, type UseResult } from './house-activities.ts';
import { cottage, pieceLevel } from './house-upgrades.ts';
import { PLANETS, type BuffDef } from './content.ts';
import * as T from 'three';
import { activityBox } from './house-hotspots.ts';
import { radio } from './audio-settings.ts';

export interface LifeDeps {
  world: World; house: HouseSession;
  visiting(): boolean; blocked(): boolean;
  perform(type: string, payload?: Record<string, unknown>): Promise<unknown>;
  openDialog(type: string, title: string, body: string, kicker?: string, icon?: string): void;
  toast(message: string, icon?: string): void; tone(kind?: string): void;
  ownGear(): void; looks?(): void; quests?(): void; soundOn(): boolean;
  /** Sleep fades the screen out and back (house-ui's veil). */
  dim(seconds: number): void;
  /** Re-route a tap as another entity kind (stove → cook, workbench → craft, globe → travel). */
  route(e: Entity): void;
}
/** How close the explorer must be for the prompt (metres). */
export const REACH = 1.9;
const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** The nearest activity within reach of (x, z), or null. Allocation-free. */
export function nearestActivity(x: number, z: number, reach = REACH): Activity | null {
  let best: Activity | null = null, bestD = reach * reach;
  for (const a of ACTIVITIES) { const dx = a.at.x - x, dz = a.at.z - z, d = dx * dx + dz * dz; if (d < bestD) { bestD = d; best = a; } }
  return best;
}
const BUFF_NAMES: Record<string, string> = { regen: 'regeneration', def: 'defence', haste: 'attack speed', speed: 'movement speed', luck: 'luck', xp: 'experience' };
export function buffText(buff: BuffDef | undefined) {
  if (!buff) return '';
  const parts = Object.entries(buff).filter(([k]) => k !== 'time').map(([k, v]) => k === 'regen' || k === 'def' ? `+${v} ${t(BUFF_NAMES[k])}` : `+${Math.round((v as number) * 100)}% ${t(BUFF_NAMES[k] ?? k)}`);
  return `${parts.join(', ')} · ${Math.round(buff.time / 60 * 10) / 10} ${t('min')}`;
}

export function initHouseLife(d: LifeDeps) {
  const { world, house } = d, view = house.view;
  const prompt = document.createElement('button'); prompt.id = 'house-prompt'; prompt.type = 'button'; prompt.hidden = true; document.body.append(prompt);
  const bubble = document.createElement('div'); bubble.id = 'house-bubble'; bubble.hidden = true; (document.getElementById('bubble-layer') ?? document.body).append(bubble);
  // Before the features are mounted there is no player yet: remember the wish (features-audio/radio.ts starts it) and ask for them again.
  const music = { get playing() { return !!radio.box?.playing; }, start() { if (radio.box) radio.box.start(); else if (!radio.want) { radio.want = true; radio.ask?.(); } }, stop() { radio.want = false; radio.box?.stop(); } };
  let near: Activity | null = null, shown = '', scan = 0, chatClock = 4, chatLeft = 0, chatFriend: T.Object3D | null = null, decorClock = 0, bubbleAt = '';
  // Online the cooldown stamps are the server's: measure them on its clock (the last reply's `at`), as fish-hunting-view does.
  let clockOffset = 0, using = false;
  const now = () => Date.now() + clockOffset;
  // The explorer as a bubble anchor: same shape as a friend's group (position + parent).
  const bossBody = { position: world.position, parent: true } as unknown as T.Object3D;
  const v = new T.Vector3(), talk = new TalkBag(), queue: { who: T.Object3D; text: string }[] = [];
  const fx = (a: Activity) => ({ x: a.at.x, y: a.y, z: a.at.z });

  const feedback = (a: Activity, r: UseResult) => {
    const at = fx(a), f = world.fx;
    const colour = ({ sofa: '#ffd0e0', fire: '#ffb04a', tea: '#c8f5ff', bed: '#d6c2ff', bath: '#bfefff', sink: '#e8fbff', easel: '#ffb3c7' } as Record<string, string>)[a.id] ?? '#ffffff';
    f?.burst(at, { n: 16, color: colour, speed: 2.4, up: 3, size: .1, life: 1, glow: true, gravity: -1, y: 0 });
    f?.ring({ x: a.at.x, z: a.at.z }, { color: colour, from: .3, to: 1.8, life: .6 });
    if (r.healed > 0) f?.text(at, `+${Math.round(r.healed)}`, 'heal');
    if (a.id === 'bed') { d.dim(1.4); f?.text(at, 'Zzz…', 'callout'); }
    else if (a.id === 'easel') f?.text(at, `+${Math.round(r.xp)} XP`, 'callout');
    else f?.text(at, t(a.verb) + '!', 'callout');
    d.tone(a.id === 'bath' || a.id === 'sink' || a.id === 'tea' ? 'splash' : a.id === 'bed' ? 'rewardSmall' : 'success');
    const note = a.id === 'easel' ? t('A new painting for the craft room wall! +{n} XP', { n: Math.round(r.xp) }) : a.note ? t(a.note, { n: r.buff?.regen ?? 0 }) : t(a.verb);
    // The plan's notes name level 1's numbers; an upgraded piece says its own.
    if (r.buff && pieceLevel(world.state, a.id) > 1) return d.toast(`${t(a.name)}: ${buffText(r.buff)}`, a.icon);
    d.toast(r.buff ? `${note} · ${Math.round(r.buff.time / 60 * 10) / 10} ${t('min')}` : note, a.icon);
  };
  const use = async (a: Activity) => {
    if (!d.visiting() && cottage.use?.(a.id)) return; // the dust sheet comes off first (features/cottage.ts)
    if (a.kind === 'open') {
      if (a.id === 'trophies') return trophyWall();
      if (a.id === 'books') return collectionPanel();
      if (a.id === 'diary') { d.tone('pop'); return d.quests?.(); }
      if (a.id === 'wardrobe' || a.id === 'mirror') { if (d.visiting()) return d.toast('Enjoy looking around. Your own garden is waiting at home.', '🌷'); return a.id === 'mirror' && d.looks ? d.looks() : d.ownGear(); }
      const e = world.entities.find(x => x.id === 'house:' + a.id); if (e) d.route(e); return;
    }
    if (a.kind === 'fun') {
      if (a.id === 'duck') { d.tone('pop'); world.fx?.text(fx(a), t('Squeak!'), 'callout'); world.fx?.burst(fx(a), { n: 8, color: '#ffe36b', speed: 2, up: 3, size: .08, glow: true, y: 0 }); return; }
      if (a.id === 'radio') { if (music.playing) { music.stop(); d.toast('The radio is off.', '📻'); } else if (d.soundOn()) { music.start(); d.toast(radio.box ? 'A cosy tune fills the cottage.' : 'The radio is warming up…', '🎶'); } else d.toast('Turn up the music volume in Settings to hear the radio.', '🔇'); return; }
    }
    if (d.visiting()) return d.toast('Enjoy looking around. Your own garden is waiting at home.', '🌷');
    const left = cooldownLeft(world.state, a.id, now());
    if (left > 0) { d.tone('click'); return d.toast(t('{name} is ready again in {time}.', { name: t(a.name), time: mmss(left) }), '⏳'); }
    // One request at a time: an online double tap used to show a success and then a "cooling down" error.
    if (using) return; using = true; const owner = world.state;
    try {
      const r = await d.perform('houseUse', { id: a.id }) as UseResult | null;
      if (!r) return;
      if (Number.isFinite(r.at)) clockOffset = r.at - Date.now();
      // A reply that lands after leaving the cottage (or the save changed) must not play its effects outdoors.
      if (house.inside && world.state === owner) { feedback(a, r); shown = ''; syncDecor(); }
    } finally { using = false; }
  };

  const trophyWall = () => {
    const s = world.state, cups = s.bosses ?? [], friends = photos(s);
    const planetName = (key: string) => { const [p, type] = key.split(':'); const def = (PLANETS as Record<string, { name: string; icon: string }>)[p]; return `${def?.icon ?? '🏆'} ${esc(t((type ?? p).replace(/_/g, ' ')))} <small>${esc(t(def?.name ?? p))}</small>`; };
    d.tone('pop');
    d.openDialog('house-trophies', t('Trophy wall'), `<p class="intro">${t('Every boss you beat puts a cup on the shelf; every friend you rescue hangs a photo by the fire.')}</p>`
      + `<h4 class="house-h">🏆 ${t('Bosses beaten')} · ${cups.length}</h4>${cups.length ? `<ul class="house-list">${cups.map(c => `<li>${planetName(c)}</li>`).join('')}</ul>` : `<p class="fineprint">${t('No trophies yet. Beat a boss in the wild!')}</p>`}`
      + `<h4 class="house-h">📷 ${t('Friends rescued')} · ${friends.length}</h4>${friends.length ? `<ul class="house-list">${friends.map(f => `<li>🤝 ${esc(t(friendLabel(f)))}</li>`).join('')}</ul>` : `<p class="fineprint">${t('Rescue a friend from a cage to hang their photo.')}</p>`}`, t('LIVING ROOM'), '🏆');
  };
  const collectionPanel = () => {
    const log = collectionLog(world.state);
    d.tone('pop');
    d.openDialog('house-collection', t('Collection log'), `<div class="house-log-total"><b>${log.pct}%</b><span>${t('of the encyclopaedia complete')}</span></div>`
      + log.rows.map(r => `<div class="house-log-row"><span class="house-log-icon">${r.icon}</span><div><strong>${esc(t(r.label))}</strong><div class="house-bar"><i style="width:${r.pct}%"></i></div></div><b>${r.have}/${r.total}</b></div>`).join('') + (d.visiting() ? '' : cottage.finds?.() ?? ''), t('STUDY'), '📚');
  };

  /** Trophies, photos and paintings follow the save (rebuilds the batch only when they change). */
  const syncDecor = () => { const s = world.state, look = cottage.look?.(s); view.setDecor(decorSignature(s) + (look?.sig ?? ''), look ? [...decorPlacements(s), ...look.list] : decorPlacements(s), look); };

  const project = (x: number, y: number, z: number) => { v.set(x, y, z).project(world.camera); return [(v.x + 1) / 2 * viewWidth(), (1 - v.y) / 2 * viewHeight()] as const; };
  const frame = (dt: number) => {
    if (!house.inside) { cottage.near = null; if (!prompt.hidden) prompt.hidden = true; if (!bubble.hidden) bubble.hidden = true; view.highlight.visible = false; if (music.playing || radio.want) music.stop(); return; }
    if (music.playing && !d.soundOn()) music.stop(); // sound switched off in Settings
    radio.box?.tick(dt);
    if ((decorClock -= dt) <= 0) { decorClock = .5; syncDecor(); }
    // The nearest activity: re-measured 8 times a second, the DOM touched only when the text changes.
    if ((scan -= dt) <= 0) {
      scan = .12; near = d.blocked() ? null : nearestActivity(world.position.x, world.position.z);
      const left = near ? cooldownLeft(world.state, near.id, now()) : 0;
      const own = near && ownActivity(world.state, near.id), cover = near && !d.visiting() ? cottage.verb?.(near.id) : null;
      cottage.near = near && !d.visiting() ? near.id : null;
      const label = near ? `${near.icon}|${cover ?? t(near.verb)}|${own?.buff ? buffText(own.buff) : ''}|${left > 0 ? mmss(left) : ''}|${near.id === 'radio' && music.playing ? 1 : 0}` : '';
      if (label !== shown) {
        shown = label; prompt.hidden = !near;
        if (near) { prompt.innerHTML = `<span class="hp-icon">${cover ? '🧹' : near.icon}</span><span class="hp-text"><span class="hp-verb">${esc(cover ?? (near.id === 'radio' && music.playing ? t('Stop music') : t(near.verb)))}</span>${left > 0 ? `<small>⏳ ${mmss(left)}</small>` : own?.buff && !cover ? `<small>${esc(buffText(own.buff))}</small>` : ''}</span>`; prompt.classList.toggle('cooling', left > 0); prompt.setAttribute('aria-label', cover ?? t(near.verb)); }
      }
      // The ring goes round the thing itself (its footprint), not the spot where you stand to use it.
      view.placeRing(view.highlight, near ? activityBox(near.id) ?? { x0: near.at.x - .5, x1: near.at.x + .5, z0: near.at.z - .5, z1: near.at.z + .5 } : null);
    }
    // Friends chat now and then: one bubble at a time, above whoever is settled.
    if (chatLeft > 0) {
      chatLeft -= dt;
      // A friend who left (sent out, the house rebuilt) takes the bubble away; the DOM is written only when it moves.
      if (chatLeft <= 0 || !chatFriend || !chatFriend.parent) { bubble.hidden = true; chatFriend = null; queue.length = 0; }
      else { const p = chatFriend.position, [x, y] = project(p.x, p.y + 1.9, p.z), at = x < 90 || x > viewWidth() - 90 || y < 60 ? 'hidden' : `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%, -100%)`;
        if (at !== bubbleAt) { bubbleAt = at; if (at === 'hidden') bubble.style.visibility = 'hidden'; else { bubble.style.visibility = ''; bubble.style.transform = at; } } }
    } else if (queue.length) {
      // The reply of a two-friend exchange follows the first line.
      const next = queue.shift()!; bubble.textContent = next.text; bubble.hidden = false; chatFriend = next.who; chatLeft = 3.2;
    } else if ((chatClock -= dt) <= 0) {
      chatClock = 3 + Math.random() * 4;
      const settled = [...view.friends.values()].filter(f => Math.hypot(f.spot.x - f.group.position.x, f.spot.z - f.group.position.z) < .1);
      const near = settled.find(f => Math.hypot(f.group.position.x - world.position.x, f.group.position.z - world.position.z) < 3);
      const pick = near && Math.random() < .6 ? near : settled[Math.floor(Math.random() * settled.length)];
      if (near && pick === near) { bubble.textContent = t(bossLine(talk, near.stage)); bubble.hidden = false; chatFriend = near.group; chatLeft = 3.6; }
      else if (!pick || Math.random() < .12) {
        // The boss talks too: a mutter above the explorer.
        bubble.textContent = t(bossSelfLine(talk)); bubble.hidden = false; chatFriend = bossBody; chatLeft = 3.2;
      } else if (pick) {
        const room = ((pick.spot as { room?: RoomId }).room ?? 'living'), mate = settled.find(f => f !== pick && (f.spot as { room?: RoomId }).room === room);
        const pair = mate && Math.random() < .35 ? exchangeFor(talk, room) : null;
        if (pair && mate) { queue.push({ who: mate.group, text: t(pair[1]) }); bubble.textContent = t(pair[0]); }
        else bubble.textContent = t(lineFor(talk, { room, stage: pick.stage, role: pick.role }));
        bubble.hidden = false; chatFriend = pick.group; chatLeft = 3.4;
      }
    }
  };
  prompt.addEventListener('click', () => { if (near && !d.blocked()) void use(near); });
  /** Taps on activity entities (house-ui's interact calls this first). */
  const interact = (e: Entity) => { const id = (e as ActivityEntity).activity; const a = id ? activity(id) : undefined; if (!a || e.kind !== 'house-use') return false; void use(a); return true; };
  return { frame, interact, use, nearest: () => near, music, trophies: () => trophies(world.state) };
}
