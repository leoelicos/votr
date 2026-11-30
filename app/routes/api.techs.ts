import { getDb } from '~/lib/db.server';
import { listTechs } from '~/lib/queries.server';

export async function loader() {
  return Response.json({ techs: await listTechs(await getDb()) });
}
