import { describe, expect, it } from 'vitest';
import type { ActivationStat, Stage } from '../../types';
import { busiestHour, hoursLabel, nothingYet, sponsorCsv, toRows } from './activations';

const hidden = Array<number | null>(24).fill(null);
const wheel: ActivationStat = {
  placeId: 7, name: 'Ferris wheel', sponsor: 'Acme, Inc.', checkins: 120, wallets: 90, tokens: 3600,
  byHour: hidden.map((_, h) => (h === 21 ? 40 : h === 22 ? 80 : null)),
};
const booth: ActivationStat = { placeId: 8, name: 'Photo booth', sponsor: null, checkins: null, wallets: null, tokens: null, byHour: hidden };
const places = [
  { id: 7, name: 'Ferris wheel', type: 'ACTIVITY', lat: 0, lng: 0, radiusMeters: 30, tokens: 30, opensAt: '20:00', closesAt: '02:00', active: true },
] as Stage[];

describe('activations', () => {
  it('joins the traffic with what the place gives and when', () => {
    const [a, b] = toRows([wheel, booth], places);
    expect(a).toMatchObject({ tokensEach: 30, opensAt: '20:00', closesAt: '02:00', active: true });
    expect(b).toMatchObject({ tokensEach: null, opensAt: null, active: true });
  });

  it('says the hours plainly', () => {
    expect(hoursLabel('20:00', '02:00')).toBe('20:00–02:00');
    expect(hoursLabel('20:00', null)).toBe('from 20:00');
    expect(hoursLabel(null, '02:00')).toBe('until 02:00');
    expect(hoursLabel(null, null)).toBe('All day');
  });

  it('scales the bars on the busiest published hour', () => {
    expect(busiestHour(wheel.byHour)).toBe(80);
    expect(busiestHour(hidden)).toBe(0);
  });

  it('knows when there is nothing to show yet', () => {
    expect(nothingYet([booth])).toBe(true);
    expect(nothingYet([booth, wheel])).toBe(false);
    expect(nothingYet([])).toBe(true);
  });

  it('exports for sponsors without anything about a fan, hidden numbers left empty', () => {
    const csv = sponsorCsv(toRows([wheel, booth], places)).trim().split('\n');
    expect(csv[0].split(',')).toHaveLength(7 + 24);
    expect(csv[0]).toMatch(/^activation,sponsor,tokens_each,hours,checkins,unique_fans,tokens_given,h00,/);
    expect(csv[1]).toMatch(/^Ferris wheel,"Acme, Inc\.",30,20:00–02:00,120,90,3600,/);
    expect(csv[1].split(',').slice(-3, -1)).toEqual(['40', '80']);
    expect(csv[2]).toBe('Photo booth,,,All day,,,' + ','.repeat(24));
  });
});
