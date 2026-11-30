import { describe, expect, it } from 'vitest';
import { hue, monogram, safeRedirect, slugify, timeAgo } from '~/lib/text';

describe('text helpers', () => {
  it('slugify', () => {
    expect(slugify('Node.js')).toBe('node-js');
    expect(slugify('C++')).toBe('cplusplus');
    expect(slugify('  Tailwind CSS ')).toBe('tailwind-css');
  });
  it('monogram', () => {
    expect(monogram('TypeScript')).toBe('TS');
    expect(monogram('Node.js')).toBe('No');
    expect(monogram('webpack')).toBe('We');
    expect(monogram('REST')).toBe('RE');
    expect(monogram('!!')).toBe('?');
  });
  it('hue is stable and in range', () => {
    expect(hue('React')).toBe(hue('React'));
    for (const n of ['React', 'Vue', 'Go', '']) {
      expect(hue(n)).toBeGreaterThanOrEqual(0);
      expect(hue(n)).toBeLessThan(360);
    }
  });
  it('safeRedirect blocks open redirects', () => {
    expect(safeRedirect('/m/1')).toBe('/m/1');
    expect(safeRedirect('//evil.com')).toBe('/');
    expect(safeRedirect('https://evil.com')).toBe('/');
    expect(safeRedirect('/\\evil.com')).toBe('/');
    expect(safeRedirect(null)).toBe('/');
  });
  it('timeAgo', () => {
    const now = Date.UTC(2026, 0, 10);
    expect(timeAgo(new Date(now - 10_000), now)).toBe('just now');
    expect(timeAgo(new Date(now - 3 * 3600_000), now)).toBe('3 hours ago');
    expect(timeAgo(new Date(now - 86_400_000), now)).toBe('yesterday');
  });
});
