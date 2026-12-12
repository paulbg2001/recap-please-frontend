// Track 05: keep or skip. The keepers go into the Replay card and the 15-second cut.
import { useState, type PointerEvent } from 'react';
import { plural } from '../../lib/format';
import { buzz } from '../../ui/buzz';
import { NeedsClips, Picture } from '../components/parts';
import { clipLength } from '../components/text';
import { useStory } from '../story';

/** A drag shorter than this springs back. */
const DECIDE_PX = 80;
/** With fewer keepers than this, the first picks stay. */
const MIN_KEEPERS = 2;

export function SwipeWidget() {
  const { data, thumb, setKeepers } = useStory();
  const order = data.swipeCandidates;
  const [choices, setChoices] = useState<boolean[]>([]);
  const [drag, setDrag] = useState<{ x: number; dx: number } | null>(null);
  const current = choices.length;
  const kept = order.filter((_, i) => choices[i]);

  if (!order.length) return <NeedsClips title="Nothing to swipe here" />;

  function decide(keep: boolean) {
    if (current >= order.length) return;
    const next = [...choices, keep];
    const keepers = order.filter((_, i) => next[i]);
    setChoices(next);
    setDrag(null);
    if (keepers.length >= MIN_KEEPERS) setKeepers(keepers);
    buzz(keep ? 12 : 6);
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: e.clientX, dx: 0 });
  }
  const move = (e: PointerEvent) => setDrag((d) => d && { ...d, dx: e.clientX - d.x });
  function up() {
    if (drag && Math.abs(drag.dx) > DECIDE_PX) decide(drag.dx > 0);
    else setDrag(null);
  }

  function style(i: number) {
    if (i < current) {
      const side = choices[i] ? 1 : -1;
      return { transform: `translate(${side * 140}%, -10%) rotate(${side * 24}deg)`, opacity: 0, pointerEvents: 'none' as const };
    }
    if (i === current && drag) return { transform: `translateX(${drag.dx}px) rotate(${drag.dx / 14}deg)` };
    const depth = Math.min(i - current, 3);
    return { transform: `translateY(${depth * 9}px) scale(${1 - depth * .05})` };
  }

  return (
    <div className="v-sw">
      <div className="v-deck2">
        {order.map((id, i) => {
          const clip = thumb(id);
          const top = i === current;
          const dx = top ? drag?.dx ?? 0 : 0;
          return (
            <div
              key={id}
              className={`v-sv ${top && drag ? 'v-drag' : ''}`}
              style={{ ...style(i), zIndex: order.length - i }}
              aria-hidden={!top}
              {...(top && { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: () => setDrag(null) })}
            >
              <Picture src={clip?.src} />
              {!!clip?.seconds && <b className="v-dur">{clipLength(clip.seconds)}</b>}
              {clip?.video && <div className="v-pl0" />}
              <span>{clip?.label}</span>
              <em className="v-k" style={{ opacity: Math.max(0, dx / 90) }}>KEEP</em>
              <em className="v-s" style={{ opacity: Math.max(0, -dx / 90) }}>SKIP</em>
            </div>
          );
        })}
        {current >= order.length && (
          <div className="v-swdone">
            <b><span className="v-g">{kept.length}</span> {kept.length === 1 ? 'keeper' : 'keepers'}</b>
            <div className="v-swc">
              {kept.length >= MIN_KEEPERS ? "They're now in your Replay and your 15-second cut." : order.length < MIN_KEEPERS ? 'Pick more clips next time for a real deck.' : `Keep at least ${MIN_KEEPERS} to change your 15-second cut.`}
            </div>
            <button type="button" className="v-pill" onClick={() => setChoices([])}>Swipe again</button>
          </div>
        )}
      </div>
      <div className="v-swb">
        <button type="button" className="v-skip" aria-label="Skip clip" disabled={current >= order.length} onClick={() => decide(false)}>Skip</button>
        <div className="v-swc" aria-live="polite" aria-label={`${plural(kept.length, 'clip')} kept, ${current - kept.length} skipped`}>
          <b>{kept.length}</b> kept · <b>{current - kept.length}</b> skipped
        </div>
        <button type="button" className="v-keep" aria-label="Keep clip" disabled={current >= order.length} onClick={() => decide(true)}>Keep</button>
      </div>
    </div>
  );
}
