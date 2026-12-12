import { describe, expect, it } from 'vitest';
import type { CheckinResult, Stage, Wallet } from '../types';
import { byDistance, distanceLabel, doneToday, isEmail, isOpen, oneIn, resultMessage, tokenPlaces } from './rules';
import { newWalletId } from './wallet';

const place = (id: number, extra: Partial<Stage> = {}): Stage =>
  ({ id, name: `Stop ${id}`, type: 'ACTIVITY', lat: 44, lng: 28.6, radiusMeters: 30, tokens: 30, ...extra });
const wallet = (at: string): Wallet =>
  ({ id: 'abcdefghij12', total: 30, items: [{ placeId: 1, place: 'Stop 1', tokens: 30, at, night: 1 }], raffle: { entered: false } });

describe('tokens', () => {
  it('makes wallet ids of 12 letters and digits', () => {
    expect(newWalletId()).toMatch(/^[A-Za-z0-9]{12}$/);
  });

  it('keeps only the places that give tokens', () => {
    const places = [place(1), place(2, { type: 'STAGE' }), place(3, { tokens: 0 }), place(4, { active: false }), place(5, { type: 'SPONSOR_ZONE' })];
    expect(tokenPlaces(places).map((p) => p.id)).toEqual([1, 5]);
  });

  it('counts a day from noon to noon', () => {
    expect(doneToday(wallet('2026-07-08T23:00:00'), 1, new Date(2026, 6, 9, 2, 0))).toBe(true);
    expect(doneToday(wallet('2026-07-08T23:00:00'), 1, new Date(2026, 6, 9, 13, 0))).toBe(false);
  });

  it('knows hours over midnight', () => {
    const night = { opensAt: '20:00', closesAt: '02:00' };
    expect(isOpen(night, new Date(2026, 6, 9, 1, 0))).toBe(true);
    expect(isOpen(night, new Date(2026, 6, 9, 3, 0))).toBe(false);
  });

  it('puts the nearest stop first', () => {
    const places = [place(1, { lat: 44.01 }), place(2)];
    expect(byDistance(places, { lat: 44, lng: 28.6 }).map((p) => p.id)).toEqual([2, 1]);
    expect(distanceLabel(120.4)).toBe('120 m away');
  });

  it('gives odds that improve with more tokens', () => {
    expect(oneIn(30, 1230, false)).toBe(42);
    expect(oneIn(60, 1260, true)).toBe(21);
    expect(oneIn(0, 100, false)).toBeNull();
    expect(oneIn(10, 0, false)).toBe(1);
  });

  it('checks an email before sending it', () => {
    expect(isEmail(' andrei@gmail.com ')).toBe(true);
    expect(isEmail('andrei@gmail')).toBe(false);
  });

  it('says how far the fan is', () => {
    const result = { status: 'TOO_FAR', tokens: 0, distanceMeters: 140 } as CheckinResult;
    expect(resultMessage(result, place(1))).toBe("You're 140 m from Stop 1. Get closer and try again.");
  });
});
