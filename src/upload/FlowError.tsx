// Human errors for the upload flow (C3): what went wrong and what to do, never a status code.
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';

export type FlowErrorKind = 'NO_CONCERTS' | 'NO_DATE' | 'NETWORK' | 'MISSING' | 'SESSION' | 'UNKNOWN';

const COPY: Record<FlowErrorKind, { title: [string, string]; text: string; action: string }> = {
  NO_CONCERTS: {
    title: ['Not at the', 'festival?'],
    text: "We couldn't place any of these at the festival. Pick photos and videos taken at Beach, Please!, straight from your gallery.",
    action: 'Pick other shots',
  },
  NO_DATE: {
    title: ['No date,', 'no story'],
    text: 'These have no date. Photos and videos sent through WhatsApp or saved from Instagram lose it. Pick the originals.',
    action: 'Pick the originals',
  },
  NETWORK: {
    title: ['Lost the', 'signal'],
    text: "Can't reach the festival right now. Try again.",
    action: 'Try again',
  },
  MISSING: {
    title: ['This recap', 'is gone'],
    text: "We can't find this recap. Make your own: pick your festival shots, it takes a few seconds.",
    action: 'Make mine',
  },
  SESSION: {
    title: ['Been a', 'long night'],
    text: 'Your session ended. Log in again and pick your photos once more.',
    action: 'Log in again',
  },
  UNKNOWN: {
    title: ['Something', 'broke'],
    text: 'Something went wrong on our side. Your photos and videos are still on your phone. Try again.',
    action: 'Try again',
  },
};

type FlowErrorProps = { kind: FlowErrorKind; onAction: () => void };

export function FlowError({ kind, onAction }: FlowErrorProps) {
  const copy = COPY[kind];
  return (
    <section className="absolute inset-0 z-[2] flex flex-col justify-end px-[7cqw] pb-[9cqh]" role="alert">
      <Kicker>Hold up</Kicker>
      <Display as="h2" className="mt-[2cqh] text-[17cqw] leading-[.95]">
        {copy.title[0]}<br /><span className="text-green">{copy.title[1]}</span>
      </Display>
      <p className="sub mt-[3cqh]">{copy.text}</p>
      <Button className="mt-[5cqh] w-full" onClick={onAction}>{copy.action}</Button>
    </section>
  );
}
