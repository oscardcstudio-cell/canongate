<script lang="ts">
	import '#lib/ui/tokens.css';
	import '#lib/ui/fiches.css';
	import '#lib/ui/deposer.css';
	import BoutonDeposer from '#lib/ui/BoutonDeposer.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

{#if data.entre}<BoutonDeposer />{/if}
{@render children()}
