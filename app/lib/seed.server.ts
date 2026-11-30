import { count } from 'drizzle-orm';
import type { Database } from './db-types';
import { matchups, techs } from './schema';
import { seedMatchups, seedTechs } from './seed-data';
import { pairKey } from './tally';
import { slugify } from './text';

/** Seeds the tech catalogue and starter matchups. No-op once techs exist. */
export async function seedDatabase(db: Database): Promise<boolean> {
  const [existing] = await db.select({ value: count() }).from(techs);
  if ((existing?.value ?? 0) > 0) return false;

  const rows = await db
    .insert(techs)
    .values(seedTechs.map((t) => ({ ...t, slug: slugify(t.name) })))
    .returning({ id: techs.id, name: techs.name });
  const idOf = new Map(rows.map((row) => [row.name, row.id]));
  const id = (name: string) => {
    const value = idOf.get(name);
    if (value === undefined) throw new Error(`Seed matchup references unknown tech "${name}"`);
    return value;
  };

  const start = Date.UTC(2023, 3, 1);
  await db.insert(matchups).values(
    seedMatchups.map(([a, b, v1, v2], i) => ({
      tech1Id: id(a),
      tech2Id: id(b),
      pairKey: pairKey(id(a), id(b)),
      tech1Votes: v1,
      tech2Votes: v2,
      createdAt: new Date(start + i * 86_400_000),
      lastVoteAt: new Date(start + i * 86_400_000),
    })),
  );
  return true;
}
