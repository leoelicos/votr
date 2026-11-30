import { sql } from 'drizzle-orm';
import { getDb, isDemoDatabase } from '~/lib/db.server';

export async function loader() {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json(
      { ok: true, database: isDemoDatabase() ? 'demo' : 'postgres' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
