<script lang="ts">
	import { page } from '$app/state';

	/** Posé par le gabarit sur toute page de l'application, dans la bande de l'en-tête (voir `.cg-deposer-btn`). */
	const ici = $derived(page.url.pathname === '/deposer');
</script>

{#if !ici}
	<a class="ui-btn cg-deposer-btn" href="/deposer">
		<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 14V4M6 8l4-4 4 4M4 16h12" /></svg>
		Déposer
	</a>
{/if}
