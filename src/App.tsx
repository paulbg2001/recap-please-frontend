// Routing and the flow state machine (C, task C3). Owned by C: others don't edit this file.
// For now the C1 flow: intro → prep → loading → a check screen. Intro and Prep are stand-ins until B1's screens land.
import { useEffect, useRef, useState } from 'react';
import { createRecap } from './api';
import type { PhotoPoint, Shot } from './types';
import { Loading } from './upload/Loading';
import { pickPhotos, PREP_LINE_MS, PREP_LINES, type Picking } from './upload/pickPhotos';
import { PrepFallback } from './upload/PrepFallback';
import { warmUpLarge } from './upload/readShot';
import { ShotsCheck } from './upload/ShotsCheck';
import { getLastReport } from './upload/timing';

type Screen = 'intro' | 'prep' | 'loading' | 'check';

export function App() {
  const [screen, setScreen] = useState<Screen>('intro');
  const [prepLine, setPrepLine] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [points, setPoints] = useState<PhotoPoint[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [sets, setSets] = useState<number | null>(null);
  const picking = useRef<Picking | null>(null);

  useEffect(() => {
    if (screen !== 'prep') return;
    const timer = setInterval(() => setPrepLine((i) => Math.min(i + 1, PREP_LINES.length - 1)), PREP_LINE_MS);
    return () => clearInterval(timer);
  }, [screen]);

  const startLoading = (picked: File[]) => {
    setFiles(picked);
    setPoints([]);
    setShots([]);
    setSets(null);
    setScreen('loading');
  };

  const onPick = () => {
    setPrepLine(0);
    setScreen('prep');   // before the picker opens, so it's already there when the picker closes
    const current = pickPhotos();
    picking.current = current;
    void current.files.then((picked) => {
      if (picking.current !== current) return;
      picking.current = null;
      if (picked) startLoading(picked);
      else setScreen('intro');
    });
  };

  const onRead = (read: PhotoPoint[], readShots: Shot[]) => {
    setPoints(read);
    setShots(readShots);
    // C3: POST /api/match and /api/recaps here; createRecap answers with mockRecap until then
    void createRecap({ photos: read, choices: {}, shareStats: true }).then((recap) => setSets(recap.concerts.length));
  };

  const onDemo = () => {
    startLoading([]);
    void createRecap({ photos: [], choices: {}, shareStats: true }).then((recap) => setSets(recap.concerts.length));
  };

  const onLoaded = () => {
    setScreen('check');
    void warmUpLarge(files, shots, (big) => setShots((all) => all.map((s) => (s.id === big.id ? big : s))));
  };

  return (
    <main className="relative mx-auto h-dvh max-w-[calc(100dvh*9/16)] overflow-hidden bg-bg [container-type:size]">
      {screen === 'intro' && (
        <section className="absolute inset-0 flex flex-col justify-end gap-[3cqh] px-[7cqw] pb-[9cqh]">
          <h1 className="display text-[26cqw] text-green [text-shadow:0_0_40px_#00ff0060]">Recap,<br />Please!</h1>
          <button type="button" className="h-[13cqw] rounded-full bg-green text-[3.6cqw] font-extrabold uppercase tracking-[.06em] text-black" onClick={onPick}>
            Drop your photos
          </button>
          <button type="button" className="text-[3.2cqw] font-bold text-mute underline" onClick={onDemo}>
            No photos handy? Try the demo
          </button>
        </section>
      )}
      {screen === 'prep' && (
        <PrepFallback message={PREP_LINES[prepLine]} progress={null} onCancel={() => picking.current?.cancel()} />
      )}
      {screen === 'loading' && <Loading files={files} sets={sets} onRead={onRead} onDone={onLoaded} />}
      {screen === 'check' && <ShotsCheck points={points} shots={shots} timing={getLastReport()} onRestart={() => setScreen('intro')} />}
    </main>
  );
}
