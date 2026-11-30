import { z } from 'zod';

const techId = z.coerce
  .number({ error: 'Pick a technology.' })
  .int('Pick a technology.')
  .positive('Pick a technology.');

export const createMatchupSchema = z
  .object({ tech1: techId, tech2: techId })
  .refine((v) => v.tech1 !== v.tech2, {
    path: ['tech2'],
    message: 'Pick two different technologies. A tech cannot battle itself.',
  });

export type MatchupFieldErrors = Partial<Record<'tech1' | 'tech2', string>>;

export function parseCreateMatchup(
  input: Record<string, unknown>,
): { ok: true; tech1: number; tech2: number } | { ok: false; errors: MatchupFieldErrors } {
  const result = createMatchupSchema.safeParse({
    tech1: input.tech1 === '' ? undefined : input.tech1,
    tech2: input.tech2 === '' ? undefined : input.tech2,
  });
  if (result.success) return { ok: true, ...result.data };
  const errors: MatchupFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if ((key === 'tech1' || key === 'tech2') && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

/** Accepts only 1 or 2 (from a form field or JSON). */
export function parseChoice(value: unknown): 1 | 2 | null {
  const n = Number(value);
  return n === 1 || n === 2 ? n : null;
}

/** Route params arrive as strings; only positive integers are matchup ids. */
export function parseId(value: string | undefined): number | null {
  if (!value || !/^\d{1,9}$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isVoterId(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

export type SortKey = 'hot' | 'new' | 'close';
export function parseSort(value: string | null): SortKey {
  return value === 'new' || value === 'close' ? value : 'hot';
}
