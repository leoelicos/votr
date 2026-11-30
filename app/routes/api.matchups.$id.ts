import type { Route } from './+types/api.matchups.$id';
import { getDb } from '~/lib/db.server';
import { getMatchup } from '~/lib/queries.server';
import { tally } from '~/lib/tally';
import { parseId } from '~/lib/validation';

export async function loader({ params }: Route.LoaderArgs) {
  const id = parseId(params.id);
  const matchup = id ? await getMatchup(await getDb(), id) : null;
  if (!matchup) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json(
    { ...matchup, ...tally(matchup.tech1Votes, matchup.tech2Votes) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
