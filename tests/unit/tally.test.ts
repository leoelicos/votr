import { describe, expect, it } from 'vitest';
import { formatVotes, pairKey, tally, verdict } from '~/lib/tally';

describe('tally', () => {
  it('handles zero votes without dividing by zero', () => {
    expect(tally(0, 0)).toEqual({ total: 0, pct1: 0, pct2: 0, leader: 0, margin: 0 });
  });
  it('rounds to whole percentages that always sum to 100', () => {
    for (const [a, b] of [
      [1, 2],
      [1, 1],
      [2, 1],
      [33, 67],
      [1, 6],
      [7, 3],
      [999, 1],
    ] as const) {
      const t = tally(a, b);
      expect(t.pct1 + t.pct2).toBe(100);
      expect(t.total).toBe(a + b);
    }
  });
  it('finds the leader and margin', () => {
    expect(tally(3, 1)).toMatchObject({ leader: 1, pct1: 75, pct2: 25, margin: 50 });
    expect(tally(1, 3)).toMatchObject({ leader: 2, margin: 50 });
    expect(tally(5, 5)).toMatchObject({ leader: 0, margin: 0 });
  });
  it('clamps junk input', () => {
    expect(tally(-4, 2.9)).toMatchObject({ total: 2, pct1: 0, pct2: 100 });
  });
});

describe('verdict', () => {
  it('describes the state of the race', () => {
    expect(verdict('A', 'B', tally(0, 0))).toMatch(/first/);
    expect(verdict('A', 'B', tally(4, 4))).toMatch(/Dead heat/);
    expect(verdict('A', 'B', tally(90, 10))).toBe('A is running away with it.');
    expect(verdict('A', 'B', tally(35, 65))).toBe('B has a clear lead.');
    expect(verdict('A', 'B', tally(52, 48))).toMatch(/A is just ahead/);
  });
});

describe('formatVotes', () => {
  it('pluralises and groups thousands', () => {
    expect(formatVotes(1)).toBe('1 vote');
    expect(formatVotes(0)).toBe('0 votes');
    expect(formatVotes(12345)).toBe('12,345 votes');
  });
});

describe('pairKey', () => {
  it('is order independent', () => {
    expect(pairKey(3, 9)).toBe('3-9');
    expect(pairKey(9, 3)).toBe('3-9');
  });
});
