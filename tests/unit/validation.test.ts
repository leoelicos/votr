import { describe, expect, it } from 'vitest';
import { isVoterId, parseChoice, parseCreateMatchup, parseId, parseSort } from '~/lib/validation';

describe('parseCreateMatchup', () => {
  it('accepts two different tech ids from a form', () => {
    expect(parseCreateMatchup({ tech1: '3', tech2: '7' })).toEqual({
      ok: true,
      tech1: 3,
      tech2: 7,
    });
  });
  it('requires both picks', () => {
    expect(parseCreateMatchup({ tech1: '', tech2: '' })).toEqual({
      ok: false,
      errors: { tech1: 'Pick a technology.', tech2: 'Pick a technology.' },
    });
  });
  it('rejects a tech battling itself', () => {
    expect(parseCreateMatchup({ tech1: 4, tech2: 4 })).toEqual({
      ok: false,
      errors: { tech2: 'Pick two different technologies. A tech cannot battle itself.' },
    });
  });
  it('rejects non-numeric and negative ids', () => {
    expect(parseCreateMatchup({ tech1: 'react', tech2: '-2' }).ok).toBe(false);
    expect(parseCreateMatchup({ tech1: '1.5', tech2: '2' }).ok).toBe(false);
  });
});

describe('small parsers', () => {
  it('parseChoice only allows 1 or 2', () => {
    expect(parseChoice('1')).toBe(1);
    expect(parseChoice(2)).toBe(2);
    expect(parseChoice('3')).toBeNull();
    expect(parseChoice(null)).toBeNull();
  });
  it('parseId only allows positive integers', () => {
    expect(parseId('12')).toBe(12);
    expect(parseId('0')).toBeNull();
    expect(parseId('1e3')).toBeNull();
    expect(parseId('-1')).toBeNull();
    expect(parseId(undefined)).toBeNull();
    expect(parseId('9999999999')).toBeNull();
  });
  it('isVoterId accepts UUIDs only', () => {
    expect(isVoterId('6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b')).toBe(true);
    expect(isVoterId('not-a-uuid')).toBe(false);
    expect(isVoterId(42)).toBe(false);
  });
  it('parseSort defaults to hot', () => {
    expect(parseSort('new')).toBe('new');
    expect(parseSort('close')).toBe('close');
    expect(parseSort('drop table')).toBe('hot');
    expect(parseSort(null)).toBe('hot');
  });
});
