// Les chemins relatifs de la maquette exigent le « / » final : ne pas le normaliser.
export const trailingSlash = 'ignore';

import { serveMaquette } from '../../../lib/server/maquette';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => serveMaquette(params.path);
