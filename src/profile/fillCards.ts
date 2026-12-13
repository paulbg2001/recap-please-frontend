// The festival ID of recaps made before their cards were saved: the one the story shows when such a recap is opened.
import { ApiError, getLineup, getRecap, getStages } from '../api';
import { computeRecap } from '../recap-v2/compute';
import { cardOf } from '../recap-v2/compute/festivalId';
import { savedNickname, savedStats } from '../recap-v2/saved';
import { cardIn, loadHistory, recordCard } from './history';

/** Rejects like api.ts does. A recap the backend doesn't have any more stays without a card. */
export async function fillCards(profile: string, isCurrent: () => boolean): Promise<void> {
  const missing = loadHistory(profile).filter((r) => !r.card);
  if (!missing.length) return;
  const [stages, lineup] = await Promise.all([getStages(), getLineup()]);
  for (const { recapId } of missing) {
    const recap = await getRecap(recapId).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    });
    if (!isCurrent()) return;
    if (!recap || cardIn(profile, recapId)) continue;
    const { festivalId, rawStats } = computeRecap({ recap, items: [], stages, lineup, savedStats: savedStats(recapId) });
    if (festivalId) recordCard(profile, recapId, cardOf(festivalId, savedNickname(recapId), rawStats));
  }
}
