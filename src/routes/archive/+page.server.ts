import type { PageServerLoad } from './$types';
import { getDb } from '../../lib/server/db/client';
import { listIndex } from '../../lib/server/archive/fiches';

export const load: PageServerLoad = async () => listIndex(await getDb());
