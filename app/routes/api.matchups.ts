import type { Route } from './+types/api.matchups';
import { getDb } from '~/lib/db.server';
import { createMatchup, listMatchups } from '~/lib/queries.server';
import { tally } from '~/lib/tally';
import { parseCreateMatchup, parseSort } from '~/lib/validation';

/** GET /api/matchups?q=&sort=hot|new|close */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const list = await listMatchups(await getDb(), {
    q: url.searchParams.get('q') ?? '',
    sort: parseSort(url.searchParams.get('sort')),
  });
  return Response.json(
    { matchups: list.map((m) => ({ ...m, ...tally(m.tech1Votes, m.tech2Votes) })) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

/** POST /api/matchups {"tech1": id, "tech2": id} -> 201 new, 200 existing pair. */
export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST')
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Send JSON: {"tech1": 1, "tech2": 2}' }, { status: 400 });
  }
  const parsed = parseCreateMatchup((body ?? {}) as Record<string, unknown>);
  if (!parsed.ok) return Response.json({ errors: parsed.errors }, { status: 422 });
  const result = await createMatchup(await getDb(), parsed.tech1, parsed.tech2);
  if ('error' in result) return Response.json({ error: 'Unknown tech id' }, { status: 422 });
  return Response.json(
    { id: result.id, created: result.created, url: `/m/${result.id}` },
    { status: result.created ? 201 : 200 },
  );
}
