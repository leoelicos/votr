import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { Database } from './db-types';
import './env.server';
import { applyMigrations } from './migrate';
import { migrations } from './migrations.server';
import * as schema from './schema';
import { seedDatabase } from './seed.server';

export type { Database };

/**
 * DATABASE_URL set   -> real Postgres (Neon, Vercel Postgres, Supabase, local).
 * DATABASE_URL unset -> PGlite: Postgres compiled to WASM, in-process. Stored in
 *                       PGLITE_DIR if set, otherwise in memory. Migrated and seeded
 *                       with the original content on first use, so `npm run dev`
 *                       (and preview deploys) work with zero setup.
 */
export function isDemoDatabase() {
  return !process.env.DATABASE_URL;
}

/** Arbitrary, app-specific key for the bootstrap advisory lock. */
const BOOTSTRAP_LOCK = 86_870_017;

/**
 * Applies pending migrations and seeds an empty database, inside one
 * transaction that holds a Postgres advisory lock. Every serverless instance
 * calls this on cold start: the first one does the work, the others wait for
 * the lock and then find nothing to do. That way a fresh database (or a deploy
 * with a new migration) needs no manual step.
 */
export async function bootstrapDatabase(
  db: Database,
): Promise<{ migrated: string[]; seeded: boolean }> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${BOOTSTRAP_LOCK})`);
    const scoped = tx as unknown as Database;
    const migrated = await applyMigrations(scoped, migrations);
    const seeded = await seedDatabase(scoped);
    return { migrated, seeded };
  });
}

export async function createPgliteDatabase(dataDir?: string): Promise<Database> {
  const client = dataDir ? new PGlite(dataDir) : new PGlite();
  await client.waitReady;
  const db = drizzlePglite({ client, schema, casing: 'snake_case' }) as unknown as Database;
  await bootstrapDatabase(db);
  return db;
}

async function createPostgresDatabase(url: string): Promise<Database> {
  // pg is CommonJS; the default import is the supported ESM interop path.
  // oxlint-disable-next-line import/no-named-as-default-member
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  const db = drizzlePg({ client: pool, schema, casing: 'snake_case' }) as unknown as Database;
  await bootstrapDatabase(db);
  return db;
}

declare global {
  // Survives Vite HMR in dev so we don't open a new pool on every edit.
  var __votrDb: Promise<Database> | undefined;
}

export function getDb(): Promise<Database> {
  globalThis.__votrDb ??= (
    process.env.DATABASE_URL
      ? createPostgresDatabase(process.env.DATABASE_URL)
      : createPgliteDatabase(process.env.PGLITE_DIR || undefined)
  ).catch((error: unknown) => {
    // Don't cache a failed connection: let the next request retry.
    globalThis.__votrDb = undefined;
    throw error;
  });
  return globalThis.__votrDb;
}
