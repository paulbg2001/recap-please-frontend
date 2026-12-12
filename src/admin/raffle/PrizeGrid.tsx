// The prizes as cards, in the order they are drawn. Drag a card to reorder (the arrows do the same, for keyboards
// and touch screens); a click opens it in the form.
import { useState } from 'react';
import type { AdminPrize } from '../../types';

type Props = {
  prizes: AdminPrize[];
  selected: number | null;
  /** Off while a form has unsaved changes or a save is running. */
  canReorder: boolean;
  onOpen: (prize: AdminPrize) => void;
  onMove: (from: number, to: number) => void;
};

export function PrizeGrid({ prizes, selected, canReorder, onOpen, onMove }: Props) {
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  return (
    <ol className="raffle-prizes">
      {prizes.map((p, i) => (
        <li key={p.id}
          className={`raffle-prize ${p.id === selected ? 'selected' : ''} ${!p.active ? 'inactive' : ''} ${over === i && dragged !== i ? 'drop' : ''}`}
          draggable={canReorder}
          onDragStart={(e) => { setDragged(i); e.dataTransfer.effectAllowed = 'move'; }}
          onDragOver={(e) => { if (dragged == null) return; e.preventDefault(); setOver(i); }}
          onDragLeave={() => setOver((o) => (o === i ? null : o))}
          onDrop={(e) => { e.preventDefault(); if (dragged != null) onMove(dragged, i); setDragged(null); setOver(null); }}
          onDragEnd={() => { setDragged(null); setOver(null); }}>
          <button type="button" className="raffle-prize-open" onClick={() => onOpen(p)} aria-label={`Edit ${p.name}`}>
            <span className="raffle-prize-img">{p.imageUrl ? <img src={p.imageUrl} alt="" /> : <span aria-hidden="true">🎁</span>}</span>
            <span className="raffle-prize-rank">#{i + 1}</span>
            <span className="raffle-prize-qty">× {p.quantity}</span>
            <span className="raffle-prize-name">{p.name}</span>
            <span className="raffle-prize-sponsor">{p.sponsor ?? ' '}{!p.active && <span className="admin-pill ml-2">hidden</span>}</span>
          </button>
          {canReorder && prizes.length > 1 && (
            <span className="raffle-prize-move">
              <button type="button" className="admin-icon-btn" disabled={i === 0} aria-label={`Draw ${p.name} earlier`} onClick={() => onMove(i, i - 1)}>←</button>
              <button type="button" className="admin-icon-btn" disabled={i === prizes.length - 1} aria-label={`Draw ${p.name} later`} onClick={() => onMove(i, i + 1)}>→</button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
