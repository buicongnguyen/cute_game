/** Who hit which beat: one round's judging, apart from everything that is seen or heard. Times are seconds from its start. */
export type Grade = 'perfect' | 'good' | 'miss';
/** How near a press must be (s), and how near to be perfect. Generous: a phone answers a touch some hundredths late. */
export const WINDOW = { button: { perfect: .11, good: .24 }, camera: { perfect: .28, good: .5 } } as const;
const WORTH: Record<Grade, number> = { perfect: 1, good: .7, miss: 0 };

export class Round {
  readonly beats: readonly number[]; readonly grades: (Grade | undefined)[]; private readonly near: { perfect: number; good: number };
  streak = 0; best = 0; private sum = 0;
  constructor(beats: readonly number[], mode: keyof typeof WINDOW = 'button') { this.beats = beats; this.grades = beats.map(() => undefined); this.near = WINDOW[mode]; }
  /** The beat a press at `t` means: the nearest one within reach that is still open; -1 when there is none (a press too much costs nothing). */
  at(t: number) { let found = -1, gap = this.near.good; this.beats.forEach((b, i) => { const d = Math.abs(b - t); if (!this.grades[i] && d <= gap) { gap = d; found = i; } }); return found; }
  hit(t: number): { beat: number; grade: Grade } | null { const beat = this.at(t); if (beat < 0) return null; const grade = Math.abs(this.beats[beat] - t) <= this.near.perfect ? 'perfect' : 'good'; this.mark(beat, grade); return { beat, grade }; }
  /** The beats that have gone by unanswered since the last call. */
  pass(t: number): number[] { const gone: number[] = []; this.beats.forEach((b, i) => { if (!this.grades[i] && t > b + this.near.good) { this.mark(i, 'miss'); gone.push(i); } }); return gone; }
  private mark(i: number, grade: Grade) { this.grades[i] = grade; this.sum += WORTH[grade]; this.streak = grade === 'miss' ? 0 : this.streak + 1; this.best = Math.max(this.best, this.streak); }
  get done() { return this.grades.every(Boolean); }
  get score() { return Math.round(this.sum); }
  /** The next beat to come. */
  get next() { return this.grades.findIndex(g => !g); }
}
