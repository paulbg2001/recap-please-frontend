// Work page without upload or backend: /dev/story or ?dev=story (&slide=N, 1-based), ?dev=intro, ?dev=prep.
import { useState } from 'react';
import { mockRecap, mockShots } from '../mockRecap';
import type { SlideProps } from '../types';
import { AppFrame } from '../ui/AppFrame';
import { Button } from '../ui/Button';
import { confetti } from '../ui/confetti';
import { Display } from '../ui/Display';
import { toast } from '../ui/toastStore';
import { useCountUp } from '../ui/useCountUp';
import { Intro } from './screens/Intro';
import { Prep } from './screens/Prep';
import { SLIDES } from './slides';
import { StoryPlayer, type SlideDef } from './StoryPlayer';

/** Manual test slide: "Tap right", the pulsing bar and an interactive button. */
function ManualTest({ recap }: SlideProps) {
  const sets = useCountUp(recap.concerts.length);
  return (
    <>
      <Display className="rise text-[18cqw]">Manual <span className="text-green">slide</span></Display>
      <Display className="text-[40cqw] text-green">{sets}</Display>
      <Button
        interactive
        onClick={(e) => {
          const frame = e.currentTarget.closest('[data-app-frame]')!.getBoundingClientRect();
          confetti(e.clientX - frame.left, e.clientY - frame.top, 80);
          toast('Confetti!');
        }}
      >
        Throw confetti
      </Button>
    </>
  );
}

// followed by a second copy of hours, so the manual slide isn't last and shows "Tap right"
const DEV_SLIDES: SlideDef[] = [...SLIDES, { key: 'manual-test', duration: 0, Component: ManualTest }, { ...SLIDES[0], key: 'hours-again' }];
const ARTISTS = [...new Set(mockRecap.concerts.map((c) => c.slot.artist))];

export function DevPage() {
  const params = new URLSearchParams(window.location.search);
  const screen = params.get('dev') ?? window.location.pathname.split('/')[2];
  const [shareStats, setShareStats] = useState(true);

  return (
    <AppFrame>
      {screen === 'intro' ? (
        <Intro
          artists={ARTISTS}
          onPick={() => toast('onPick')}
          onDemo={() => toast('onDemo')}
          shareStats={shareStats}
          onShareStatsChange={setShareStats}
          accountName={null}
          onLogin={() => toast('onLogin')}
          onLogout={() => toast('onLogout')}
          onPoints={() => toast('onPoints')}
        />
      ) : screen === 'prep' ? (
        <Prep message="Pick your best 20 festival shots…" progress={null} onCancel={() => toast('onCancel')} />
      ) : (
        <StoryPlayer slides={DEV_SLIDES} recap={mockRecap} shots={mockShots} initialSlide={Number(params.get('slide') ?? 1) - 1} />
      )}
    </AppFrame>
  );
}
