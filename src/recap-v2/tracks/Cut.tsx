// Track 11: the keepers, cut on the beat. The preview uses the pictures; the export plays the fan's own videos.
import { useEffect, useRef, useState } from 'react';
import { shareStory } from '../../share/share';
import { download } from '../components/copy';
import { NeedsClips, Picture } from '../components/parts';
import { canExportCut, CUT_SECONDS, exportCut, SLICE_SECONDS } from '../export/supercut';
import { useStory, type WidgetProps } from '../story';

const MIN_CLIPS = 2;

type Export = { state: 'idle' } | { state: 'working'; left: number } | { state: 'ready'; file: File } | { state: 'failed' } | { state: 'done'; text: string };

function shuffled<T>(items: T[]): T[] {
  const all = [...items];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/** New keepers start a new cut. */
export function CutWidget({ active }: WidgetProps) {
  const { keepers } = useStory();
  if (!keepers.length) return <NeedsClips title="Nothing to cut here" />;
  return <Cut key={keepers.join()} active={active} />;
}

function Cut({ active }: WidgetProps) {
  const { data, keepers, thumb, files } = useStory();
  const [cut, setCut] = useState(keepers);
  const [elapsed, setElapsed] = useState(0);
  const [made, setMade] = useState<Export>({ state: 'idle' });
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    // Ten steps per cut: enough for the bar and the clock
    const timer = setInterval(() => setElapsed((performance.now() - start) / 1000), SLICE_SECONDS * 100);
    return () => {
      clearInterval(timer);
      setElapsed(0);
    };
  }, [active]);

  useEffect(() => () => stop.current?.abort(), []);

  const change = (next: string[]) => {
    stop.current?.abort();
    setCut(next);
    setMade({ state: 'idle' });
  };
  const toggle = (id: string) => {
    if (!cut.includes(id)) change([...cut, id]);
    else if (cut.length > MIN_CLIPS) change(cut.filter((x) => x !== id));
  };

  async function make() {
    const controller = new AbortController();
    stop.current = controller;
    setMade({ state: 'working', left: CUT_SECONDS });
    try {
      const clips = cut.map((id) => ({ id, label: thumb(id)?.label ?? '', src: thumb(id)?.src ?? null, file: files.get(id) }));
      const file = await exportCut(clips, (second) => setMade({ state: 'working', left: CUT_SECONDS - second }), controller.signal);
      setMade({ state: 'ready', file });
    } catch {
      if (!controller.signal.aborted) setMade({ state: 'failed' });
    }
  }

  // A second tap: phones open the share sheet only right inside one
  async function share(file: File) {
    const { outcome } = await shareStory(file, `My ${data.festival.name} ${data.festival.year} in 15 seconds. #RecapPlease`);
    if (outcome === 'cancelled') return;
    if (outcome === 'fallback') download(file);
    setMade({ state: 'done', text: outcome === 'fallback' ? 'Video saved ✓' : 'Shared ✓' });
  }

  const shown = cut[Math.floor(elapsed / SLICE_SECONDS) % cut.length];
  const second = Math.floor(elapsed) % CUT_SECONDS;

  return (
    <div className="v-cut">
      <div className="v-player">
        <div className="v-frames">
          {cut.map((id) => <Picture key={id} src={thumb(id)?.src} className={id === shown ? 'v-on' : ''} />)}
        </div>
        <div className="v-ptop"><span>REC</span><span>00:{String(second).padStart(2, '0')} / 00:{CUT_SECONDS}</span></div>
        <div className="v-pcap">{thumb(shown)?.label}</div>
        <div className="v-pbar"><i style={{ width: `${((elapsed % CUT_SECONDS) / CUT_SECONDS) * 100}%` }} /></div>
      </div>
      <div className="v-strip" role="group" aria-label="Clips in your cut">
        {data.swipeCandidates.map((id) => (
          <button key={id} type="button" aria-pressed={cut.includes(id)} aria-label={thumb(id)?.label} onClick={() => toggle(id)}>
            <Picture src={thumb(id)?.src} />
          </button>
        ))}
      </div>
      <div className="v-cacts">
        <button type="button" className="v-pill" onClick={() => change(shuffled(cut))}>Shuffle</button>
        {canExportCut() && (
          <button
            type="button" className="v-pill v-main" disabled={made.state === 'working'} aria-live="polite"
            onClick={() => void (made.state === 'ready' ? share(made.file) : make())}
          >
            {made.state === 'working' ? `Recording… ${made.left}s`
              : made.state === 'ready' ? 'Ready. Share it'
                : made.state === 'failed' ? 'Try again'
                  : made.state === 'done' ? made.text : 'Export to story'}
          </button>
        )}
      </div>
    </div>
  );
}
