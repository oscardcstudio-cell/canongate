import { describe, expect, it } from 'vitest';
import { creerPlafond, MESSAGE_PAUSE, MESSAGE_PLAFOND } from './plafond';

const env = (e: Record<string, string> = {}) => e as NodeJS.ProcessEnv;

describe('plafond du jour', () => {
	it('CANON_CHAT_OFF=1 : en pause', () => {
		expect(creerPlafond().verifier(env({ CANON_CHAT_OFF: '1' }))).toEqual({ status: 503, erreur: 'pause', message: MESSAGE_PAUSE });
		expect(creerPlafond().verifier(env())).toBeNull();
	});
	it('150 réponses par jour par défaut, réglable', () => {
		const p = creerPlafond();
		for (let i = 0; i < 150; i++) p.compter();
		expect(p.verifier(env())).toMatchObject({ status: 503, erreur: 'plafond', message: MESSAGE_PLAFOND });
		expect(p.verifier(env({ CANON_CHAT_MAX_JOUR: '151' }))).toBeNull();
	});
	it('5 dollars par jour par défaut, cumulés', () => {
		const p = creerPlafond();
		p.ajouterCout(2.5);
		expect(p.verifier(env())).toBeNull();
		p.ajouterCout(2.5);
		expect(p.verifier(env())).toMatchObject({ erreur: 'plafond' });
		expect(p.verifier(env({ CANON_CHAT_MAX_USD_JOUR: '10' }))).toBeNull();
	});
	it('remis à zéro à minuit, heure de Paris', () => {
		let t = Date.parse('2026-12-03T22:30:00Z'); // 23 h 30 à Paris
		const p = creerPlafond(() => t);
		p.ajouterCout(6);
		expect(p.verifier(env())).not.toBeNull();
		t = Date.parse('2026-12-03T23:10:00Z'); // 00 h 10 à Paris, le 4
		expect(p.verifier(env())).toBeNull();
		expect(p.etat).toEqual({ reponses: 0, usd: 0 });
	});
});
