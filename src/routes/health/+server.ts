import { sql } from 'drizzle-orm';
import { getDb } from '../../lib/server/db/client';

/** Sonde Railway : 200 si la base répond, 503 sinon. */
export async function GET() {
	try {
		const db = await getDb();
		await db.execute(sql`select 1`);
		return Response.json({ ok: true, db: true });
	} catch (e) {
		console.error('/health : base injoignable', e);
		return Response.json({ ok: false, db: false }, { status: 503 });
	}
}
