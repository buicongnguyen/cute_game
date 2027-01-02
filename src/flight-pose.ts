import type * as T from 'three';
import {part} from './part-cache.ts';

/** Lying on the paper plane (combat.ts 'paperplane'): both arms ahead, the legs trailing, the head up to see the way. */
export function planePose(model:T.Object3D){
  model.userData.onPlane=true;
  // Pitch about the avatar's local right axis, so a flight to the east or west leans forward too.
  model.rotation.order='YXZ';model.rotation.x=1.2;model.rotation.z=0;
  part(model,'arm-left')?.rotation.set(-2.95,0,-.12);part(model,'arm-right')?.rotation.set(-2.95,0,.12);
  part(model,'leg-left')?.rotation.set(.08,0,-.06);part(model,'leg-right')?.rotation.set(.08,0,.06);
  part(model,'head')?.rotation.set(-1.05,0,0);
}
export function clearPlanePose(model:T.Object3D){
  if(!model.userData.onPlane)return;
  model.userData.onPlane=false; // the order stays YXZ, as the explorer is made (world.ts refreshPlayer): every lean is along its own facing
  model.rotation.x=model.rotation.z=0;
  for(const name of ['arm-left','arm-right','leg-left','leg-right','head'])part(model,name)?.rotation.set(0,0,0);
}
