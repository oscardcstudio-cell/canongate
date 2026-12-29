<script lang="ts">
	import { onMount } from 'svelte';
	import * as tus from 'tus-js-client';
	import TeteDepot from './TeteDepot.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Fichier = {
		id: number;
		nom: string;
		taille: number;
		type: string;
		pct: number;
		etat: 'envoi' | 'ok' | 'erreur';
		uploadId?: string;
		/** Message du site quand il refuse ce fichier (413 : plus de place). */
		refus?: string;
	};

	const CLE_NOM = 'canon_nom';
	// crypto.randomUUID n'existe que sur une page sécurisée (https, localhost) : repli pour le reste.
	const nouvelleCle = () =>
		globalThis.crypto?.randomUUID?.() ??
		Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('-');
	let nom = $state('');
	let note = $state('');
	// une photo ou un objet : quelques questions de plus, toutes facultatives, reprises dans la note
	let quand = $state('');
	let ou = $state('');
	let qui = $state('');
	let vivante = $state(false);
	let enfant = $state(false);
	const TEXTES = {
		photo: { titre: 'Une photo', intro: 'Photographiez un tirage papier ou choisissez une image. Pas besoin de savoir qui est dessus : on triera après.', aide: 'Un souvenir, une date, un nom, même approximatif.' },
		objet: { titre: 'Un objet de famille', intro: 'Une photo de l’objet et quelques lignes suffisent. On écrit sa fiche ensuite.', aide: 'Ce que c’est, d’où il vient, ce qu’on en raconte.' },
		retrait: { titre: 'Retirer cette photo', intro: 'Donnez-nous votre nom, et la photo sera retirée du site. Vous n’avez pas à dire pourquoi.', aide: 'Facultatif.' },
		libre: { titre: 'Un souvenir, un document', intro: 'Une photo, une lettre, un souvenir enregistré ou quelques lignes. Pas besoin de savoir de qui il s’agit : on range après.', aide: 'Un souvenir, une date, un nom, même approximatif. Vous pouvez aussi n’envoyer que des fichiers.' }
	};
	const textes = $derived(TEXTES[data.mode ?? 'libre']);
	const plus = $derived(data.mode === 'photo' || data.mode === 'objet');
	const noteComplete = () =>
		[
			// un sujet libre (« La devise »…) voyage dans la note : le dépôt n'a de rattachement qu'aux fiches
			data.sujet && `À propos de « ${data.sujet} » :`,
			data.mode === 'objet' && 'Objet de famille',
			data.mode === 'retrait' && `Demande de retrait de la photo « ${data.lien?.nom} » (${data.lien?.id})`,
			note.trim(),
			plus && quand.trim() && `Quand : ${quand.trim()}`,
			plus && ou.trim() && `Où : ${ou.trim()}`,
			plus && qui.trim() && `${data.mode === 'objet' ? 'Qui l’a eu' : 'Qui on voit'} : ${qui.trim()}`,
			data.mode === 'photo' && vivante && 'On y reconnaît une personne vivante.',
			data.mode === 'photo' && enfant && 'On y voit un enfant.'
		]
			.filter(Boolean)
			.join('\n');
	let fichiers = $state<Fichier[]>([]);
	let manque = $state<'vide' | 'photo' | null>(null);
	let popup = $state<HTMLDialogElement>();
	let formulaire = $state<HTMLFormElement>();
	let envoi = $state<'repos' | 'en_cours' | 'fini' | 'echec'>('repos');
	let messageEchec = $state('');
	let plein = $state('');
	let cle = nouvelleCle(); // une clé par dépôt : renvoyer après une réponse perdue ne crée pas de doublon

	// Les fichiers eux-mêmes et leurs envois restent hors de l'état réactif.
	const bruts = new Map<number, Blob>();
	const envois = new Map<number, tus.Upload>();
	const fins = new Map<number, Promise<void>>();
	let suite = 0;

	onMount(() => {
		try {
			nom = localStorage.getItem(CLE_NOM) ?? '';
		} catch {
			/* stockage refusé : le champ reste vide */
		}
		// Retour du réseau : les envois en pause repartent seuls.
		const reprendre = () => envois.forEach((u) => u.start());
		window.addEventListener('online', reprendre);
		// quitter la page perd les fichiers choisis : le navigateur demande avant
		const prevenir = (e: BeforeUnloadEvent) => {
			if (fichiers.length && envoi !== 'fini') e.preventDefault();
		};
		window.addEventListener('beforeunload', prevenir);
		return () => {
			window.removeEventListener('online', reprendre);
			window.removeEventListener('beforeunload', prevenir);
		};
	});

	const patch = (id: number, p: Partial<Fichier>) => {
		fichiers = fichiers.map((f) => (f.id === id ? { ...f, ...p } : f));
	};

	function taille(o: number): string {
		if (o < 1024 * 1024) return `${Math.max(1, Math.round(o / 1024))} Ko`;
		if (o < 1024 ** 3) return `${(o / 1024 ** 2).toFixed(1).replace('.', ',')} Mo`;
		return `${(o / 1024 ** 3).toFixed(1).replace('.', ',')} Go`;
	}

	/** Un fichier est envoyé dès qu'il est choisi, par morceaux de 8 Mo, avec reprise automatique. */
	function ajouter(blob: Blob, nomFichier: string) {
		const id = ++suite;
		const type = blob.type || 'application/octet-stream';
		fichiers = [...fichiers, { id, nom: nomFichier, taille: blob.size, type, pct: 0, etat: 'envoi' }];
		bruts.set(id, blob);
		fins.set(
			id,
			new Promise<void>((resolve) => {
				const u = new tus.Upload(blob, {
					endpoint: '/api/depot/fichiers',
					chunkSize: 8 * 1024 * 1024,
					retryDelays: [0, 1000, 3000, 5000, 10000, 30000, 60000],
					metadata: { filename: nomFichier, filetype: type },
					onProgress: (fait, total) => patch(id, { pct: total ? Math.round((fait / total) * 100) : 100 }),
					onSuccess: () => {
						patch(id, { pct: 100, etat: 'ok', uploadId: u.url?.split('/').pop() });
						resolve();
					},
					onError: (err) => {
						const rep = (err as tus.DetailedError).originalResponse;
						// 413 : le site est plein ; son message en français s'affiche, inutile de réessayer
						const refus = rep?.getStatus() === 413 ? rep.getBody() || 'Le site n’a plus assez de place pour ce fichier.' : undefined;
						if (refus) plein = refus;
						patch(id, { etat: 'erreur', refus });
						resolve();
					}
				});
				envois.set(id, u);
				u.start();
			})
		);
	}

	function choisis(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		for (const f of Array.from(input.files ?? [])) ajouter(f, f.name);
		input.value = '';
		manque = null;
	}

	function deposes(e: DragEvent) {
		e.preventDefault();
		for (const f of Array.from(e.dataTransfer?.files ?? [])) ajouter(f, f.name);
	}

	function retirer(id: number) {
		plein = '';
		envois.get(id)?.abort(true).catch(() => {});
		envois.delete(id);
		bruts.delete(id);
		fins.delete(id);
		fichiers = fichiers.filter((f) => f.id !== id);
	}

	function reessayer(id: number) {
		plein = '';
		patch(id, { etat: 'envoi', refus: undefined });
		envois.get(id)?.start();
	}

	// --- D1 : raconter à voix haute -----------------------------------------------------------
	let peutEnregistrer = $state(false);
	let enregistre = $state(false);
	let duree = $state(0);
	let refus = $state('');
	let enreg: MediaRecorder | undefined;
	let flux: MediaStream | undefined;
	let chrono: ReturnType<typeof setInterval> | undefined;

	onMount(() => {
		peutEnregistrer = !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
	});

	const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

	async function voix() {
		if (enregistre) {
			enreg?.stop();
			return;
		}
		refus = '';
		try {
			flux = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			refus = 'Le micro n’est pas autorisé. Vous pouvez écrire votre souvenir à la place.';
			return;
		}
		const mime = ['audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
		const r = new MediaRecorder(flux, mime ? { mimeType: mime } : undefined);
		const morceaux: Blob[] = [];
		r.ondataavailable = (ev) => ev.data.size && morceaux.push(ev.data);
		r.onstop = () => {
			clearInterval(chrono);
			flux?.getTracks().forEach((t) => t.stop());
			enregistre = false;
			const type = (r.mimeType || mime || 'audio/webm').split(';')[0];
			const ext = type.includes('mp4') ? 'm4a' : 'webm';
			const date = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', 'h');
			if (morceaux.length) ajouter(new Blob(morceaux, { type }), `souvenir-raconte-${date}.${ext}`);
			manque = null;
		};
		enreg = r;
		duree = 0;
		r.start(1000);
		enregistre = true;
		const debut = Date.now();
		chrono = setInterval(() => (duree = Math.floor((Date.now() - debut) / 1000)), 250);
	}

	// --- envoi du dépôt -----------------------------------------------------------------------
	const occupe = $derived(envoi === 'en_cours');

	async function envoyer(e: Event) {
		e.preventDefault();
		if (enregistre) enreg?.stop();
		const n = nom.trim();
		if (data.mode === 'photo' && fichiers.length === 0) return void (manque = 'photo');
		if (data.mode !== 'retrait' && !note.trim() && !(plus && (quand + ou + qui).trim()) && fichiers.length === 0 && !enregistre) return void (manque = 'vide');
		// le nom se demande en popup : une erreur sur le champ, en haut de page, restait hors écran sur téléphone
		if (!n) return void popup?.showModal();
		manque = null;
		plein = '';
		envoi = 'en_cours';
		try {
			localStorage.setItem(CLE_NOM, n);
		} catch {
			/* sans stockage, on redemande le nom la prochaine fois */
		}
		// un enregistrement qu'on vient d'arrêter entre dans la liste au tour suivant
		await new Promise((r) => setTimeout(r, 0));
		await Promise.all(fins.values());
		if (fichiers.some((f) => f.etat !== 'ok')) {
			plein = fichiers.find((f) => f.refus)?.refus ?? '';
			envoi = 'echec';
			messageEchec = 'Un fichier n’est pas parti. Réessayez-le, ou retirez-le, puis appuyez de nouveau sur Envoyer.';
			return;
		}
		try {
			const r = await fetch('/api/depot', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					cle,
					nom: n,
					note: noteComplete(),
					fichiers: fichiers.map((f) => ({ uploadId: f.uploadId, nomFichier: f.nom, taille: f.taille, type: f.type })),
					lien: data.lien ? { table: data.lien.table, id: data.lien.id } : undefined
				})
			});
			if (!r.ok) throw new Error(String(r.status));
			envoi = 'fini';
		} catch {
			envoi = 'echec';
			messageEchec = 'Ça n’est pas arrivé. Vos fichiers sont gardés : appuyez de nouveau sur Envoyer.';
		}
	}

	function confirmerNom(e: Event) {
		e.preventDefault();
		if (!nom.trim()) return;
		popup?.close();
		formulaire?.requestSubmit();
	}

	function recommencer() {
		cle = nouvelleCle();
		plein = '';
		note = quand = ou = qui = '';
		vivante = enfant = false;
		fichiers = [];
		bruts.clear();
		envois.clear();
		fins.clear();
		envoi = 'repos';
	}
