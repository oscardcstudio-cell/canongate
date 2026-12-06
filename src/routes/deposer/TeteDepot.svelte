<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * En-tête et rail de la page de dépôt : ceux de la maquette (« Demander », « Déposer » marqué comme page
	 * courante, le thème), pour qu'on ne croie pas avoir quitté le site. « Demander » rouvre la maquette avec le panneau ouvert.
	 */

	const ONGLETS = [
		{ cle: '', nom: 'Accueil' },
		{ cle: 'arbre', nom: 'L’arbre' },
		{ cle: 'carte', nom: 'La carte' },
		{ cle: 'recits', nom: 'Récits' },
		{ cle: 'documents', nom: 'Documents' }
	] as const;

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
		<a class="ui-btn ui-btn--2 cg-demander-btn" href="/maquette/?demander=1">
			<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z" /></svg>
			<span>Demander</span>
		</a>
		<a class="ui-btn cg-deposer-btn" href="/deposer" aria-current="page">
			<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 14V4M6 8l4-4 4 4M4 16h12" /></svg>
			<span>Déposer</span>
		</a>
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
				<a href="/maquette/#/{o.cle}">
					<span class="ui-num">0{i + 1}</span><span class="ui-rail-nom">{o.nom}</span>
				</a>
			</li>
		{/each}
	</ol>
</nav>

<style>
	/* « Demander » et « Déposer » : mêmes réductions qu'à la maquette, pour que l'en-tête reste sur une ligne */
	/* le nom de la famille n'est plus en capitales espacées, comme à la maquette */
	:global(.cg-tete-nom) {
		text-transform: none;
		letter-spacing: normal;
	}
	:global(.cg-demander-btn .cg-ico) {
		width: var(--s4);
		height: var(--s4);
	}
	@media (max-width: 820px) {
		:global(.cg-tete-actions .cg-theme) {
			width: var(--hit);
			padding: 0;
		}
		:global(.cg-theme-txt) {
			position: absolute;
			width: var(--bw);
			height: var(--bw);
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
	@media (max-width: 640px) {
		:global(.cg-marque-nom) {
			position: absolute;
			width: var(--bw);
			height: var(--bw);
			overflow: hidden;
			clip-path: inset(50%);
		}
		:global(.cg-marque) {
			min-width: var(--hit);
			justify-content: center;
		}
		:global(.cg-tete-actions .cg-demander-btn),
		:global(.cg-tete-actions .cg-deposer-btn) {
			padding: 0 var(--s3);
			letter-spacing: var(--track-num);
		}
		:global(.cg-demander-btn .cg-ico),
		:global(.cg-deposer-btn .cg-ico) {
			display: none;
		}
	}
	@media (max-width: 380px) {
		:global(.cg-tete-actions .cg-demander-btn),
		:global(.cg-tete-actions .cg-deposer-btn) {
			padding: 0 var(--s2);
		}
	}
	@media (max-width: 359px) {
		:global(.cg-marque) {
			display: none;
		}
	}
</style>
