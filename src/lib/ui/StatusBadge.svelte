<script lang="ts">
	import type { Status } from '../domain/positions';

	/** Le statut d'un fait se dit par la forme du voyant, jamais par la couleur ; le nom l'écrit en toutes lettres. */
	let { status, compact = false }: { status: Status; compact?: boolean } = $props();

	const NOMS: Record<Status, string> = {
		fait: 'Fait',
		deduction: 'Déduction',
		non_verifie: 'Non vérifié',
		legende: 'Légende',
		temoignage: 'Témoignage'
	};
</script>

<span class="cg-statut" class:cg-statut--seul={compact} data-statut={status} title={NOMS[status]}>
	<span class="cg-voyant" data-statut={status} aria-hidden="true"></span>
	<span class={compact ? 'ui-sr' : 'cg-statut-nom'}>{NOMS[status]}</span>
</span>
