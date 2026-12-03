// Lance le build déjà produit par le premier serveur de test, sans CANON_ACCESS_CODE.
// Attend que le premier réponde : à ce moment-là, build/ est complet.
for (;;) {
	try {
		if ((await fetch('http://localhost:4610/health')).ok) break;
	} catch {
		/* pas encore */
	}
	await new Promise((r) => setTimeout(r, 500));
}
delete process.env.CANON_ACCESS_CODE;
await import('../../build/index.js');
