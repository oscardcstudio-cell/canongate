import { serveMaquette } from '../../lib/server/maquette';
import type { RequestHandler } from './$types';

// Les chemins relatifs de la maquette exigent le « / » final : ne pas le normaliser.
export const trailingSlash = 'ignore';

export const GET: RequestHandler = ({ url }) =>
	url.pathname.endsWith('/') ? serveMaquette('') : new Response(null, { status: 308, headers: { location: '/maquette/' } });
