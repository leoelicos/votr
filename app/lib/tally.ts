/** Pure vote maths, shared by the server, the UI and the unit tests. */

export interface Tally {
  total: number;
  /** Whole-number percentages that always add up to 100 (or 0 and 0 with no votes). */
  pct1: number;
  pct2: number;
  leader: 0 | 1 | 2;
  /** Winning margin in percentage points. */
  margin: number;
}

export function tally(votes1: number, votes2: number): Tally {
  const a = Math.max(0, Math.trunc(votes1));
  const b = Math.max(0, Math.trunc(votes2));
  const total = a + b;
  if (total === 0) return { total: 0, pct1: 0, pct2: 0, leader: 0, margin: 0 };
  const pct1 = Math.round((a / total) * 100);
  const pct2 = 100 - pct1;
  const leader = a === b ? 0 : a > b ? 1 : 2;
  return { total, pct1, pct2, leader, margin: Math.abs(pct1 - pct2) };
}

/** A short, human verdict for the results panel. */
export function verdict(name1: string, name2: string, t: Tally): string {
  if (t.total === 0) return 'No votes yet. Be the first to pick a side.';
  if (t.leader === 0) return "Dead heat. It's anyone's game.";
  const winner = t.leader === 1 ? name1 : name2;
  if (t.margin >= 50) return `${winner} is running away with it.`;
  if (t.margin >= 20) return `${winner} has a clear lead.`;
  return `${winner} is just ahead. Too close to call.`;
}

export function formatVotes(n: number): string {
  return `${new Intl.NumberFormat('en-AU').format(n)} ${n === 1 ? 'vote' : 'votes'}`;
}

/** Order-independent key for a pair of tech ids. */
export function pairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}
