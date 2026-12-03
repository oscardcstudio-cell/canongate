<script lang="ts">
	import Tete from '#lib/ui/Tete.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const f = $derived(data.fiche);

	const ROMAIN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
	function romain(n: number): string {
		let s = '';
		for (const [v, r] of ROMAIN) while (n >= v) { s += r; n -= v; }
		return s;
	}
</script>

<svelte:head><title>{f.name} · de Canongettes de Canecaude</title></svelte:head>

<Tete rubrique="arbre" />
<article class="ui-page cg-fiche">
	<nav class="cg-fil" aria-label="Retour"><a href="/maquette/">← Retour à l’accueil</a></nav>
	<header class="cg-fiche-tete">
		<p class="ui-label">Génération {romain(f.generation)}</p>
		<h1 class="cg-display cg-display--fiche">{f.given}{#if f.surname}<span>{f.surname}</span>{/if}</h1>
		<a class="ui-btn ui-btn--2" href="/deposer?lien=persons:{f.id}">Je sais quelque chose</a>
	</header>

	{#if !f.living}
		<div class="ui-chiffres cg-fiche-chiffres" style="--cols:2">
			{#each [{ id: 'naissance', label: 'Naissance', m: f.birth, vide: 'date inconnue' }, { id: 'deces', label: 'Mort', m: f.death, vide: 'date inconnue' }] as c (c.id)}
				<div class="ui-chiffre" data-testid={c.id}>
					<span class="ui-label">{c.label}</span>
					<span class="ui-chiffre-valeur">
						{#if c.m}{c.m.date}{:else}<span class="cg-inconnu-val">—</span>{/if}
					</span>
					<span class="ui-chiffre-periode">
						{#if !c.m}{c.vide}{:else if c.m.place}<a href="/lieux/{c.m.place.id}">{c.m.place.name}</a>{:else}lieu inconnu{/if}
						{#if c.m && c.m.status !== 'fait'}<StatusBadge status={c.m.status} />{/if}
					</span>
					{#if c.m}<a class="cg-corriger" href="/deposer?lien=events:{c.m.id}">C’est faux ou incomplet ?</a>{/if}
				</div>
			{/each}
		</div>
	{/if}

	<div class="cg-fiche-grille">
		<div class="cg-fiche-principal">
			{#if f.notes}
				<section class="ui-section">
					<div class="ui-section-tete"><h2>Ce qu’on sait</h2></div>
					{#each f.notes.split('\n') as line}<p class="cg-lecture">{line}</p>{/each}
				</section>
			{/if}

			{#if f.chrono.length}
				<section class="ui-section">
					<div class="ui-section-tete"><h2>Sa vie</h2></div>
					<ul class="ui-liste cg-chrono">
						{#each f.chrono as c (c.key)}
							<li class="ui-ligne">
								<span class="cg-chrono-an">{c.date}</span>
								<span class="cg-chrono-txt">
									{#if c.kind === 'event'}<b>{c.label}</b>{:else}{c.label}{/if}
									{#if c.place}{c.kind === 'event' ? ' · ' : ' '}<a href="/lieux/{c.place.id}">{c.place.name}</a>{/if}
									<a class="cg-corriger" href={c.kind === 'event' ? `/deposer?lien=events:${c.key}` : `/deposer?lien=persons:${f.id}`}>C’est faux ou incomplet ?</a>
								</span>
								<StatusBadge status={c.status} compact />
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			{#if f.gaps.length}
				<section class="ui-section cg-trous">
					<div class="ui-section-tete">
						<h2>Ce qu’on ne sait pas</h2>
						<span class="ui-meta">{f.gaps.length} trou{f.gaps.length > 1 ? 's' : ''}</span>
					</div>
					<ul class="cg-inconnus">
						{#each f.gaps as g (g)}
							<li><span class="cg-voyant" data-statut="non_verifie" aria-hidden="true"></span><span>{g}</span><a class="cg-corriger" href="/deposer?lien=persons:{f.id}">Je le sais</a></li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>

		<aside class="cg-fiche-cote">
			<section class="ui-section">
				<div class="ui-section-tete"><h2>Famille</h2></div>
				{#if f.family.length}
					<ul class="ui-liste">
						{#each f.family as r (r.relation + r.person.id)}
							<li class="ui-ligne">
								<span class="ui-label cg-lien-type">{r.relation}</span>
								<span class="ui-ligne-titre">
									<a href="/personnes/{r.person.id}">{r.person.name}</a><small>{r.person.years}</small>
								</span>
								<span class="ui-ligne-valeur">
									{#if r.person.status && r.person.status !== 'fait'}<StatusBadge status={r.person.status} />{/if}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="ui-meta">Aucun lien connu.</p>
				{/if}
			</section>

			{#if f.places.length}
				<section class="ui-section">
					<div class="ui-section-tete"><h2>Ses lieux</h2></div>
					<p class="cg-petit cg-lieux-liens">
						{#each f.places as l, i (l.id)}{#if i > 0}{' · '}{/if}<a href="/lieux/{l.id}">{l.name}</a>{/each}
					</p>
				</section>
			{/if}

			<section class="ui-section">
				<div class="ui-section-tete"><h2>Sources</h2></div>
				{#if f.sources.length}
					<ul class="ui-liste">
						{#each f.sources as s (s.id)}
							<li class="ui-ligne">
								<span class="cg-src-ico" aria-hidden="true">§</span>
								<span class="ui-ligne-titre">
									{#if s.url && /^https?:[/][/]/i.test(s.url)}<a href={s.url} rel="noreferrer">{s.label}</a>{:else}{s.label}{/if}
								</span>
								<span></span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="ui-meta">Aucune source pour l’instant.</p>
				{/if}
			</section>
		</aside>
	</div>
</article>
