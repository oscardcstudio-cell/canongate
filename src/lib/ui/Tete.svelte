<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	/**
	 * En-tête et rail communs à toutes les pages de l'application : même allure que la maquette
	 * (marque à gauche, « Déposer » et le thème à droite, une seule ligne à toutes les largeurs).
	 * `rubrique` marque l'onglet de la maquette auquel la page se rattache (fiche personne = l'arbre…).
	 */
	let { rubrique = null }: { rubrique?: 'arbre' | 'carte' | 'recits' | 'documents' | null } = $props();

	const ONGLETS = [
		{ cle: '', nom: 'Accueil' },
		{ cle: 'arbre', nom: 'L’arbre' },
		{ cle: 'carte', nom: 'La carte' },
		{ cle: 'recits', nom: 'Récits' },
		{ cle: 'documents', nom: 'Documents' }
	] as const;

	const surDepot = $derived(page.url.pathname === '/deposer');

	// thème : même mémoire que la maquette (`cg-theme`), sombre par défaut comme ui-tokens
	let clair = $state(false);
	function themeActuel(): 'light' | 'dark' {
		const t = document.documentElement.getAttribute('data-theme');
		if (t === 'light' || t === 'dark') return t;
		return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
	}
	function basculer() {
		const t = themeActuel() === 'light' ? 'dark' : 'light';
		document.documentElement.setAttribute('data-theme', t);
		try {
			localStorage.setItem('cg-theme', t);
		} catch {
			/* stockage refusé : le choix vaut pour cette page */
		}
		clair = t === 'light';
	}

	let rail: HTMLOListElement | undefined;
	onMount(() => {
		clair = themeActuel() === 'light';
		// au téléphone, le rail défile : l'onglet actif est ramené au centre
		const actif = rail?.querySelector<HTMLElement>('[aria-current]')?.parentElement;
		if (rail && actif && rail.scrollWidth > rail.clientWidth)
			rail.scrollLeft = actif.offsetLeft - (rail.clientWidth - actif.offsetWidth) / 2;
	});
</script>

<header class="ui-tete cg-tete">
	<a class="ui-marque cg-marque" href="/maquette/">
		<span class="cg-blason-mini" aria-hidden="true">
			<svg viewBox="0 0 200 236" class="cg-blason-svg cg-blason-svg--mini" aria-hidden="true"><defs><clipPath id="tete-ecu"><path d="M8 8 H192 V132 C192 186 150 214 100 228 C50 214 8 186 8 132 Z" /></clipPath></defs><g clip-path="url(#tete-ecu)"><rect class="cg-bl-argent" x="0" y="0" width="200" height="236" /><g class="cg-bl-plein"><rect x="34.29" y="76" width="26.29" height="160" /><rect x="86.86" y="76" width="26.29" height="160" /><rect x="139.43" y="76" width="26.29" height="160" /><rect x="0" y="0" width="200" height="76" /></g><g class="cg-bl-argent"><path d="M93 18h14v17h23v14h-23v17h-14v-17h-23v-14h23z" /></g></g><path class="cg-bl-contour" d="M8 8 H192 V132 C192 186 150 214 100 228 C50 214 8 186 8 132 Z" /></svg>
		</span>
		<span class="cg-marque-nom">Canongate</span>
	</a>
	<span class="ui-nom cg-tete-nom">la famille de Canongettes de Canecaude</span>
	<div class="cg-tete-actions">
		{#if !surDepot}
			<a class="ui-btn cg-deposer-btn" href="/deposer">
				<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 14V4M6 8l4-4 4 4M4 16h12" /></svg>
				<span>Déposer</span>
			</a>
		{/if}
		<button
			type="button"
			class="ui-btn ui-btn--2 cg-theme"
			aria-pressed={clair}
			aria-label={clair ? 'Passer en thème sombre' : 'Passer en thème clair'}
			onclick={basculer}
		>
			<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path class="cg-ico-moitie" d="M10 3.5a6.5 6.5 0 0 1 0 13z" /></svg>
			<span class="cg-theme-txt">{clair ? 'Sombre' : 'Clair'}</span>
		</button>
	</div>
</header>

<nav class="ui-rail cg-rail" aria-label="Parties du site" style="--rail-n:5">
	<ol bind:this={rail}>
		{#each ONGLETS as o, i (o.cle)}
			<li>
				<a href="/maquette/#/{o.cle}" aria-current={rubrique === o.cle ? 'page' : undefined}>
					<span class="ui-num">0{i + 1}</span><span class="ui-rail-nom">{o.nom}</span>
				</a>
			</li>
		{/each}
	</ol>
</nav>
