// from prototype: .s-final, .poster, enter.final
import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { sendEvent, uploadRecapImage } from '../../api';
import { caption, photoSrc, posterFacts } from '../../share/posterFacts';
import { shareStory } from '../../share/share';
import { ShareSheet } from '../../share/ShareSheet';
import { storyImage, type StoryImage } from '../../share/storyImage';
import type { SlideProps } from '../../types';
import { Button } from '../../ui/Button';
import { confetti } from '../../ui/confetti';
import { Display } from '../../ui/Display';
import { toast } from '../../ui/toastStore';
import { STORY_RESTART } from '../tapToNavigate';
import { tiltHandlers } from '../tilt';
import './Final.css';

/** Recaps whose image the backend already has (or is receiving). */
const uploaded = new Set<string>();

function uploadOnce(recapId: string, png: Blob) {
  if (uploaded.has(recapId)) return;
  uploaded.add(recapId);
  // only feeds the link preview (A6): a failure stays quiet and the next tap tries again
  uploadRecapImage(recapId, png).catch(() => uploaded.delete(recapId));
}

/** Confetti at a point given in viewport coordinates. */
function burst(clientX: number, clientY: number, n: number) {
  const frame = document.querySelector('[data-app-frame]')?.getBoundingClientRect();
  if (frame) confetti(clientX - frame.left, clientY - frame.top, n);
}

export function Final({ recap, shots, active }: SlideProps) {
  const [image, setImage] = useState<StoryImage | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState<{ copied: boolean } | null>(null);
  const facts = posterFacts(recap);
  const text = caption(recap);
  const closeSheet = useCallback(() => setSheet(null), []);

  // drawn now, not on tap: iOS only allows the share sheet right inside the tap
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    storyImage(recap, shots).then(
      (built) => { if (!cancelled) setImage(built); },
      () => { if (!cancelled) setFailed(true); },
    );
    return () => {
      cancelled = true;
    };
  }, [active, recap, shots, attempt]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => {
      const r = document.querySelector('.poster')?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height * .3, 220);
    }, 350);
    return () => clearTimeout(timer);
  }, [active]);

  async function share() {
    if (failed) {
      setFailed(false);
      return setAttempt((n) => n + 1);
    }
    if (!image) return;
    const sharing = shareStory(image.file, text);
    // without the fan's photos (demo, someone else's link) it must not replace the owner's image
    if (shots.length) uploadOnce(recap.id, image.file);
    const { outcome, copied } = await sharing;
    if (outcome === 'fallback') return setSheet({ copied });
    if (outcome === 'cancelled') return;
    toast(copied ? 'Caption copied. Paste it on your story.' : 'Shared. Go show them.');
    void sendEvent(recap.id, 'SHARE');
  }

  const replay = (e: MouseEvent) => e.currentTarget.dispatchEvent(new CustomEvent(STORY_RESTART, { bubbles: true }));

  return (
    <div className="s-final">
      <div
        className="poster"
        role="img"
        aria-label={`Replay, please! ${facts.map((f) => `${f.value} ${f.label}`).join(', ')}. ${recap.persona.name}.`}
        data-interactive
        onClick={(e) => burst(e.clientX, e.clientY, 90)}
        {...tiltHandlers}
      >
        <Display className="p-title">Replay,<br />Please!</Display>
        <div className="p-year">{recap.festival.name} {recap.festival.year} · Costinești</div>
        <div className="p-strip">
          {[0, 1, 2].map((i) => {
            const src = photoSrc(shots[i]);
            return <i key={i} style={src ? { background: `url("${src}") center / cover` } : undefined} />;
          })}
        </div>
        <div className="p-grid">
          {facts.map((f) => <div key={f.label}><b>{f.value}</b>{f.label}</div>)}
        </div>
        <div className="p-foot"><span>{recap.persona.name}</span><span>recap.please</span></div>
      </div>
      <div className="final-actions">
        <Button interactive onClick={share} disabled={!image && !failed}>
          {failed ? 'Try again' : image ? 'Share to story' : 'Preparing…'}
        </Button>
        <Button interactive variant="glass" onClick={replay}>Replay</Button>
      </div>
      {sheet && image && <ShareSheet imageUrl={image.url} caption={text} copied={sheet.copied} onClose={closeSheet} />}
    </div>
  );
}
