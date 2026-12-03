import type { LayoutServerLoad } from './$types';

/** Le bouton « Déposer » n'a de sens que pour quelqu'un qui est entré (toujours, tant que le code d'accès n'est pas défini). */
export const load: LayoutServerLoad = ({ locals }) => ({ entre: !!locals.session });
