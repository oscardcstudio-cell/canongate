import type { FactStatus } from '../server/db/schema';

/**
 * Génération de chaque personne : 1 pour les têtes de lignée, puis 1 de plus que le
 * parent le plus récent ; un couple partage la génération la plus tardive des deux.
 */
export function generations(
	personIds: string[],
	filiations: { parentId: string; childId: string }[],
	unions: { aId: string; bId: string }[]
): Map<string, number> {
	const gen = new Map<string, number>(personIds.map((id) => [id, 1]));
	// Point fixe borné : une lignée ne peut pas être plus longue que le nombre de personnes.
	for (let pass = 0; pass <= personIds.length; pass++) {
		let changed = false;
		const raise = (id: string, to: number) => {
			if (!gen.has(id) || gen.get(id)! >= to) return;
			gen.set(id, to);
			changed = true;
		};
		for (const f of filiations) raise(f.childId, (gen.get(f.parentId) ?? 1) + 1);
		for (const u of unions) {
			const top = Math.max(gen.get(u.aId) ?? 1, gen.get(u.bId) ?? 1);
			raise(u.aId, top);
			raise(u.bId, top);
		}
		if (!changed) break;
	}
	return gen;
}

export type GapInput = {
	living: boolean;
	sex: string;
	hasPortrait: boolean;
	hasParents: boolean;
	hasSpouse: boolean;
	birth: { hasPlace: boolean; status: FactStatus } | null;
	death: { hasPlace: boolean; status: FactStatus } | null;
};

/** « Ce qu'on ne sait pas » : ce que les données de la fiche laissent vide ou à confirmer. */
export function knowledgeGaps(p: GapInput): string[] {
	if (p.living) return [];
	const out: string[] = [];
	if (!p.birth) out.push('Date de naissance');
	else if (!p.birth.hasPlace) out.push('Lieu de naissance');
	if (!p.death) out.push('Date de décès');
	else if (!p.death.hasPlace) out.push('Lieu de décès');
	if (p.birth && p.birth.status !== 'fait') out.push('Acte de naissance à vérifier');
	if (p.death && p.death.status !== 'fait') out.push('Acte de décès à vérifier');
	if (!p.hasParents) out.push('Parents');
	if (!p.hasSpouse) out.push(p.sex === 'M' ? 'Épouse' : p.sex === 'F' ? 'Époux' : 'Conjoint');
	if (!p.hasPortrait) out.push('Portrait');
	return out;
}
