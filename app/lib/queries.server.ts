import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from './db-types';
import { matchups, techs, votes } from './schema';
import { pairKey } from './tally';
import type { SortKey } from './validation';

export interface MatchupView {
  id: number;
  tech1: { id: number; name: string };
  tech2: { id: number; name: string };
  tech1Votes: number;
  tech2Votes: number;
  createdAt: string;
  lastVoteAt: string | null;
}

const t1 = alias(techs, 't1');
const t2 = alias(techs, 't2');

function baseSelect(db: Database) {
  return db
    .select({
      id: matchups.id,
      tech1Id: t1.id,
      tech1Name: t1.name,
      tech2Id: t2.id,
      tech2Name: t2.name,
      tech1Votes: matchups.tech1Votes,
      tech2Votes: matchups.tech2Votes,
      createdAt: matchups.createdAt,
      lastVoteAt: matchups.lastVoteAt,
    })
    .from(matchups)
    .innerJoin(t1, eq(matchups.tech1Id, t1.id))
    .innerJoin(t2, eq(matchups.tech2Id, t2.id));
}

type Row = Awaited<ReturnType<ReturnType<typeof baseSelect>['execute']>>[number];

function toView(row: Row): MatchupView {
  return {
    id: row.id,
    tech1: { id: row.tech1Id, name: row.tech1Name },
    tech2: { id: row.tech2Id, name: row.tech2Name },
    tech1Votes: row.tech1Votes,
    tech2Votes: row.tech2Votes,
    createdAt: new Date(row.createdAt).toISOString(),
    lastVoteAt: row.lastVoteAt ? new Date(row.lastVoteAt).toISOString() : null,
  };
}

export async function listTechs(db: Database) {
  return db
    .select({ id: techs.id, name: techs.name, category: techs.category })
    .from(techs)
    .orderBy(asc(techs.category), asc(techs.name));
}

export async function listMatchups(
  db: Database,
  { q = '', sort = 'hot', limit = 60 }: { q?: string; sort?: SortKey; limit?: number } = {},
): Promise<MatchupView[]> {
  const term = q.trim().slice(0, 60);
  const total = sql`${matchups.tech1Votes} + ${matchups.tech2Votes}`;
  const order =
    sort === 'new'
      ? [desc(matchups.createdAt), desc(matchups.id)]
      : sort === 'close'
        ? [
            asc(
              sql`abs(${matchups.tech1Votes} - ${matchups.tech2Votes})::float / greatest(${total}, 1)`,
            ),
            desc(total),
          ]
        : [desc(total), desc(matchups.id)];
  const pattern = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await baseSelect(db)
    .where(term ? or(ilike(t1.name, pattern), ilike(t2.name, pattern)) : undefined)
    .orderBy(...order)
    .limit(limit);
  return rows.map(toView);
}

export async function getMatchup(db: Database, id: number): Promise<MatchupView | null> {
  const [row] = await baseSelect(db).where(eq(matchups.id, id)).limit(1);
  return row ? toView(row) : null;
}

export async function getStats(db: Database) {
  const [row] = await db
    .select({
      matchups: sql<number>`count(*)::int`,
      votes: sql<number>`coalesce(sum(${matchups.tech1Votes} + ${matchups.tech2Votes}), 0)::int`,
    })
    .from(matchups);
  return { matchups: row?.matchups ?? 0, votes: row?.votes ?? 0 };
}

/** Returns the voter's earlier choice for this matchup, if any. */
export async function findVote(db: Database, matchupId: number, voterId: string) {
  const [row] = await db
    .select({ choice: votes.choice })
    .from(votes)
    .where(and(eq(votes.matchupId, matchupId), eq(votes.voterId, voterId)))
    .limit(1);
  return row ? (row.choice as 1 | 2) : null;
}

/** Creates the matchup, or returns the existing one for the same pair (either order). */
export async function createMatchup(
  db: Database,
  tech1: number,
  tech2: number,
): Promise<{ id: number; created: boolean } | { error: 'unknown-tech' }> {
  const known = await db
    .select({ id: techs.id })
    .from(techs)
    .where(or(eq(techs.id, tech1), eq(techs.id, tech2)));
  if (known.length !== 2) return { error: 'unknown-tech' };
  const key = pairKey(tech1, tech2);
  const [inserted] = await db
    .insert(matchups)
    .values({ tech1Id: tech1, tech2Id: tech2, pairKey: key })
    .onConflictDoNothing({ target: matchups.pairKey })
    .returning({ id: matchups.id });
  if (inserted) return { id: inserted.id, created: true };
  const [existing] = await db
    .select({ id: matchups.id })
    .from(matchups)
    .where(eq(matchups.pairKey, key))
    .limit(1);
  if (!existing) throw new Error('Matchup vanished after a pair-key conflict');
  return { id: existing.id, created: false };
}

export type VoteResult = 'counted' | 'duplicate' | 'not-found';

/**
 * Records one vote per voter per matchup. The unique (matchup, voter) index makes
 * this safe under concurrent double-clicks: only the insert that wins bumps the counter.
 */
export async function castVote(
  db: Database,
  matchupId: number,
  voterId: string,
  choice: 1 | 2,
): Promise<VoteResult> {
  return db.transaction(async (tx) => {
    const [exists] = await tx
      .select({ id: matchups.id })
      .from(matchups)
      .where(eq(matchups.id, matchupId))
      .limit(1);
    if (!exists) return 'not-found';
    const [inserted] = await tx
      .insert(votes)
      .values({ matchupId, voterId, choice })
      .onConflictDoNothing()
      .returning({ id: votes.id });
    if (!inserted) return 'duplicate';
    const column = choice === 1 ? matchups.tech1Votes : matchups.tech2Votes;
    await tx
      .update(matchups)
      .set(
        choice === 1
          ? { tech1Votes: sql`${column} + 1`, lastVoteAt: sql`now()` }
          : { tech2Votes: sql`${column} + 1`, lastVoteAt: sql`now()` },
      )
      .where(eq(matchups.id, matchupId));
    return 'counted';
  });
}
