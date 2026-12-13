// Tracks 07, 10, 12, 13 and 14: the fan, their friends and everyone else.
import { useState, type CSSProperties, type FormEvent } from 'react';
import { formatClock, plural } from '../../lib/format';
import { copyText } from '../components/copy';
import { IdCard, Pick, Polaroid } from '../components/parts';
import { contactLinks } from '../../profile/handles';
import { MAX_FRIEND_NAME } from '../squad';
import { useStory, type WidgetProps } from '../story';

const SQUAD_PATHS = [
  'M20 120 C80 40 140 140 200 70 S270 40 285 30', 'M20 30 C90 60 120 20 200 70 S260 120 285 120', 'M150 140 C170 110 180 90 200 70',
];
const SQUAD_COLORS = ['#62ff3b', '#ff4fd8', '#f4f4ef'];
const MAX_NAME = 40;

export function SquadWidget() {
  const { data, demo, recapId, squad: added, addFriend, openToFriends, shared, pickClips } = useStory();
  const squad = [...data.squad ?? [], ...added];
  const [invite, setInvite] = useState('Invite your squad');
  return (
    <div className="v-sq v-glass">
      <svg viewBox="0 0 300 150" aria-hidden="true">
        {SQUAD_PATHS.map((d, i) => <path key={d} className="v-ln" d={d} stroke={SQUAD_COLORS[i]} />)}
        <circle cx="200" cy="70" r="7" fill="#62ff3b" />
        <circle cx="200" cy="70" r="16" fill="none" stroke="#62ff3b" opacity=".5" />
      </svg>
      <ul>
        {squad.map((mate, i) => (
          <li key={mate.name}>
            <i style={{ background: SQUAD_COLORS[(i + 1) % SQUAD_COLORS.length] }} />
            <b>{mate.name}</b>
            <span>
              {plural(mate.setsTogether, 'set')} together
              {mate.closestMeters != null && ` · ${mate.closestMeters} m apart${mate.note ? ` at ${mate.note}` : ''}`}
            </span>
          </li>
        ))}
      </ul>
      {addFriend && <AddFriend onAdd={addFriend} />}
      {shared ? <button type="button" className="v-pill v-main" onClick={pickClips}>Make yours, then trade links</button> : (
        <button
          type="button" className="v-pill v-main"
          onClick={async () => {
            const link = demo ? '' : ` ${location.origin}/r/${recapId}`;
            const copied = await copyText(`Add me to your Beach, Please! squad and let's see where we crossed paths.${link} #RecapPlease`);
            // The friend can only open a recap its owner has shared
            if (copied) openToFriends();
            setInvite(copied ? 'Invite copied ✓' : 'Copy blocked here');
          }}
        >
          {invite}
        </button>
      )}
      {addFriend && <small>Your invite has a link to this recap: whoever gets it can open it.</small>}
    </div>
  );
}

function AddFriend({ onAdd }: { onAdd: (name: string, link: string) => Promise<string | null> }) {
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [state, setState] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state.busy) return;
    setState({ busy: true, text: '' });
    const problem = await onAdd(name, link);
    setState({ busy: false, text: problem ?? `${name.trim()} is in.` });
    if (problem) return;
    setName('');
    setLink('');
  }

  return (
    <form className="v-own v-add" onSubmit={submit}>
      <input type="text" maxLength={MAX_FRIEND_NAME} value={name} onChange={(e) => setName(e.target.value)} placeholder="Friend" aria-label="Friend's name" autoComplete="off" />
      <input type="text" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Their recap link" aria-label="Their recap link" autoComplete="off" inputMode="url" />
      <button type="submit" disabled={state.busy || !name.trim() || !link.trim()}>Add</button>
      <div aria-live="polite">{state.text}</div>
    </form>
  );
}

export function RememberWidget() {
  const { data: { rememberThis: clip }, thumb, setRemembered } = useStory();
  const [answer, setAnswer] = useState<string | null>(null);
  if (!clip) return null;
  return (
    <div className="v-mem">
      <Polaroid thumb={thumb(clip.clipId)} label={`${formatClock(clip.t)} · ${clip.stage} · ${clip.artist}`} className="v-big1" />
      <Pick
        two
        label="Remember this one?"
        options={[{ value: 'yes', text: 'Yes, obviously' }, { value: 'wait', text: 'Wait… I was there?!' }]}
        value={answer}
        reply={answer === 'yes' ? 'Respect.' : answer === 'wait' ? 'Now you know. Added to your Replay playlist.' : ''}
        onPick={(value) => { setAnswer(value); setRemembered(value === 'wait'); }}
      />
    </div>
  );
}

