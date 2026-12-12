// from prototype: .s-sets, enter.sets, leave.sets, stickerDrag
import Matter from 'matter-js';
import { useEffect, useRef } from 'react';
import type { SlideProps } from '../../types';
import { buzz } from '../../ui/buzz';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { reducedMotion } from '../../ui/reducedMotion';
import { useCountUp } from '../../ui/useCountUp';
import './Sets.css';

const WALL = 200;
/** px per physics step; a faster throw would tunnel through the walls. */
const MAX_SPEED = 40;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Drops the pit's stickers and lets the finger throw them. Returns the full teardown. */
function startPit(pit: HTMLDivElement): () => void {
  const { Bodies, Body, Composite, Constraint, Engine, Events, Runner } = Matter;
  const W = pit.clientWidth;
  const H = pit.clientHeight;
  const top = pit.offsetTop; // room above the pit, up to the top of the screen
  const engine = Engine.create({ gravity: { y: 1.1 } });
  const wall = { isStatic: true };
  const tall = H + top + 2 * WALL;
  Composite.add(engine.world, [
    Bodies.rectangle(W / 2, H + WALL / 2, W * 2, WALL, wall),
    Bodies.rectangle(W / 2, -top - WALL / 2, W * 2, WALL, wall),
    Bodies.rectangle(-WALL / 2, (H - top) / 2, WALL, tall, wall),
    Bodies.rectangle(W + WALL / 2, (H - top) / 2, WALL, tall, wall),
  ]);

  const items = new Map<Element, { body: Matter.Body; w: number; h: number }>();
  const timers = [...pit.querySelectorAll<HTMLElement>('.sticker')].map((el, i) =>
    window.setTimeout(() => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const body = Bodies.rectangle(rand(w / 2, W - w / 2), -h / 2 - rand(0, Math.max(0, Math.min(200, top - h))), w, h,
        { chamfer: { radius: h / 2 }, restitution: .45, friction: .4, angle: rand(-.5, .5) });
      Body.setAngularVelocity(body, rand(-.08, .08));
      Composite.add(engine.world, body);
      items.set(el, { body, w, h });
    }, 500 + i * 110));

  Events.on(engine, 'beforeUpdate', () => {
    for (const { body } of items.values()) {
      const { x, y } = Body.getVelocity(body);
      const speed = Math.hypot(x, y);
      if (speed > MAX_SPEED) Body.setVelocity(body, { x: (x / speed) * MAX_SPEED, y: (y / speed) * MAX_SPEED });
    }
  });
  Events.on(engine, 'afterUpdate', () => {
    for (const [el, { body, w, h }] of items) {
      const style = (el as HTMLElement).style;
      style.visibility = 'visible';
      style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
    }
  });

  let drag: { id: number; constraint: Matter.Constraint; el: HTMLElement } | null = null;
  const local = (e: PointerEvent) => {
    const r = pit.getBoundingClientRect();
    return { x: clamp(e.clientX - r.left, 0, W), y: clamp(e.clientY - r.top, -top, H) };
  };
  const down = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('.sticker');
    const item = el && items.get(el);
    if (!el || !item || drag) return;
    pit.setPointerCapture(e.pointerId);
    const p = local(e);
    const constraint = Constraint.create({
      pointA: p,
      bodyB: item.body,
      pointB: { x: p.x - item.body.position.x, y: p.y - item.body.position.y },
      stiffness: .2,
      damping: .1,
      length: 0,
    });
    Composite.add(engine.world, constraint);
    drag = { id: e.pointerId, constraint, el };
    el.style.cursor = 'grabbing';
    buzz(8);
  };
  const move = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag.constraint.pointA = local(e);
  };
  const release = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return;
    Composite.remove(engine.world, drag.constraint);
    drag.el.style.cursor = '';
    drag = null;
  };
  pit.addEventListener('pointerdown', down);
  pit.addEventListener('pointermove', move);
  pit.addEventListener('pointerup', release);
  pit.addEventListener('pointercancel', release);

  const runner = Runner.run(Runner.create(), engine);

  return () => {
    timers.forEach(clearTimeout);
    pit.removeEventListener('pointerdown', down);
    pit.removeEventListener('pointermove', move);
    pit.removeEventListener('pointerup', release);
    pit.removeEventListener('pointercancel', release);
    Runner.stop(runner);
    Composite.clear(engine.world, false);
    Engine.clear(engine);
  };
}

export function Sets({ recap, active }: SlideProps) {
  const { concerts } = recap;
  const count = useCountUp(concerts.length, 1400);
  const pit = useRef<HTMLDivElement>(null);
  const still = reducedMotion(); // no physics: the stickers just sit there

  useEffect(() => {
    const el = pit.current;
    if (!active || !el || still) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    // sticker widths are measured, so Anton has to be there first
    void document.fonts.ready.then(() => {
      if (!cancelled) stop = startPit(el);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [active, still, concerts]);

  return (
    <div className="s-sets">
      <Kicker className="rise">You caught</Kicker>
      <Display className="big rise [--d:.15s]">
        <span className="text-green">{count}</span> {concerts.length === 1 ? 'set' : 'sets'}
      </Display>
      <p className="hint rise [--d:.4s]">Grab them. Throw them. They're yours.</p>
      <div ref={pit} className={`pit ${still ? 'still' : ''}`}>
        {concerts.map((c, i) => (
          <div key={i} className={`sticker t${i % 4}`} data-interactive={still ? undefined : true}>
            {c.slot.artist}
          </div>
        ))}
      </div>
    </div>
  );
}
