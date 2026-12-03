import type { Role } from './lib/domain/visibility';

declare global {
	namespace App {
		interface Locals {
			/** Présent dès que le cookie `canon_session` est valide. */
			session?: { role: Role };
		}
	}
}

export {};
