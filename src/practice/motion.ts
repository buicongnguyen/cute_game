/**
 * Camera mode's eye. A picture from the front camera is shrunk to 48 x 36 points and compared with the one before it: where
 * the points changed, something moved. Nothing else is worked out, nothing is kept, and no picture leaves this file.
 */
import type { Zone } from './exercises.ts';

export const EYE_W = 48, EYE_H = 36;
/** A point has moved when its brightness changed by more than this (of 255) beyond what the whole picture did. */
const STEP = 20;
/** This share of a zone must move to count; more than this of the whole picture is a shaken camera, not a player. */
export const ZONE_SHARE = .16, SHAKEN = .7;

export class MotionEye {
  private before: Float32Array | null = null; private now: Float32Array = new Float32Array(EYE_W * EYE_H); readonly moved = new Uint8Array(EYE_W * EYE_H);
  /** The share of the whole picture that moved. */
  share = 0;
  /** One picture: 48 x 36 points of red, green, blue and opacity, as a canvas gives them. */
  feed(rgba: ArrayLike<number>) {
    const now = this.now, before = this.before, n = now.length; let shift = 0;
    for (let i = 0; i < n; i++) { now[i] = rgba[i * 4] * .3 + rgba[i * 4 + 1] * .59 + rgba[i * 4 + 2] * .11; if (before) shift += now[i] - before[i]; }
    // A cloud, a lamp or the camera's own exposure changes every point alike: that is taken off.
    shift /= n; let count = 0; for (let i = 0; i < n; i++) count += this.moved[i] = before && Math.abs(now[i] - before[i] - shift) > STEP ? 1 : 0;
    this.share = count / n; this.now = before ?? new Float32Array(n); this.before = now;
  }
  /** The share of a zone that moved in the last picture; none while the camera itself is shaken. */
  in(zone: Zone) {
    if (this.share > SHAKEN) return 0;
    const x0 = Math.round(zone[0] * EYE_W), x1 = Math.round(zone[2] * EYE_W), y0 = Math.round(zone[1] * EYE_H), y1 = Math.round(zone[3] * EYE_H); let count = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) count += this.moved[y * EYE_W + x];
    return count / Math.max(1, (x1 - x0) * (y1 - y0));
  }
}

export interface Webcam { video: HTMLVideoElement; eye: MotionEye; /** Looks once more (at most 20 times a second); true when there was a new picture. */ look(now: number): boolean; stop(): void }
/** Asks for the front camera. Null when there is none or the player says no. */
export async function openCamera(): Promise<Webcam | null> {
  let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30, max: 30 } } }); } catch { return null; }
  const video = document.createElement('video'), canvas = Object.assign(document.createElement('canvas'), { width: EYE_W, height: EYE_H }), ctx = canvas.getContext('2d', { willReadFrequently: true }), eye = new MotionEye(); video.muted = video.playsInline = true; video.srcObject = stream;
  const stop = () => { for (const track of stream.getTracks()) track.stop(); video.srcObject = null; };
  try { await video.play(); } catch { stop(); return null; } if (!ctx) { stop(); return null; }
  ctx.setTransform(-1, 0, 0, 1, EYE_W, 0); // a mirror, like the picture the player sees
  let last = -1; return { video, eye, stop, look(now) {
    if (now - last < 50 || video.readyState < 2 || !video.videoWidth) return false; last = now;
    // The middle of the picture at 4:3, as the preview shows it (object-fit: cover).
    const w = Math.min(video.videoWidth, video.videoHeight * 4 / 3), h = w * 3 / 4; ctx.drawImage(video, (video.videoWidth - w) / 2, (video.videoHeight - h) / 2, w, h, 0, 0, EYE_W, EYE_H); eye.feed(ctx.getImageData(0, 0, EYE_W, EYE_H).data); return true;
  } };
}