</script>

<svelte:head><title>Déposer · de Canongettes de Canecaude</title></svelte:head>

{#snippet ajouts()}
			<div class="cg-depot-ajouts">
				<p class="ui-label">Fichiers, photos, enregistrement</p>
				<div class="ui-actions">
					<label class="ui-btn ui-btn--2" for="fichiers">
						<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
						Ajouter des fichiers
					</label>
					<input class="ui-sr" id="fichiers" type="file" multiple onchange={choisis} />
					<label class="ui-btn ui-btn--2" for="photo">
						<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="5" width="14" height="11" /><circle cx="10" cy="10.5" r="3" /><path d="M7 5l1.5-2h3L13 5" /></svg>
						Prendre une photo
					</label>
					<input class="ui-sr" id="photo" type="file" accept="image/*" capture="environment" onchange={choisis} />
					{#if peutEnregistrer}
						<button class="ui-btn ui-btn--2" type="button" onclick={voix} aria-pressed={enregistre}>
							{#if enregistre}
								<span class="cg-rec-point" aria-hidden="true"></span>
								<span>Arrêter · <span class="cg-chrono-voix" data-testid="duree">{mmss(duree)}</span></span>
							{:else}
								<svg class="cg-ico" viewBox="0 0 20 20" aria-hidden="true"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" /></svg>
								Raconter à voix haute
							{/if}
						</button>
					{/if}
				</div>
				{#if refus}<p class="ui-aide" role="alert">{refus}</p>{/if}
			</div>

			{#if fichiers.length}
				<ul class="cg-fichiers" aria-label="Fichiers à envoyer">
					{#each fichiers as f (f.id)}
						<li class="cg-fichier" data-etat={f.etat}>
							<span class="cg-fichier-nom">{f.nom}<small>{taille(f.taille)}</small></span>
							<button class="ui-btn ui-btn--2" type="button" onclick={() => retirer(f.id)} aria-label="Retirer {f.nom}">Retirer</button>
							<div class="cg-barre" role="progressbar" aria-label="Envoi de {f.nom}" aria-valuemin="0" aria-valuemax="100" aria-valuenow={f.pct} style="--p:{f.pct}%"><span></span></div>
							<span class="cg-fichier-etat">
								{#if f.etat === 'ok'}Envoyé
								{:else if f.etat === 'erreur'}Pas parti. <button class="cg-corriger" type="button" onclick={() => reessayer(f.id)}>Réessayer</button>
								{:else}Envoi en cours… {f.pct} %{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
{/snippet}

<TeteDepot />
<main class="ui-page cg-deposer cg-fiche">
	<nav class="cg-fil" aria-label="Retour"><a href={data.lien?.fiche ?? '/maquette/'}>← {data.lien?.fiche ? `Retour : ${data.lien.nom}` : 'Retour à l’accueil'}</a></nav>
	{#if envoi === 'fini'}
		<div class="cg-depot-merci" role="status">
			<p class="ui-label">Déposer</p>
			{#if data.mode === 'retrait'}
				<h2>Votre demande est bien arrivée</h2>
				<p class="cg-lecture">La photo sera retirée du site.</p>
			{:else}
				<h2>Merci, c’est bien arrivé</h2>
				<p class="cg-lecture">On le lira et on le rangera. Rien n’est publié avant d’avoir été relu.</p>
			{/if}
			<div class="ui-actions">
				{#if data.lien?.fiche}<a class="ui-btn" href={data.lien.fiche}>Revenir à la fiche</a>{/if}
				{#if data.mode !== 'retrait'}<button class="ui-btn ui-btn--2" type="button" onclick={recommencer}>Déposer autre chose</button>{/if}
			</div>
		</div>
	{:else}
		<header class="cg-fiche-tete">
			<p class="ui-label">Déposer</p>
			<h1 class="cg-display cg-display--fiche">{textes.titre}</h1>
			<p class="cg-lecture">{textes.intro}</p>
		</header>

		<form class="cg-depot-form" bind:this={formulaire} onsubmit={envoyer} novalidate ondragover={(e) => e.preventDefault()} ondrop={deposes}>
			{#if data.lien}
				<p class="cg-depot-ctx" data-testid="lien"><span>{data.mode === 'retrait' ? 'Photo' : 'À propos de'} : <b>{data.lien.nom}</b>{#if data.sujet}<br />{data.sujet}{/if}</span></p>
			{:else if data.sujet}
				<p class="cg-depot-ctx" data-testid="sujet"><span>À propos de : <b>{data.sujet}</b></span></p>
			{/if}

			<div class="ui-champ">
				<label class="ui-label" for="nom">Votre nom</label>
				<input id="nom" class="ui-input" name="nom" autocomplete="name" bind:value={nom} aria-describedby="nom-aide" />
				<span id="nom-aide" class="ui-aide">Prénom et nom, comme vous voulez.</span>
			</div>

			{#if data.mode === 'photo' || data.mode === 'objet'}{@render ajouts()}{/if}

			<div class="ui-champ">
				<label class="ui-label" for="note">{data.mode === 'retrait' ? 'Pourquoi, si vous voulez le dire' : 'Ce que vous voulez nous dire'}</label>
				<textarea id="note" class="ui-input" name="note" rows="5" bind:value={note} oninput={() => (manque = null)}></textarea>
				<span class="ui-aide">{textes.aide}</span>
			</div>

			{#if plus}
				<fieldset class="cg-depot-plus">
					<legend class="ui-label">Si vous le savez</legend>
					<div class="ui-champ"><label for="quand">Quand</label><input id="quand" class="ui-input" bind:value={quand} placeholder={data.mode === 'photo' ? 'Vers 1950' : 'Acheté vers 1900'} /></div>
					<div class="ui-champ"><label for="ou">{data.mode === 'objet' ? 'Où il est aujourd’hui' : 'Où'}</label><input id="ou" class="ui-input" bind:value={ou} /></div>
					<div class="ui-champ"><label for="qui">{data.mode === 'objet' ? 'Qui l’a eu, dans l’ordre' : 'Qui on voit, de gauche à droite'}</label><input id="qui" class="ui-input" bind:value={qui} /></div>
					{#if data.mode === 'photo'}
						<label class="cg-depot-case"><input type="checkbox" bind:checked={vivante} /> On y reconnaît une personne vivante</label>
						<label class="cg-depot-case"><input type="checkbox" bind:checked={enfant} /> On y voit un enfant</label>
						<p class="ui-aide">On demandera leur accord avant de montrer la photo.</p>
					{/if}
				</fieldset>
			{/if}

			{#if data.mode === null}{@render ajouts()}{/if}

			{#if plein}<p class="ui-aide" role="alert" data-testid="plein">{plein}</p>{/if}

			<div class="cg-depot-envoi">
				{#if manque === 'photo'}<p class="cg-depot-manque" role="alert">Il manque la photo : ajoutez-la plus haut, puis envoyez.</p>{/if}
				{#if manque === 'vide'}<p class="cg-depot-manque" role="alert">Écrivez quelques mots ou ajoutez un fichier avant d’envoyer.</p>{/if}
				{#if envoi === 'echec' && !plein}<p class="ui-aide" role="alert">{messageEchec}</p>{/if}
				<button class="ui-btn" type="submit" disabled={occupe}>
					{occupe ? 'Envoi en cours… ne fermez pas cette page' : 'Envoyer'}
				</button>
				{#if occupe}<p class="ui-aide">Vous pouvez changer d’application : l’envoi continue.</p>{/if}
			</div>
		</form>

		<dialog class="cg-popup-nom" bind:this={popup} aria-labelledby="popup-nom-titre">
			<form class="cg-depot-form" onsubmit={confirmerNom}>
				<div class="ui-champ">
					<label class="ui-label" id="popup-nom-titre" for="popup-nom">Qui êtes-vous ?</label>
					<input id="popup-nom" class="ui-input" autocomplete="name" bind:value={nom} aria-describedby="popup-nom-aide" />
					<span id="popup-nom-aide" class="ui-aide">Pour qu’on sache de qui vient ce souvenir.</span>
				</div>
				<div class="cg-depot-envoi">
					<button class="ui-btn" type="submit" disabled={!nom.trim()}>Envoyer</button>
					<button class="ui-btn ui-btn--2" type="button" onclick={() => popup?.close()}>Annuler</button>
				</div>
			</form>
		</dialog>
	{/if}
</main>
