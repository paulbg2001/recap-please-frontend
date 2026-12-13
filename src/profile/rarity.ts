// Which of the fan's Persona cards is the rarest, by how common each persona is among real recaps (GET /api/stats/personas).
import type { PersonaStats, RecapSnapshot } from '../types';

/** percent: null when fewer than 10 recaps have this persona, so the backend hides the number. */
export type RarestCard = { card: RecapSnapshot; percent: number | null };

/** null when nobody can tell: no cards, not enough recaps, or several cards whose numbers are hidden. */
export function rarestCard(history: RecapSnapshot[], stats: PersonaStats | null): RarestCard | null {
  if (!stats?.personas) return null;
  const percents = new Map(stats.personas.map((p) => [p.key, p.percent]));
  // The newest card of each persona, newest first, so that it also wins a tie
  const owned = new Map<string, RarestCard>();
  for (const card of [...history].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt))) {
    const percent = percents.get(card.persona.key);
    if (percent === undefined) return null;
    if (!owned.has(card.persona.key)) owned.set(card.persona.key, { card, percent });
  }
  const cards = [...owned.values()];
  // Hidden means under 10 recaps, so rarer than any card with a number. Two hidden ones can't be told apart
  const hidden = cards.filter((c) => c.percent === null);
  if (hidden.length) return hidden.length === 1 ? hidden[0] : null;
  return cards.sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))[0] ?? null;
}

/** The festival ID that ranks highest among all fans, the newest on a tie. null until every card has its rank: one without could be rarer. */
export function topRanked(history: RecapSnapshot[]): RecapSnapshot | null {
  const ranked = history.flatMap((recap) => (recap.card?.rank ? [{ recap, top: recap.card.rank.topPercent }] : []));
  if (!ranked.length || ranked.length < history.length) return null;
  return ranked.sort((a, b) => a.top - b.top || b.recap.earnedAt.localeCompare(a.recap.earnedAt))[0].recap;
}

export function rarityLine(percent: number | null): string {
  if (percent === null) return 'Fewer than 10 recaps have it.';
  return percent === 0 ? 'Under 1% of recaps have it.' : `${percent}% of recaps have it.`;
}
