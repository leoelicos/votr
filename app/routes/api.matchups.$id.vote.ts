import type { Route } from './+types/api.matchups.$id.vote';
import { ensureVoter } from '~/lib/cookies.server';
import { getDb } from '~/lib/db.server';
import { castVote, getMatchup } from '~/lib/queries.server';
import { tally } from '~/lib/tally';
import { parseChoice, parseId } from '~/lib/validation';

/** POST /api/matchups/:id/vote {"choice": 1|2}. One vote per browser (voter cookie). */
export async function action({ request, params }: Route.ActionArgs) {
  if (request.method !== 'POST')
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const id = parseId(params.id);
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    // handled below
  }
  const choice = parseChoice((body as { choice?: unknown } | null)?.choice);
  if (!id) return Response.json({ error: 'Not found' }, { status: 404 });
  if (!choice) return Response.json({ error: 'choice must be 1 or 2' }, { status: 422 });
  const { voterId, setCookie } = await ensureVoter(request);
  const db = await getDb();
  const result = await castVote(db, id, voterId, choice);
  if (result === 'not-found') return Response.json({ error: 'Not found' }, { status: 404 });
  const matchup = await getMatchup(db, id);
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (setCookie) headers.append('Set-Cookie', setCookie);
  return Response.json(
    {
      result,
      matchup: matchup ? { ...matchup, ...tally(matchup.tech1Votes, matchup.tech2Votes) } : null,
    },
    { status: result === 'duplicate' ? 409 : 200, headers },
  );
}
