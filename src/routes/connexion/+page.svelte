<script lang="ts">
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Connexion · de Canongettes de Canecaude</title></svelte:head>

<main class="cg-porte">
	<form method="post">
		<h1 class="cg-titre-vue">de Canongettes de Canecaude</h1>
		<p class="ui-meta">Histoire de la famille. Entrez le code familial.</p>
		<div class="ui-champ">
			<label class="ui-label" for="code">Code familial</label>
			<input
				id="code"
				class="ui-input"
				name="code"
				type="password"
				autocomplete="current-password"
				required
			/>
		</div>
		{#if form?.message}<p role="alert" class="cg-alerte">{form.message}</p>{/if}
		<button class="ui-btn" type="submit">Entrer</button>
	</form>
</main>
