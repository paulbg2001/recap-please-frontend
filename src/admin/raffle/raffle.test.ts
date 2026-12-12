import { describe, expect, it } from 'vitest';
import type { AdminPrize } from '../../types';
import {
  drawBlocker, formatWhen, fromDateTimeInput, imageProblem, moveItem, parseSeed, prizeProblem, toDateTimeInput, toInput, unitsToDraw,
} from './raffle';

const prize = (id: number, active = true, quantity = 1): AdminPrize =>
  ({ id, name: `Prize ${id}`, description: null, sponsor: null, quantity, active, sort: id, imageUrl: null });

describe('raffle admin', () => {
  it('draws only when closed, with an active prize and someone entered', () => {
    expect(drawBlocker({ open: true, entrants: 5 }, [prize(1)])).toMatch(/Close/);
    expect(drawBlocker({ open: false, entrants: 5 }, [prize(1, false)])).toMatch(/prize/);
    expect(drawBlocker({ open: false, entrants: 0 }, [prize(1)])).toMatch(/Nobody/);
    expect(drawBlocker({ open: false, entrants: 5 }, [prize(1)])).toBeNull();
  });

  it('takes a seed a browser keeps exact, or none', () => {
    expect(parseSeed('')).toEqual({ seed: null });
    expect(parseSeed(' 42 ')).toEqual({ seed: 42 });
    expect(parseSeed('9007199254740991')).toEqual({ seed: 9007199254740991 });
    expect(parseSeed('9007199254740993')).toHaveProperty('error');
    expect(parseSeed('-3')).toHaveProperty('error');
    expect(parseSeed('1.5')).toHaveProperty('error');
  });

  it('checks a prize before saving', () => {
    const ok = { name: 'Phone', description: null, sponsor: null, quantity: 3, active: true };
    expect(prizeProblem(ok)).toBeNull();
    expect(prizeProblem({ ...ok, name: '  ' })).toMatch(/name/);
    expect(prizeProblem({ ...ok, quantity: 0 })).toMatch(/Quantity/);
    expect(prizeProblem({ ...ok, quantity: 1001 })).toMatch(/Quantity/);
    expect(prizeProblem({ ...ok, description: 'x'.repeat(501) })).toMatch(/description/);
    expect(toInput({ ...ok, name: ' Phone ', sponsor: ' ', description: ' Big ' })).toEqual({ ...ok, description: 'Big' });
  });

  it('takes PNG or JPEG images up to 2 MB', () => {
    expect(imageProblem({ type: 'image/png', size: 1000 })).toBeNull();
    expect(imageProblem({ type: 'image/gif', size: 1000 })).toMatch(/PNG/);
    expect(imageProblem({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).toMatch(/2 MB/);
  });

  it('moves a prize in the drawing order', () => {
    expect(moveItem([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
    expect(moveItem([1, 2, 3, 4], 3, 0)).toEqual([4, 1, 2, 3]);
    const same = [1, 2];
    expect(moveItem(same, 1, 5)).toBe(same);
  });

  it('keeps the closing time on the festival clock', () => {
    expect(toDateTimeInput('2026-07-12T23:59:00')).toBe('2026-07-12T23:59');
    expect(toDateTimeInput(null)).toBe('');
    expect(fromDateTimeInput('2026-07-12T23:59')).toBe('2026-07-12T23:59:00');
    expect(fromDateTimeInput('')).toBeNull();
    expect(formatWhen('2026-07-12T21:30:15.123')).toBe('12 Jul, 21:30');
  });

  it('counts one winner per unit of each active prize', () => {
    expect(unitsToDraw([prize(1, true, 3), prize(2, false, 5), prize(3, true, 1)])).toBe(4);
  });
});
