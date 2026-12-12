// Squad Sync without a friends list: the fan adds a friend by the link that friend sent them. Kept on this phone only.
import { useState } from 'react';
import { ApiError, getRecap } from '../api';
import { read, write } from '../profile/localStore';
import type { Recap } from '../types';
import type { SquadMate } from './types';

type Friend = { name: string; recapId: string; sets: number[] };
const MAX_FRIENDS = 5;
export const MAX_FRIEND_NAME = 20;

/** From a link (/r/… or /recap/…), a whole message with one in it, or the bare code. */
export function recapIdIn(text: string): string | null {
  return /\/(?:recap|r)\/([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? /^\s*([a-z0-9]{8})\s*$/.exec(text)?.[1] ?? null;
}

export function setsTogether(mine: Recap, sets: number[]): number {
  return mine.concerts.filter((c) => sets.includes(c.slot.id)).length;
}

function load(key: string): Friend[] {
  try {
    const saved: unknown = JSON.parse(read(key) ?? '[]');
    return Array.isArray(saved) ? saved as Friend[] : [];
  } catch {
    return [];
  }
}

/** add: what went wrong, or null when the friend is in. */
export function useSquad(recap: Recap): { squad: SquadMate[]; add: (name: string, link: string) => Promise<string | null> } {
  const key = `recap:squad:${recap.id}`;
  const [friends, setFriends] = useState(() => load(key));

  async function add(name: string, link: string): Promise<string | null> {
    const id = recapIdIn(link);
    if (!id) return "That's not a recap link.";
    if (id === recap.id) return "That's your own recap.";
    if (friends.length >= MAX_FRIENDS && !friends.some((f) => f.recapId === id)) return `Your squad is full: ${MAX_FRIENDS} friends.`;
    try {
      const theirs = await getRecap(id);
      const friend = { name: name.trim().slice(0, MAX_FRIEND_NAME), recapId: id, sets: theirs.concerts.map((c) => c.slot.id) };
      const next = [...friends.filter((f) => f.recapId !== id), friend];
      setFriends(next);
      write(key, JSON.stringify(next));
      return null;
    } catch (e) {
      return e instanceof ApiError && e.status === 404 ? "That recap isn't shared. Ask for a new invite." : "Couldn't open it. Try again.";
    }
  }

  return {
    squad: friends.map((f) => ({ name: f.name, setsTogether: setsTogether(recap, f.sets) })).sort((a, b) => b.setsTogether - a.setsTogether),
    add,
  };
}
