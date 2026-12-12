import { accountLabel } from '../account/accounts';
import { formatDate, formatDuration, plural } from '../lib/format';
import { PersonaCard } from '../story/PersonaCard';
import type { DemoAccount, PersonaStats } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';
import { Progress } from '../ui/Progress';
import { Tag } from '../ui/Tag';
import { Avatar } from './Avatar';
import type { RecapSnapshot } from './history';
import { rarestCard, rarityLine } from './rarity';
import { seasons, summarize } from './summary';
import './Profile.css';

export type Rarity = { status: 'loading' | 'failed' } | { status: 'ready'; stats: PersonaStats };

type ProfileViewProps = {
  /** null = guest. */
  account: DemoAccount | null;
  avatarUrl: string | null;
  history: RecapSnapshot[];
  rarity: Rarity;
  /** What went wrong with the last photo. */
  photoError: string | null;
  photoBusy: boolean;
  onChangePhoto: () => void;
  onRemovePhoto: () => void;
  onBack: () => void;
  onMakeRecap: () => void;
};

export function ProfileView({
  account, avatarUrl, history, rarity, photoError, photoBusy, onChangePhoto, onRemovePhoto, onBack, onMakeRecap,
}: ProfileViewProps) {
  return (
    <section className="profile" aria-label="My Profile">
      <button type="button" className="linkbtn profile-back" onClick={onBack}>← Back</button>
      <header className="profile-head">
        <Avatar url={avatarUrl} name={account?.name ?? null} />
        <div>
          <Tag>{account ? `Demo · ${accountLabel(account)}` : 'Guest'}</Tag>
          <Display as="h1">My <span className="text-green">Profile</span></Display>
        </div>
      </header>
      <div className="profile-photo">
        <Button variant="glass" onClick={onChangePhoto} disabled={photoBusy}>{photoBusy ? 'One second…' : 'Change photo'}</Button>
        {avatarUrl && <Button variant="glass" onClick={onRemovePhoto} disabled={photoBusy}>Remove photo</Button>}
      </div>
      {photoError && <p role="alert" className="profile-error">{photoError}</p>}

      {history.length
        ? <Collection history={history} rarity={rarity} />
        : (
          <div className="profile-empty">
            <Display as="h2">No cards <span className="text-green">yet</span></Display>
            <p className="sub">Make a recap. Your first Persona card lands right here.</p>
            <Button onClick={onMakeRecap}>Make my recap</Button>
          </div>
        )}

      <p className="profile-note">
        Your history and profile photo are saved on this device only. Clear this browser's data and they're gone.
      </p>
    </section>
  );
}

function Collection({ history, rarity }: { history: RecapSnapshot[]; rarity: Rarity }) {
  const rarest = rarity.status === 'ready' ? rarestCard(history, rarity.stats) : null;
  const card = rarest?.card ?? history[history.length - 1];
  const { topArtist, sets, minutes, nights, festivals } = summarize(history);
  const tiles = [
    { value: sets, label: sets === 1 ? 'Set' : 'Sets' },
    { value: formatDuration(minutes), label: 'At concerts' },
    { value: nights, label: nights === 1 ? 'Night' : 'Nights' },
    { value: festivals, label: festivals === 1 ? 'Festival' : 'Festivals' },
  ];

  return (
    <>
      <section className="profile-card">
        <Kicker>{rarest ? 'Your rarest card' : 'Your latest card'}</Kicker>
        <div className="profile-card-size"><PersonaCard persona={card.persona} /></div>
        {rarity.status === 'loading' && <Progress value={null} />}
        {rarity.status === 'ready' && <p>{rarest ? rarityLine(rarest.percent) : 'Rarity unavailable. Not enough recaps to tell yet.'}</p>}
        {rarity.status === 'failed' && <p>Rarity unavailable right now.</p>}
        <p>Earned {formatDate(card.earnedAt)}</p>
      </section>

      <section>
        <Kicker>All your festivals</Kicker>
        {topArtist && (
          <div className="profile-panel">
            <p>Artist you spent the most time with</p>
            <Display as="h2" className="profile-artist">{topArtist.artist}</Display>
            <p>{formatDuration(topArtist.minutes)} at their concerts</p>
          </div>
        )}
        <ul className="profile-tiles">
          {tiles.map(({ value, label }) => (
            <li key={label} className="profile-panel"><Display className="text-green">{value}</Display><p>{label}</p></li>
          ))}
        </ul>
      </section>

      <section>
        <Kicker>Year by year</Kicker>
        {seasons(history).map(({ year, summary, cards }) => (
          <article key={year} className="profile-panel profile-year">
            <Display as="h2">{year}</Display>
            <p>{plural(summary.sets, 'set')} · {formatDuration(summary.minutes)} at concerts</p>
            {summary.topArtist && (
              <p>Most time with <b>{summary.topArtist.artist}</b>, {formatDuration(summary.topArtist.minutes)}</p>
            )}
            <ul>
              {cards.map((c) => (
                <li key={c.recapId}>
                  <i aria-hidden="true" />
                  <div>
                    <Display as="h3">{c.persona.name}</Display>
                    <p>Earned {formatDate(c.earnedAt)}{c.recapId === rarest?.card.recapId && <b> · Rarest</b>}</p>
                  </div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </>
  );
}
