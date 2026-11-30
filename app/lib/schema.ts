import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/** The catalogue of technologies people can pit against each other. */
export const techs = pgTable('techs', {
  id: serial().primaryKey(),
  name: text().notNull().unique(),
  slug: text().notNull().unique(),
  category: text().notNull(),
});

/**
 * A head-to-head between two techs. Vote counters live on the row so the list
 * page is one cheap query; `votes` is the ledger that stops double voting.
 * `pair_key` is the two tech ids sorted, so "React vs Vue" and "Vue vs React"
 * are the same matchup.
 */
export const matchups = pgTable(
  'matchups',
  {
    id: serial().primaryKey(),
    tech1Id: integer()
      .notNull()
      .references(() => techs.id),
    tech2Id: integer()
      .notNull()
      .references(() => techs.id),
    pairKey: text().notNull(),
    tech1Votes: integer().notNull().default(0),
    tech2Votes: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastVoteAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    uniqueIndex('matchups_pair_key_idx').on(table.pairKey),
    index('matchups_created_at_idx').on(table.createdAt),
    check('matchups_distinct_techs', sql`${table.tech1Id} <> ${table.tech2Id}`),
  ],
);

/** One row per voter per matchup. The unique index is the anti-double-vote guard. */
export const votes = pgTable(
  'votes',
  {
    id: serial().primaryKey(),
    matchupId: integer()
      .notNull()
      .references(() => matchups.id, { onDelete: 'cascade' }),
    voterId: uuid().notNull(),
    choice: smallint().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('votes_matchup_voter_idx').on(table.matchupId, table.voterId),
    check('votes_choice_valid', sql`${table.choice} in (1, 2)`),
  ],
);

export type Tech = typeof techs.$inferSelect;
