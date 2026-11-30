import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('app/styles/tokens.css', 'utf8');
const tokens = new Map<string, [string, string]>();
for (const m of css.matchAll(/--([\w-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi)) {
  tokens.set(m[1] ?? '', [m[2] ?? '', m[3] ?? '']);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]
const pairs: [string, string, number][] = [
  ['ink', 'paper', 7],
  ['ink', 'surface', 7],
  ['ink', 'surface-2', 7],
  ['muted', 'paper', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-2', 4.5],
  ['paper', 'ink', 7],
  ['on-side', 'side-a', 4.5],
  ['on-side', 'side-b', 4.5],
  ['side-a', 'paper', 4.5],
  ['side-b', 'paper', 4.5],
  ['ink', 'side-a-soft', 7],
  ['ink', 'side-b-soft', 7],
  ['muted', 'side-a-soft', 4.5],
  ['muted', 'side-b-soft', 4.5],
  ['brand', 'paper', 4.5],
  ['brand', 'surface', 4.5],
  ['brand', 'surface-2', 4.5],
  ['on-brand', 'brand', 4.5],
  ['danger', 'paper', 4.5],
  ['danger', 'surface', 4.5],
  ['live', 'surface', 4.5],
  ['focus', 'paper', 3],
  ['focus', 'surface', 3],
  ['line-strong', 'surface', 3],
  ['line-strong', 'paper', 3],
  ['side-a', 'surface', 3],
  ['side-b', 'surface', 3],
];

describe('design tokens meet WCAG 2.2 contrast', () => {
  it('parses every token used below', () => {
    for (const [fg, bg] of pairs) {
      expect(tokens.has(fg)).toBe(true);
      expect(tokens.has(bg)).toBe(true);
    }
  });
  for (const [mode, index] of [
    ['light', 0],
    ['dark', 1],
  ] as const) {
    it.each(pairs)(`${mode}: %s on %s >= %d:1`, (fg, bg, min) => {
      const ratio = contrast(
        tokens.get(fg)?.[index] ?? '#000000',
        tokens.get(bg)?.[index] ?? '#000000',
      );
      expect(ratio).toBeGreaterThanOrEqual(min);
    });
  }
});
