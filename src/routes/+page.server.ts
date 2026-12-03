import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** La famille arrive sur la maquette. */
export const load: PageServerLoad = () => redirect(302, '/maquette/');
