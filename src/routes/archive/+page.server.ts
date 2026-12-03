import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Plus de liste brute : l'ancienne adresse mène à l'arbre de la maquette. */
export const load: PageServerLoad = () => redirect(302, '/maquette/#/arbre');
