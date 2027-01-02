/**
 * The Practice Yard (rules: practice-rules.ts): a small fenced-off place outside the north gate with four mats, one for each
 * fighting skill. It stands on the home world in every kind of play; on it creatures keep out (safe-zone.ts YARD). A mat
 * opens the yard's window, and from there a round begins (round.ts), with a button or in front of the camera.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Entity } from '../world.ts';
import type { KitPart } from '../assets.ts';
import { YARD } from '../safe-zone.ts';
import { freshRounds, practiceBest, practiceNeed, practicePoints, type PracticeResult } from '../practice-rules.ts';
import { EXERCISES } from './exercises.ts';
import { mountRound } from './round.ts';
import './practice.css';

/** What stands in the yard: [model, x, z from its middle, how wide it is to walk round]. The gate's two posts are apart. */
const THINGS = [['yard_gate', 0, 5.2, 0], ['yard_dummy', -2.9, -4, .55], ['yard_sack', 0, -4.3, .95], ['yard_rack', 3.2, -3.9, .9]] as const, POSTS = [-1.62, 1.62];
const LEVELS = 5, /** The mats lie flatter than they were made: one walks over them. */ MAT = .5, /** From here (m) the yard may come into view (an upright phone sees 30 m ahead). */ SEEN = 32;
export const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** All of it as one mesh for each material: the yard is a draw or two. */
function joined(pieces: readonly { parts: readonly KitPart[]; at: T.Matrix4 }[]) {
  const sets = new Map<T.Material, { part: KitPart; at: T.Matrix4 }[]>();
  for (const { parts, at } of pieces) for (const part of parts) sets.set(part.material, [...sets.get(part.material) ?? [], { part, at }]);
  return [...sets].map(([material, set]) => {
    const names = Object.keys(set[0].part.geometry.attributes).filter(name => set.every(p => p.part.geometry.hasAttribute(name))), data = names.map(() => [] as number[]), index: number[] = []; let first = 0;
    for (const { part, at } of set) {
      const g = part.geometry.clone().applyMatrix4(at.clone().multiply(part.matrix)), count = g.getAttribute('position').count;
      names.forEach((name, k) => { const a = g.getAttribute(name); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) data[k].push(a.getComponent(i, c)); });
      for (let i = 0, n = g.index?.count ?? count; i < n; i++) index.push(first + (g.index ? g.index.getX(i) : i)); first += count; g.dispose();
    }
    const geometry = new T.BufferGeometry(); names.forEach((name, k) => geometry.setAttribute(name, new T.Float32BufferAttribute(data[k], set[0].part.geometry.getAttribute(name).itemSize))); geometry.setIndex(index); geometry.computeBoundingSphere(); geometry.userData.sharedKit = true;
    const mesh = new T.Mesh(geometry, material); mesh.castShadow = mesh.receiveShadow = true; mesh.raycast = () => {}; mesh.name = 'practice-yard'; return mesh;
  });
}

