/**
 * Dates floues de l'archive : `1772`, `1772-03`, `1772-03-24`, `vers 1750`,
 * `avant 1790`, `après 1790`, `entre 1802 et 1805`.
 * Les dates sont des ISO partielles (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`).
 */
export type FuzzyKind = 'exact' | 'about' | 'before' | 'after' | 'between';

export type FuzzyDate = { kind: FuzzyKind; from: string; to?: string };

/** Marge de « vers », en années, de chaque côté. */
const ABOUT_MARGIN_YEARS = 5;

const MONTHS = [
	'janvier',
	'février',
	'mars',
	'avril',
	'mai',
	'juin',
	'juillet',
	'août',
	'septembre',
	'octobre',
	'novembre',
	'décembre'
];

const PARTIAL_ISO = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

type Parts = { year: number; month: number; day: number };

/** Décompose une ISO partielle ; `null` si le format ou le calendrier est invalide. */
function parts(iso: string): Parts | null {
	const m = PARTIAL_ISO.exec(iso);
	if (!m) return null;
	const year = Number(m[1]);
	const month = m[2] === undefined ? 0 : Number(m[2]);
	const day = m[3] === undefined ? 0 : Number(m[3]);
	if (m[2] !== undefined && (month < 1 || month > 12)) return null;
	if (m[3] !== undefined) {
		const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
		if (day < 1 || day > daysInMonth) return null;
	}
	return { year, month, day };
}

/** année × 10 000 + mois × 100 + jour (mois et jour à 0 si inconnus). */
function baseKey(iso: string): number {
	const p = parts(iso)!;
	return p.year * 10_000 + p.month * 100 + p.day;
}

export function parseFuzzyDate(input: string): FuzzyDate | null {
	const text = input.trim().toLowerCase().replace(/\s+/g, ' ');

	const between = /^entre (\S+) et (\S+)$/.exec(text);
	if (between) {
		const [, from, to] = between;
		if (!parts(from) || !parts(to) || baseKey(from) > baseKey(to)) return null;
		return { kind: 'between', from, to };
	}

	const prefixed = /^(vers|avant|apr[eè]s) (\S+)$/.exec(text);
	if (prefixed) {
		const [, word, from] = prefixed;
		if (!parts(from)) return null;
		const kind = word === 'vers' ? 'about' : word === 'avant' ? 'before' : 'after';
		return { kind, from };
	}

	return parts(text) ? { kind: 'exact', from: text } : null;
}

/**
 * Clé de tri : `about` juste avant le début de son année, `before X` juste
 * avant X, `after X` juste après X, `between` au milieu de ses bornes.
 */
export function sortKey(d: FuzzyDate): number {
	const from = baseKey(d.from);
	switch (d.kind) {
		case 'exact':
			return from;
		case 'about':
			return Math.floor(from / 10_000) * 10_000 - 0.5;
		case 'before':
			return from - 1;
		case 'after':
			return from + 0.5;
		case 'between':
			return (from + baseKey(d.to!)) / 2;
	}
}

function formatIso(iso: string): string {
	const { year, month, day } = parts(iso)!;
	if (!month) return String(year);
	const monthName = MONTHS[month - 1];
	if (!day) return `${monthName} ${year}`;
	return `${day === 1 ? '1er' : day} ${monthName} ${year}`;
}

export function formatFuzzyDate(d: FuzzyDate): string {
	switch (d.kind) {
		case 'exact':
			return formatIso(d.from);
		case 'about':
			return `vers ${formatIso(d.from)}`;
		case 'before':
			return `avant ${formatIso(d.from)}`;
		case 'after':
			return `après ${formatIso(d.from)}`;
		case 'between':
			return `entre ${formatIso(d.from)} et ${formatIso(d.to!)}`;
	}
}

/** Fourchette d'années ; `before` / `after` n'ont pas de borne connue, on rend l'année citée. */
export function yearRange(d: FuzzyDate): [number, number] {
	const from = parts(d.from)!.year;
	switch (d.kind) {
		case 'about':
			return [from - ABOUT_MARGIN_YEARS, from + ABOUT_MARGIN_YEARS];
		case 'between':
			return [from, parts(d.to!)!.year];
		default:
			return [from, from];
	}
}
