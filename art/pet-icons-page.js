// The browser's half of pet-icons.mjs: every little companion on a clear ground, in the village's light, with its ink.
import * as T from 'three';
import { KitLibrary } from '/src/assets.ts';
import { loadBodies } from '/src/creature-art.ts';
import { FIRST_PETS, babyOf, babyPet } from '/src/pet-body.ts';
import { petStyle } from '/src/pet-pen.ts';
import { applyLook, planetLook } from '/src/look.ts';
import { SUN_OFFSET } from '/src/toon.ts';

const SIZE = 160, SHARP = 4;
window.pictures = async cells => {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(SIZE * SHARP, SIZE * SHARP, false); r.setClearColor(0, 0);
  const scene = new T.Scene(), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), camera = new T.PerspectiveCamera(24, 1, .05, 60), kits = new Map(), made = {}, at = { x: 0, z: 6 };
  applyLook(planetLook('home'), hemi, sun); sun.position.set(...SUN_OFFSET); scene.add(hemi, sun, sun.target); await loadBodies();
  const small = document.createElement('canvas'), g = small.getContext('2d'); small.width = small.height = SIZE; g.imageSmoothingQuality = 'high';
  for (const [file, name] of cells) {
    if (!kits.has(file)) { const kit = new KitLibrary(['/assets/models/' + file]); await kit.load(); kits.set(file, kit); }
    const pet = babyPet(name, kits.get(file)); const winged = babyOf(pet).mover.rig.bone('wing_l') >= 0, tilt = winged && !FIRST_PETS.includes(name) ? .75 : .3; babyOf(pet).perched = petStyle(name) === 'perch'; pet.rotation.y = winged ? -.3 : -.42; for (let i = 0; i < 30; i++) babyOf(pet).step(1 / 60, 1 + i / 60, 1, at); scene.add(pet); pet.updateMatrixWorld(true);
    // Framed by what is drawn: a first, wide look finds its edges, the second fills the picture.
    const mesh = pet.getObjectByName('creature-body'), box = new T.Box3(), v = new T.Vector3(), p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
    const c = box.getCenter(new T.Vector3()); let d = 6; const look = () => { camera.position.set(c.x, c.y + Math.sin(tilt) * d, c.z + Math.cos(tilt) * d); camera.lookAt(c); camera.updateMatrixWorld(); r.render(scene, camera); };
    camera.clearViewOffset(); camera.zoom = 1; camera.updateProjectionMatrix(); look();
    const full = SIZE * SHARP, probe = document.createElement('canvas'); probe.width = probe.height = full; const q = probe.getContext('2d', { willReadFrequently: true }); q.drawImage(r.domElement, 0, 0); const px = q.getImageData(0, 0, full, full).data; let x0 = full, x1 = 0, y0 = full, y1 = 0;
    for (let y = 0; y < full; y++) for (let x = 0; x < full; x++) if (px[(y * full + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const wide = Math.max(x1 - x0, y1 - y0) * 1.07; camera.setViewOffset(full, full, (x0 + x1) / 2 - wide / 2, (y0 + y1) / 2 - wide / 2, wide, wide); look();
    g.clearRect(0, 0, SIZE, SIZE); g.drawImage(r.domElement, 0, 0, SIZE, SIZE); made[name] = small.toDataURL('image/webp', .84).split(',')[1]; pet.removeFromParent();
  }
  return made;
};
