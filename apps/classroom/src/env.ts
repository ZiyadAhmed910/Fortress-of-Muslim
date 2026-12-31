import type { Desk } from './desk';
import type { Directory } from './directory';
import type { Room } from './room';
import type { Shelf } from './shelf';

export interface Env {
  ASSETS: Fetcher;
  ROOMS: DurableObjectNamespace<Room>;
  DIRECTORY: DurableObjectNamespace<Directory>;
  // Teachers' own quizzes (OWN-QUIZZES.md). Not set on the live site yet: see wrangler.jsonc.
  OWN_QUIZZES?: string;
  SHELVES?: DurableObjectNamespace<Shelf>;
  DESK?: DurableObjectNamespace<Desk>;
  /** SHA-256 of the key that opens the list of reports. */
  REPORTS_HASH?: string;
}

export type Building = Env & Required<Pick<Env, 'SHELVES' | 'DESK'>>;

/** Whether teachers may write their own quizzes here. One switch for every page, address and call. */
export const buildingOn = (env: Env): env is Building => env.OWN_QUIZZES === 'on' && Boolean(env.SHELVES && env.DESK);
