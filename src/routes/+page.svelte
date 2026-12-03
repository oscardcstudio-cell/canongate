<script lang="ts">
	import Tete from '#lib/ui/Tete.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>de Canongettes de Canecaude</title></svelte:head>

<Tete />
<main class="ui-page cg-fiche">
	<header class="cg-fiche-tete">
		<p class="ui-label">Archive de la famille</p>
		<h1 class="cg-display cg-display--fiche">de Canongettes de Canecaude</h1>
		<a class="ui-btn ui-btn--2" href="/maquette/">Voir la maquette interactive</a>
	</header>

	<div class="cg-fiche-grille cg-fiche-grille--egal">
		<section class="ui-section">
			<div class="ui-section-tete"><h2>Personnes</h2><span class="ui-meta">{data.persons.length}</span></div>
			<ul class="ui-liste">
				{#each data.persons as p (p.id)}
					<li class="ui-ligne">
						<span class="ui-ligne-titre"><a href="/personnes/{p.id}">{p.name}</a></span>
						<span class="ui-ligne-valeur ui-meta">Génération {p.generation}</span>
					</li>
				{/each}
			</ul>
		</section>
		<section class="ui-section">
			<div class="ui-section-tete"><h2>Lieux</h2><span class="ui-meta">{data.places.length}</span></div>
			<ul class="ui-liste">
				{#each data.places as l (l.id)}
					<li class="ui-ligne">
						<span class="ui-ligne-titre"><a href="/lieux/{l.id}">{l.name}</a></span><span></span>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</main>
