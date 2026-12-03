<script lang="ts">
	import '#lib/ui/tokens.css';
	import '#lib/ui/tete.css';
	import '#lib/ui/fiches.css';
	import '#lib/ui/deposer.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// thème choisi sur la maquette ou ici (même clé), appliqué avant le premier rendu
	const THEME = `<script>try{var t=localStorage.getItem('cg-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}<\/script>`;
</script>

<svelte:head>{@html THEME}</svelte:head>

{@render children()}
