import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { bootstrapDatabase, createPgliteDatabase, type Database } from '~/lib/db.server';
import {
  castVote,
  createMatchup,
  findVote,
  getMatchup,
  getStats,
  listMatchups,
  listTechs,
} from '~/lib/queries.server';
import { seedMatchups, seedTechs } from '~/lib/seed-data';

let db: Database;
const techId = async (name: string) => {
  const t = (await listTechs(db)).find((x) => x.name === name);
  if (!t) throw new Error(name);
  return t.id;
};

beforeAll(async () => {
  db = await createPgliteDatabase();
});

describe('bootstrap', () => {
  it('seeds the catalogue and starter matchups once', async () => {
    expect(await listTechs(db)).toHaveLength(seedTechs.length);
    expect(await listMatchups(db)).toHaveLength(seedMatchups.length);
    // A second cold start finds nothing to do.
    expect(await bootstrapDatabase(db)).toEqual({ migrated: [], seeded: false });
  });
  it('keeps the original 2022 techs', async () => {
    const names = (await listTechs(db)).map((t) => t.name);
    for (const n of ['JavaScript', 'MongoDB', 'GraphQL', 'Handlebars.js'])
      expect(names).toContain(n);
  });
});

describe('createMatchup', () => {
  it('creates a new pair, and returns the same matchup for the reversed pair', async () => {
    const go = await techId('Go');
    const rust = await techId('Rust');
    const first = await createMatchup(db, go, rust);
    expect(first).toMatchObject({ created: true });
    const again = await createMatchup(db, rust, go);
    expect(again).toEqual({ id: 'id' in first ? first.id : -1, created: false });
  });
  it('rejects unknown techs', async () => {
    expect(await createMatchup(db, 1, 99_999)).toEqual({ error: 'unknown-tech' });
  });
});

describe('castVote', () => {
  it('counts one vote per voter and remembers the choice', async () => {
    const created = await createMatchup(db, await techId('Svelte'), await techId('SolidJS'));
    if (!('id' in created)) throw new Error('create failed');
    const voter = randomUUID();
    expect(await castVote(db, created.id, voter, 2)).toBe('counted');
    expect(await castVote(db, created.id, voter, 1)).toBe('duplicate');
    expect(await findVote(db, created.id, voter)).toBe(2);
    expect(await getMatchup(db, created.id)).toMatchObject({ tech1Votes: 0, tech2Votes: 1 });
  });
  it('survives a burst of concurrent double-clicks', async () => {
    const created = await createMatchup(db, await techId('Angular'), await techId('Vue'));
    if (!('id' in created)) throw new Error('create failed');
    const voter = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => castVote(db, created.id, voter, 1)),
    );
    expect(results.filter((r) => r === 'counted')).toHaveLength(1);
    expect(await getMatchup(db, created.id)).toMatchObject({ tech1Votes: 1, tech2Votes: 0 });
  });
  it('reports missing matchups', async () => {
    expect(await castVote(db, 99_999, randomUUID(), 1)).toBe('not-found');
  });
});

describe('listMatchups', () => {
  it('searches either side, case-insensitively', async () => {
    const hits = await listMatchups(db, { q: 'mongo' });
    expect(hits.map((m) => `${m.tech1.name}/${m.tech2.name}`)).toEqual(['MySQL/MongoDB']);
    expect(await listMatchups(db, { q: '%' })).toHaveLength(0);
  });
  it('sorts by most votes, newest, and closest race', async () => {
    const hot = await listMatchups(db, { sort: 'hot' });
    const totals = hot.map((m) => m.tech1Votes + m.tech2Votes);
    expect(totals).toEqual(totals.toSorted((a, b) => b - a));
    const newest = await listMatchups(db, { sort: 'new' });
    expect(newest[0]?.tech1.name).toBe('Angular');
    const close = await listMatchups(db, { sort: 'close' });
    expect(close[0] && Math.abs(close[0].tech1Votes - close[0].tech2Votes)).toBe(0);
  });
  it('totals the stats', async () => {
    const stats = await getStats(db);
    const seeded = seedMatchups.reduce((n, [, , a, b]) => n + a + b, 0);
    expect(stats.votes).toBe(seeded + 2);
    expect(stats.matchups).toBe(seedMatchups.length + 3);
  });
});