export function mount(s: GameServices) {
  const w = s.world, { t } = s, { landKit, KIT_FILES, ownGround } = s.home;
  let meshes: T.Mesh[] = [], root: T.Object3D | null = null, mats: Entity[] = [], beat = 0, told = s.pref('yard-told') === '1';
  /** The fourth skill is the attack chain while jumping is on, as at the upgrade bench (moves.ts CHAIN_SKILL). */
  const skill = (i: number) => i === 3 && w.jumpRules ? { name: 'Attack chain', icon: '⚔️' } : { name: EXERCISES[i].skill, icon: EXERCISES[i].skillIcon };
  const level = (i: number) => Math.max(0, Math.min(LEVELS, s.state().skillLevels?.[i] ?? 0));
  const here = () => w.planet === 'home' && !document.body.classList.contains('in-mode');
  const far = () => Math.hypot(w.position.x - YARD.x, w.position.z - YARD.z);
  /** The pictures only: put up when the explorer comes near, freed when they are far away (the posts and the mats' places stay). */
  function show() {
    const near = far(); if (meshes.length ? near > SEEN + 6 : near > SEEN) { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; return; }
    if (!root || root !== w.root || meshes[0]?.parent === root) return; for (const m of meshes) m.removeFromParent();
    if (!meshes.length) build(); for (const m of meshes) { m.updateMatrix(); m.matrixAutoUpdate = false; root.add(m); }
  }

  function build() {
    meshes = joined([...THINGS.map(([name, x, z]) => ({ parts: landKit.mergedParts(name)!, at: new T.Matrix4().makeTranslation(YARD.x + x, 0, YARD.z + z) })),
      ...EXERCISES.map(e => ({ parts: landKit.mergedParts('yard_mat', { 'Land cloth': e.color })!, at: new T.Matrix4().makeScale(1, MAT, 1).setPosition(YARD.x + e.at[0], 0, YARD.z + e.at[1]) }))]);
  }
  /** Puts the yard into the world as it stands now: after every build of home. */
  function raise() {
    if (!landKit.has('yard_gate')) return; if (root === w.root && mats.every(e => w.entities.includes(e)) && mats.length) return;
    root = w.root; mats = []; if (!here() || w.interior) { root = null; return; } show();
    for (const [name, x, z, r] of THINGS) if (r) w.obstacle(YARD.x + x, YARD.z + z, r); else if (name === 'yard_gate') for (const px of POSTS) w.obstacle(YARD.x + px, YARD.z + z, .24);
    EXERCISES.forEach((e, i) => { const box = new T.Mesh(new T.BoxGeometry(2, .5, 2).translate(0, .25, 0)), group = new T.Group(); box.visible = false; group.add(box); mats.push(w.addEntity('yard', e.name, e.icon, group, YARD.x + e.at[0], YARD.z + e.at[1], .7, i)); });
  }

  // ---- the yard's window
  const camera = () => !!globalThis.navigator?.mediaDevices?.getUserMedia;
  const bar = (i: number) => { const need = practiceNeed(s.state(), i), have = practicePoints(s.state(), i); return `<span class="yard-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${need || 1}" aria-valuenow="${need ? have : 1}"><i style="width:${need ? Math.round(have / need * 100) : 100}%"></i><em>${need ? `${have} / ${need}` : esc(t('Highest level'))}</em></span>`; };
  function dialog(chosen = -1) {
    const fresh = freshRounds(s.state()), order = EXERCISES.map((_, i) => i).sort((a, b) => Number(b === chosen) - Number(a === chosen));
    const rows = order.map(i => { const e = EXERCISES[i], k = skill(i), best = practiceBest(s.state(), i); return `<div class="yard-row${i === chosen ? ' chosen' : ''}" style="--mat:${e.color}"><span class="yard-icon">${e.icon}</span><div><b>${esc(t(e.name))}</b><small>${k.icon} ${esc(t(k.name))} · ${esc(t('Level {n}', { n: level(i) }))}${best ? ` · ⭐ ${best}/20` : ''}</small>${bar(i)}</div><span class="yard-go"><button class="primary" data-yard="button" data-index="${i}">${esc(t('Train'))}</button>${camera() ? `<button class="soft-button" data-yard="camera" data-index="${i}" aria-label="${esc(t('Train with the camera: {name}', { name: t(e.name) }))}">📷</button>` : ''}</span></div>`; }).join('');
    s.openDialog('practice', 'Practice Yard', `<div class="yard-page"><p class="yard-fresh">${esc(fresh ? t('Fresh muscles: {n} more rounds count double today', { n: fresh }) : t('Every round counts. Double rounds come back tomorrow.'))}</p>${rows}<ul class="yard-how"><li><b>${esc(t('Train'))}</b> ${esc(t('Press in time with the beat, and your explorer does the exercise.'))}</li>${camera() ? `<li><b>📷</b> ${esc(t('Do it yourself in front of the camera. The picture stays on this device: nothing is saved or sent.'))}</li>` : ''}</ul></div>`, t('A full bar makes a skill stronger'), '🏋️');
  }
  const round = mountRound(s, { skill, level, finish: (index, score) => s.perform<PracticeResult>('practiceDone', { index, score }, { quiet: true }), again: i => dialog(i) });
  document.addEventListener('click', event => {
    const button = (event.target as Element | null)?.closest?.<HTMLElement>('[data-yard]'); if (!button || s.modal() !== 'practice') return; const index = Number(button.dataset.index); if (!EXERCISES[index]) return;
    s.closeDialog(); void round.start(index, button.dataset.yard === 'camera' ? 'camera' : 'button');
  });
  const before = w.land; w.land = e => { if (e.kind !== 'yard') return before?.(e) ?? false; if (w.state === s.state() && !round.on) dialog(e.index); return true; };

  const built = w.onBuilt; w.onBuilt = () => { built?.(); raise(); };
  s.onFrame(dt => {
    round.frame(dt); if ((beat -= dt) > 0) return; beat = .5;
    const on = here(), at = ownGround.indexOf(YARD); if (on && at < 0) ownGround.push(YARD); else if (!on && at >= 0) ownGround.splice(at, 1);
    if (on && !w.interior) { if (root !== w.root) raise(); else show(); }
    // Once, when the first fight is behind them: where it is, in Pepper's words.
    if (!told && Math.hypot(w.position.x - YARD.x, w.position.z - YARD.z) < 12) { told = true; s.setPref('yard-told', '1'); }
    if (!told && on && !document.body.classList.contains('talking') && Math.hypot(w.position.x, w.position.z) < 17 && s.state().level >= 2 && !s.state().practice && s.story.free() && !document.body.classList.contains('in-film')) { told = true; s.setPref('yard-told', '1'); s.toast(t('Pepper: the old practice yard is open again, just outside the north gate. Train there and your skills grow!'), '🏋️'); }
  });
  void landKit.also(KIT_FILES.yard).then(raise); Object.assign(globalThis, { zooYard: { round, dialog } });
}
