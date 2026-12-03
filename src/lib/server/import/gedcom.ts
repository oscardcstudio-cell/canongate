import { createHash } from 'node:crypto';
import { readGedcom } from 'read-gedcom';
import { eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { applyChange, type Change } from '../archive/changes';
import { persons, places, events, unions, filiations } from '../db/schema';
import { type FuzzyDate } from '../../domain/fuzzy-date';
import type { ImportReport } from './report';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Date GEDCOM seule (`1772`, `MAR 1772`, `12 MAR 1772`) → ISO partielle ; `null` si illisible. */
function isoOf(text: string): string | null {
	const m = /^(?:(?:(\d{1,2}) )?([A-Z]{3}) )?(\d{3,4})$/.exec(text.trim().toUpperCase());
	if (!m) return null;
	const [, day, mon, year] = m;
	const y = year.padStart(4, '0');
	if (!mon) return y;
	const mi = MONTHS.indexOf(mon);
	if (mi < 0) return null;
	const mm = String(mi + 1).padStart(2, '0');
	if (!day) return `${y}-${mm}`;
	const d = Number(day);
	if (d < 1 || d > new Date(Date.UTC(Number(y), mi + 1, 0)).getUTCDate()) return null;
	return `${y}-${mm}-${String(d).padStart(2, '0')}`;
}

/** Date GEDCOM (5.5.1 ou 7) → date floue de l'archive ; `null` si illisible. */
export function gedcomDateToFuzzy(input: string): FuzzyDate | null {
	const t = input.trim().toUpperCase().replace(/\s+/g, ' ');
	let m = /^(?:BET|FROM) (.+?) (?:AND|TO) (.+)$/.exec(t);
	if (m) {
		const [from, to] = [isoOf(m[1]), isoOf(m[2])];
		return from && to && from <= to ? { kind: 'between', from, to } : null;
	}
	m = /^(ABT|CAL|EST|BEF|AFT) (.+)$/.exec(t);
	if (m) {
		const from = isoOf(m[2]);
		if (!from) return null;
		const kind = m[1] === 'BEF' ? 'before' : m[1] === 'AFT' ? 'after' : 'about';
		return { kind, from };
	}
	const from = isoOf(t);
	return from ? { kind: 'exact', from } : null;
}

const slug = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

function parseName(raw: string): { given: string; surname: string } {
	const m = /^(.*?)\s*\/(.*?)\/\s*(.*)$/.exec(raw);
	if (!m) return { given: raw.trim(), surname: '' };
	return { given: `${m[1]} ${m[3]}`.trim(), surname: m[2].trim() };
}

/** Empreinte du fichier : 8 hex de sha256 sur le bloc HEAD et le premier INDI (une réexportation compte comme une nouvelle source). */
function fingerprint(text: string): string {
	const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
	const head: string[] = [];
	let seenIndi = false;
	for (const line of lines) {
		const isRecord = line.startsWith('0 ');
		if (seenIndi && isRecord) break;
		if (isRecord && /^0 @[^@]+@ INDI\b/.test(line)) seenIndi = true;
		head.push(line.trimEnd());
	}
	return createHash('sha256').update(head.join('\n')).digest('hex').slice(0, 8);
}

const first = (a: (string | null | undefined)[]) => a.find((x): x is string => !!x) ?? null;

type Ev = { tag: 'BIRT' | 'DEAT' | 'MARR'; date: string | null; place: string | null } | null;

/** Importe un fichier GEDCOM (5.5.1 ou 7) : individus, naissance, décès, familles, mariages. */
export async function importGedcom(db: Db, text: string, author: string): Promise<ImportReport> {
	// Une seule transaction : un fichier à moitié importé n'existe pas (les applyChange imbriqués deviennent des savepoints).
	return db.transaction((tx) => importInto(tx as unknown as Db, text, author));
}

async function importInto(db: Db, text: string, author: string): Promise<ImportReport> {
	const fp = fingerprint(text);
	const report: ImportReport = { persons: 0, places: 0, events: 0, warnings: [] };
	const write = (table: Change['table'], rowId: string, values: Record<string, unknown>) =>
		applyChange(db, { table, rowId, op: 'insert', values }, author, 'import');
	const exists = async (
		table: typeof persons | typeof places | typeof events | typeof unions,
		id: string
	) => (await db.select({ id: table.id }).from(table).where(eq(table.id, id))).length > 0;

	const g = readGedcom(new TextEncoder().encode(text.replace(/^\uFEFF/, '')).buffer as ArrayBuffer);
	const personId = new Map<string, string>(); // @I1@ -> id de personne
	const fresh = new Set<string>(); // @I1@ créés par cet import
	const placeIds = new Map<string, string>();
	const labels = new Map<string, string>(); // id de personne -> nom affiché

	const placeFor = async (name: string | null): Promise<string | null> => {
		if (!name) return null;
		const key = slug(name);
		if (!key) return null;
		const cached = placeIds.get(key);
		if (cached) return cached;
		const id = `ged-plac-${key}`;
		if (!(await exists(places, id))) {
			await write('places', id, { name, externalId: `plac:${key}` });
			report.places++;
		}
		placeIds.set(key, id);
		return id;
	};

	const writeEvent = async (
		id: string,
		kind: string,
		title: string,
		ev: NonNullable<Ev>,
		who: string[],
		role: string
	) => {
		let date: FuzzyDate | null = null;
		if (ev.date) {
			date = gedcomDateToFuzzy(ev.date);
			if (!date) report.warnings.push(`Date illisible « ${ev.date} » (${title}) : ignorée.`);
		}
		await write('events', id, {
			kind,
			date,
			placeId: await placeFor(ev.place),
			title,
			status: 'non_verifie'
		});
		report.events++;
		for (const pid of who)
			await write('event_persons', `${id}|${pid}|${role}`, {
				eventId: id,
				personId: pid,
				role
			});
	};

	const eventOf = (
		sel: { arraySelect(): { getDate(): { value(): (string | null)[] }; getPlace(): { value(): (string | null)[] } }[] },
		tag: 'BIRT' | 'DEAT' | 'MARR'
	): Ev => {
		const e = sel.arraySelect()[0];
		return e ? { tag, date: first(e.getDate().value()), place: first(e.getPlace().value()) } : null;
	};

	for (const indi of g.getIndividualRecord().arraySelect()) {
		const ext = first(indi.pointer());
		if (!ext) continue;
		const id = `ged-${fp}-${slug(ext)}`;
		personId.set(ext, id);
		if (await exists(persons, id)) {
			report.warnings.push(`${ext} déjà importé : ignoré.`);
			continue;
		}
		const { given, surname } = parseName(first(indi.getName().value()) ?? '');
		const sex = first(indi.getSex().value());
		const birth = eventOf(indi.getEventBirth(), 'BIRT');
		const death = eventOf(indi.getEventDeath(), 'DEAT');
		const birthIso = birth?.date ? gedcomDateToFuzzy(birth.date)?.from : undefined;
		// Prudence : sans décès connu, une personne née après 1900 (ou de naissance inconnue) est tenue pour vivante.
		const living = !death && !(birthIso && Number(birthIso.slice(0, 4)) < 1900);
		await write('persons', id, {
			given: given || '?',
			surname,
			sex: sex === 'M' || sex === 'F' ? sex : '',
			living,
			externalId: `${fp}:${ext}`
		});
		fresh.add(ext);
		report.persons++;
		const label = `${given} ${surname}`.trim();
		labels.set(id, label);
		if (birth) await writeEvent(`${id}-birt`, 'naissance', `Naissance de ${label}`, birth, [id], 'sujet');
		if (death) await writeEvent(`${id}-deat`, 'deces', `Décès de ${label}`, death, [id], 'sujet');
	}

	for (const fam of g.getFamilyRecord().arraySelect()) {
		const famId = `ged-${fp}-${slug(first(fam.pointer()) ?? '')}`;
		const husb = first(fam.getHusband().value());
		const wife = first(fam.getWife().value());
		const parents = [husb, wife].filter((x): x is string => !!x && personId.has(x));
		const children = fam
			.getChild()
			.arraySelect()
			.map((c) => first(c.value()))
			.filter((x): x is string => !!x && personId.has(x));
		const touched = (x: string | null) => !!x && fresh.has(x);

		for (const c of children)
			for (const p of parents) {
				if (!touched(c) && !touched(p)) continue;
				const [pid, cid] = [personId.get(p)!, personId.get(c)!];
				const known = await db.select().from(filiations).where(eq(filiations.childId, cid));
				if (known.some((r) => r.parentId === pid)) continue;
				await write('filiations', `${pid}|${cid}`, {
					parentId: pid,
					childId: cid,
					kind: 'naturelle',
					status: 'non_verifie'
				});
			}

		if (husb && wife && personId.has(husb) && personId.has(wife) && (touched(husb) || touched(wife))) {
			const marr = eventOf(fam.getEventMarriage(), 'MARR');
			const uid = `union-${famId}`;
			if (!(await exists(unions, uid))) {
				const date = marr?.date ? gedcomDateToFuzzy(marr.date) : null;
				await write('unions', uid, {
					aId: personId.get(husb),
					bId: personId.get(wife),
					kind: 'mariage',
					date
				});
				if (marr)
					await writeEvent(`${famId}-marr`, 'mariage', `Mariage de ${labels.get(personId.get(husb)!) ?? husb} et ${labels.get(personId.get(wife)!) ?? wife}`, marr, [
						personId.get(husb)!,
						personId.get(wife)!
					], 'epoux');
			}
		}
	}

	return report;
}
