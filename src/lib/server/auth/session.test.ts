import { describe, expect, it } from 'vitest';
import { codeMatches, isValidSession, makeSessionValue } from './session';

describe('session', () => {
	it('accepte une valeur qu’on vient de signer', () => {
		expect(isValidSession(makeSessionValue('s'), 's')).toBe(true);
	});
	it('refuse une mauvaise clé, une valeur expirée, une valeur trafiquée', () => {
		const v = makeSessionValue('s', 1000);
		expect(isValidSession(v, 'autre', 1001)).toBe(false);
		expect(isValidSession(v, 's', 1000 + 90 * 24 * 3600 + 1)).toBe(false);
		const [exp, sig] = makeSessionValue('s').split('.');
		expect(isValidSession(`${Number(exp) + 99999}.${sig}`, 's')).toBe(false);
		expect(isValidSession(undefined, 's')).toBe(false);
		expect(isValidSession('x.y.z', 's')).toBe(false);
	});
	it('refuse tout sans secret configuré', () => {
		expect(isValidSession(makeSessionValue('s'), undefined)).toBe(false);
	});
	it('lit un cookie au format de maquette-server (HMAC-SHA256 hex de l’échéance)', () => {
		const sig = '5948adb964a83d74af1e47001709dd37999896b583e5a31ee2be94389f59a297';
		expect(isValidSession(`99999999999.${sig}`, 'test-secret')).toBe(true);
	});
	it('compare le code sans casse ni espaces', () => {
		expect(codeMatches('  Test-Code ', 'test-code')).toBe(true);
		expect(codeMatches('faux', 'test-code')).toBe(false);
		expect(codeMatches('x', undefined)).toBe(false);
	});
});
