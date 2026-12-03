<script lang="ts">
	import Tete from '#lib/ui/Tete.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const f = $derived(data.fiche);
</script>

<svelte:head><title>{f.name} · de Canongettes de Canecaude</title></svelte:head>

<Tete rubrique="carte" />
<article class="ui-page cg-fiche cg-fiche-lieu">
	<nav class="cg-fil" aria-label="Retour"><a href="/maquette/">← Retour à l’accueil</a></nav>
	<header class="cg-fiche-tete">
		{#if f.kind}<p class="ui-label">{f.kind}</p>{/if}
		<h1 class="cg-display cg-display--fiche">{f.name}</h1>
		{#if f.historicNames.length}<p class="cg-petit">Aussi : {f.historicNames.join(', ')}</p>{/if}
		<a class="ui-btn ui-btn--2" href="/deposer?lien=places:{f.id}">Je sais quelque chose</a>
	</header>

	{#if f.period}
		<div class="ui-chiffres cg-fiche-chiffres" style="--cols:1">
			<div class="ui-chiffre">
				<span class="ui-label">Période</span>
				<span class="ui-chiffre-valeur">{f.period}</span>
				<span class="ui-chiffre-periode">d’après les séjours connus</span>
			</div>
		</div>
	{/if}

	<section class="ui-section">
		<div class="ui-section-tete"><h2>Qui y a vécu</h2></div>
		{#if f.residents.length}
			<ul class="cg-habitants">
				{#each f.residents as r (r.person.id + r.period)}
					<li>
						<span class="cg-hab-nom"><a href="/personnes/{r.person.id}">{r.person.name}</a><small>{r.person.years}</small></span>
						<span class="cg-chrono-an">{r.period}</span>
						<StatusBadge status={r.status} compact />
					</li>
				{/each}
			</ul>
		{:else}
			<p class="ui-meta">Personne de la famille n’y est placé.</p>
		{/if}
	</section>

	<section class="ui-section">
		<div class="ui-section-tete"><h2>Ce qui s’y est passé</h2></div>
		{#if f.events.length}
			<ul class="ui-liste cg-chrono">
				{#each f.events as e (e.id)}
					<li class="ui-ligne">
						<span class="cg-chrono-an">{e.date}</span>
						<span class="cg-chrono-txt">
							<b>{e.title}</b>
							{#if e.people.length}{' · '}{#each e.people as p, i (p.id)}{#if i > 0}{', '}{/if}<a href="/personnes/{p.id}">{p.name}</a>{/each}{/if}
						</span>
						<StatusBadge status={e.status} compact />
					</li>
				{/each}
			</ul>
		{:else}
			<p class="ui-meta">Aucun événement noté ici.</p>
		{/if}
	</section>

	<section class="ui-section">
		<div class="ui-section-tete"><h2>Sources</h2></div>
		{#if f.sources.length}
			<ul class="ui-liste">
				{#each f.sources as s (s.id)}
					<li class="ui-ligne">
						<span class="cg-src-ico" aria-hidden="true">§</span>
						<span class="ui-ligne-titre">{#if s.url && /^https?:[/][/]/i.test(s.url)}<a href={s.url} rel="noreferrer">{s.label}</a>{:else}{s.label}{/if}</span>
						<span></span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="ui-meta">Aucune source pour l’instant.</p>
		{/if}
	</section>
</article>
