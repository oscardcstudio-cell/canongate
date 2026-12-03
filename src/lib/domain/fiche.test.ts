import { describe, expect, it } from 'vitest';
import { generations, knowledgeGaps } from './fiche';

describe('generations', () => {
	it('compte depuis la tête de lignée et aligne les conjoints', () => {
		const g = generations(
			['a', 'b', 'c', 'd'],
			[
				{ parentId: 'a', childId: 'b' },
				{ parentId: 'b', childId: 'c' }
			],
			[{ aId: 'c', bId: 'd' }]
		);
		expect([g.get('a'), g.get('b'), g.get('c'), g.get('d')]).toEqual([1, 2, 3, 3]);
	});
	it('ne boucle pas sur une filiation cyclique', () => {
		const g = generations(
			['a', 'b'],
			[
				{ parentId: 'a', childId: 'b' },
				{ parentId: 'b', childId: 'a' }
			],
			[]
		);
		expect(g.size).toBe(2);
	});
});

describe('knowledgeGaps', () => {
	const base = {
		living: false,
		sex: 'M',
		hasPortrait: false,
		hasParents: true,
		hasSpouse: true,
		birth: { hasPlace: true, status: 'fait' as const },
		death: { hasPlace: true, status: 'non_verifie' as const }
	};
	it('signale un décès non vérifié et le portrait', () => {
		expect(knowledgeGaps(base)).toEqual(['Acte de décès à vérifier', 'Portrait']);
	});
	it('signale les dates absentes et le conjoint selon le sexe', () => {
		const g = knowledgeGaps({ ...base, birth: null, death: null, hasSpouse: false, hasPortrait: true });
		expect(g).toEqual(['Date de naissance', 'Date de décès', 'Épouse']);
	});
	it('ne dit rien d’une personne vivante', () => {
		expect(knowledgeGaps({ ...base, living: true })).toEqual([]);
	});
});
