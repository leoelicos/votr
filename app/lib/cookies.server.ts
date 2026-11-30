import { randomUUID } from 'node:crypto';
import { createCookie } from 'react-router';
import { isVoterId } from './validation';

export type Theme = 'light' | 'dark' | 'system';

const secure = process.env.NODE_ENV === 'production' && process.env.VERCEL === '1';

export const themeCookie = createCookie('votr_theme', {
  path: '/',
  sameSite: 'lax',
  httpOnly: true,
  secure,
  maxAge: 60 * 60 * 24 * 365,
});

/**
 * An anonymous, random voter id. Not a login: it only lets the server remember
 * which matchups this browser already voted on (backed by a unique index).
 */
export const voterCookie = createCookie('votr_voter', {
  path: '/',
  sameSite: 'lax',
  httpOnly: true,
  secure,
  maxAge: 60 * 60 * 24 * 400,
});

export async function getTheme(request: Request): Promise<Theme> {
  const value: unknown = await themeCookie.parse(request.headers.get('Cookie'));
  return value === 'light' || value === 'dark' ? value : 'system';
}

/** Existing voter id, if the browser has one. */
export async function readVoter(request: Request): Promise<string | null> {
  const value: unknown = await voterCookie.parse(request.headers.get('Cookie'));
  return isVoterId(value) ? value : null;
}

/** Voter id plus the Set-Cookie header to send when it is new. */
export async function ensureVoter(
  request: Request,
): Promise<{ voterId: string; setCookie: string | null }> {
  const existing = await readVoter(request);
  if (existing) return { voterId: existing, setCookie: null };
  const voterId = randomUUID();
  return { voterId, setCookie: await voterCookie.serialize(voterId) };
}