export function TwinWidget() {
  const { data: { twin, closestFan }, demo, wave, waves } = useStory();
  const fan = twin ?? closestFan;
  const [answer, setAnswer] = useState<string | null>(fan?.waved ? 'hi' : null);
  const [failed, setFailed] = useState(false);
  const isOver = answer === 'hi' && !failed;

  async function choose(value: string) {
    if (isOver) return;   // a wave can't be taken back
    setAnswer(value);
    setFailed(false);
    if (value === 'hi') await wave?.().catch(() => setFailed(true));
  }

  const reply = failed ? "That didn't get through. Try again later."
    : answer === 'hi' ? (fan?.connected || fan?.wavedBack ? 'You both waved. Same festival, same vibe.' : "Wave sent. If they wave back, you both see each other's Instagram or TikTok.")
      : answer === 'nah' ? 'Mystery kept.' : fan?.wavedBack ? 'They waved at you! Wave back to swap Instagram or TikTok.' : '';
  const links = contactLinks(fan?.contact);
  return (
    <div className="v-tw">
      <div className="v-twc v-glass">
        <div className="v-av">YOU</div>
        <div className="v-m"><strong>{fan ? `${Math.round(fan.overlap * 100)}%` : '?'}</strong><span>{fan ? 'same sets' : 'no match yet'}</span></div>
        <div className="v-av v-alt">{fan?.anonId ?? '#?'}</div>
      </div>
      {fan && (demo || wave) && <Pick
        two
        label="Your festival twin"
        options={[{ value: 'hi', text: 'Wave hi' }, { value: 'nah', text: 'Keep it a mystery' }]}
        value={answer}
        reply={reply}
        onPick={(value) => void choose(value)}
      />}
      {fan?.connected && (links.length
        ? <div className="v-twl">{links.map((l) => <a key={l.app} className="v-pill" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}</div>
        : <small>Connected. They haven't added Instagram or TikTok yet.</small>)}
      {waves > 0 && !fan?.wavedBack && <small>{plural(waves, 'fan')} waved at you. Answer them in My Profile.</small>}
    </div>
  );
}

export function IdWidget({ active }: WidgetProps) {
  const { data: { festivalId, festival }, nickname, reroll } = useStory();
  if (!festivalId) return null;
  return (
    <div className="v-fidw">
      <div className="v-rc" key={nickname}>
        <div className="v-rtop"><span>FESTIVAL ID</span><span>BP {festival.year}</span></div>
        <IdCard id={festivalId} year={festival.year} full={active} />
      </div>
      {festivalId.nicknames.length > 1 && <button type="button" className="v-pill v-reroll" onClick={reroll}>↻ Reroll nickname</button>}
    </div>
  );
}

export function VoteWidget({ active }: WidgetProps) {
  const { data: { voteOptions }, vote, sendVote } = useStory();
  const [name, setName] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
  const done = vote !== null;
  const isWriteIn = done && !voteOptions.some((o) => o.name === vote);
  const locked = done || state === 'sending';

  async function send(artist: string) {
    if (locked || !artist) return;
    setState('sending');
    try {
      await sendVote(artist);
      setState('idle');
    } catch {
      setState('failed');
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void send(name.trim().slice(0, MAX_NAME));
  }

  const fill = (percent: number): CSSProperties => ({ width: `${done && active ? percent : 0}%` });
  const reply = state === 'failed' ? "That didn't get through. Try again."
    : !done ? '' : isWriteIn ? 'Write-in counted.' : 'Vote in.';
  return (
    <div className={`v-vote v-glass ${done ? 'v-done' : ''}`} role="group" aria-label="Vote for next year">
      <small>YOUR VOTE · 1 PICK</small>
      {voteOptions.map((o) => (
        <button key={o.name} type="button" disabled={locked} aria-pressed={vote === o.name} onClick={() => send(o.name)}>
          {o.percent !== undefined && <span className="v-fill" style={fill(o.percent)} />}
          <b>{o.name}</b>
          {o.percent !== undefined && <em>{o.percent}%</em>}
        </button>
      ))}
      {isWriteIn && <button type="button" disabled className="v-mine" aria-pressed><span className="v-fill" /><b>{vote}</b><em>your pick</em></button>}
      {!done && (
        <form className="v-own" onSubmit={submit}>
          <input
            type="text" maxLength={MAX_NAME} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" enterKeyHint="send"
            placeholder={voteOptions.length ? 'Someone else? Type a name' : 'Type a name'} aria-label="Your own pick"
          />
          <button type="submit" disabled={locked || !name.trim()}>Vote</button>
        </form>
      )}
      <div className="v-called" aria-live="polite">{reply}</div>
    </div>
  );
}
