// Pure helpers for /admin/activations (M7), tested on their own.
import type { ActivationStat, Stage } from '../../types';

/** A row of the table: the traffic (M4) next to what the place gives and when it's open (M1). */
export type ActivationRow = ActivationStat & { tokensEach: number | null; opensAt: string | null; closesAt: string | null; active: boolean };

export function toRows(stats: ActivationStat[], places: Stage[]): ActivationRow[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  return stats.map((s) => {
    const place = byId.get(s.placeId);
    return {
      ...s,
      tokensEach: place?.tokens ?? null,
      opensAt: place?.opensAt ?? null,
      closesAt: place?.closesAt ?? null,
      active: place?.active !== false,
    };
  });
}

/** "20:00–02:00", or "All day" when the place has no hours. One side only: "from 20:00", "until 02:00". */
export function hoursLabel(opensAt: string | null, closesAt: string | null): string {
  if (opensAt && closesAt) return `${opensAt}–${closesAt}`;
  if (opensAt) return `from ${opensAt}`;
  if (closesAt) return `until ${closesAt}`;
  return 'All day';
}

/** The busiest hour, for scaling the bars; hidden hours (null) don't count. */
export function busiestHour(byHour: (number | null)[]): number {
  return byHour.reduce<number>((m, v) => (v != null && v > m ? v : m), 0);
}

/** True when no row has a single published number: the page says "No check-ins yet" instead of a table of dashes. */
export function nothingYet(rows: ActivationStat[]): boolean {
  return rows.every((r) => r.checkins == null && r.byHour.every((v) => v == null));
}

const cell = (v: string | number | null) => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * The CSV for sponsors: one line per activation, its numbers and its check-ins per hour. Only what the page shows,
 * anonymity threshold included (an empty cell = fewer than 10 fans): no wallet, no email, nothing about a fan.
 */
export function sponsorCsv(rows: ActivationRow[]): string {
  const hours = Array.from({ length: 24 }, (_, h) => `h${String(h).padStart(2, '0')}`);
  const header = ['activation', 'sponsor', 'tokens_each', 'hours', 'checkins', 'unique_fans', 'tokens_given', ...hours];
  const lines = rows.map((r) => [
    r.name, r.sponsor, r.tokensEach, hoursLabel(r.opensAt, r.closesAt), r.checkins, r.wallets, r.tokens, ...r.byHour,
  ].map(cell).join(','));
  return [header.join(','), ...lines].join('\n') + '\n';
}
