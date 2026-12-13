// What this phone remembers of a recap's festival ID, for when the recap opens again without its clips.
import { read, write } from '../profile/localStore';
import type { StatKey } from './types';

export type RawStats = Partial<Record<StatKey, number>>;

const statsKey = (recapId: string) => `recap:stats:${recapId}`;
const nicknameKey = (recapId: string) => `recap:nickname:${recapId}`;

export function savedStats(recapId: string): RawStats | undefined {
  try {
    return JSON.parse(read(statsKey(recapId)) ?? 'null') as RawStats | null ?? undefined;
  } catch {
    return undefined;
  }
}
/** json: the stats, as JSON. */
export const saveStats = (recapId: string, json: string) => write(statsKey(recapId), json);

export const savedNickname = (recapId: string) => Number(read(nicknameKey(recapId))) || 0;
export const saveNickname = (recapId: string, index: number) => write(nicknameKey(recapId), String(index));
