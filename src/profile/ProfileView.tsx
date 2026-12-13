import type { ReactNode } from 'react';
import { accountLabel } from '../account/accounts';
import { formatDate, formatDuration, plural } from '../lib/format';
import { CardFace } from '../recap-v2/components/parts';
import '../recap-v2/recap.css';
import { PersonaCard } from '../story/PersonaCard';
import type { DemoAccount, PersonaStats, RecapSnapshot } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';
import { Progress } from '../ui/Progress';
import { Tag } from '../ui/Tag';
import { Avatar } from './Avatar';
import { rarestCard, rarityLine, topRanked, type RarestCard } from './rarity';
import { seasons, summarize } from './summary';
import type { HistorySync } from './useHistory';
import './Profile.css';

export type Rarity = { status: 'loading' | 'failed' } | { status: 'ready'; stats: PersonaStats };

type ProfileViewProps = {
  /** null = guest. */
  account: DemoAccount | null;
  /** The recap is the scroll story, so a card is a festival ID. Otherwise a Persona. */
  v2: boolean;
  avatarUrl: string | null;
  history: RecapSnapshot[];
  /** Whether history has everything the account has. Always ready for a guest. */
  sync: HistorySync;
  rarity: Rarity;
  /** What went wrong with the last photo. */
  photoError: string | null;
  photoBusy: boolean;
  onChangePhoto: () => void;
  onRemovePhoto: () => void;
  onBack: () => void;
  onMakeRecap: () => void;
  onRetry: () => void;
  onLogin: () => void;
  /** Under the photo: the fan's favourite artist, handles and twins. */
  children?: ReactNode;
};

export function ProfileView({
  account, v2, avatarUrl, history, sync, rarity, photoError, photoBusy, onChangePhoto, onRemovePhoto, onBack, onMakeRecap, onRetry, onLogin, children,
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
      {children}

      {(sync === 'failed' || sync === 'expired') && (
        <div role="alert" className="profile-error profile-sync">
          <p>
            {sync === 'expired' ? 'Your session ended.' : "Can't reach the festival right now."}
            {history.length > 0 && ' These are the cards saved on this device.'}
          </p>
          <Button variant="glass" onClick={sync === 'expired' ? onLogin : onRetry}>{sync === 'expired' ? 'Log in again' : 'Try again'}</Button>
        </div>
      )}
      {history.length > 0 && <Collection history={history} v2={v2} loading={sync === 'loading'} rarity={rarity} />}
      {!history.length && sync === 'loading' && (
        <div className="profile-empty" role="status">
          <p className="sub">Getting your cards…</p>
          <Progress value={null} />
        </div>
      )}
      {!history.length && sync === 'ready' && (
        <div className="profile-empty">
          <Display as="h2">No cards <span className="text-green">yet</span></Display>
          <p className="sub">Make a recap. Your first card lands right here.</p>
          <Button onClick={onMakeRecap}>Make my recap</Button>
        </div>
      )}

      <p className="profile-note">
        {account
          ? 'Your cards are saved to your account. Your profile photo stays on this device only.'
          : "Your history and profile photo are saved on this device only. Clear this browser's data and they're gone."}
      </p>
    </section>
  );
}

/** The card from the scroll story, the same one. */
function FestivalIdCard({ history, rarest, loading }: { history: RecapSnapshot[]; rarest: RecapSnapshot | null; loading: boolean }) {
  const recap = rarest ?? history.findLast((r) => r.card);
  if (!recap?.card) return loading ? <Progress value={null} /> : null;
  const { card, year } = recap;
  return (
    <section className="profile-card">
      <Kicker>{rarest ? 'Your rarest card' : 'Your latest card'}</Kicker>
      <div className="rv2 profile-id">
        <div className="v-rc">
          <div className="v-rtop"><span>FESTIVAL ID</span><span>BP {year}</span></div>
          <CardFace card={card} year={year} full reduced />
        </div>
      </div>
      <p>{card.rank ? `${card.rank.tier}: top ${card.rank.topPercent}% of fans.` : 'No rank yet. It takes more fans to compare with.'}</p>
      <p>Earned {formatDate(recap.earnedAt)}</p>
    </section>
  );
}

function PersonaSection({ history, rarest, rarity }: { history: RecapSnapshot[]; rarest: RarestCard | null; rarity: Rarity }) {
  const card = rarest?.card ?? history[history.length - 1];
  return (
    <section className="profile-card">
      <Kicker>{rarest ? 'Your rarest card' : 'Your latest card'}</Kicker>
      <div className="profile-card-size"><PersonaCard persona={card.persona} /></div>
      {rarity.status === 'loading' && <Progress value={null} />}
      {rarity.status === 'ready' && <p>{rarest ? rarityLine(rarest.percent) : 'Rarity unavailable. Not enough recaps to tell yet.'}</p>}
      {rarity.status === 'failed' && <p>Rarity unavailable right now.</p>}
      <p>Earned {formatDate(card.earnedAt)}</p>
    </section>
  );
}

function Collection({ history, v2, loading, rarity }: { history: RecapSnapshot[]; v2: boolean; loading: boolean; rarity: Rarity }) {
  const persona = !v2 && rarity.status === 'ready' ? rarestCard(history, rarity.stats) : null;
  const ranked = v2 ? topRanked(history) : null;
  const rarestId = (ranked ?? persona?.card)?.recapId;
  const { topArtist, sets, minutes, nights, festivals } = summarize(history);
  const tiles = [
    { value: sets, label: sets === 1 ? 'Set' : 'Sets' },
    { value: formatDuration(minutes), label: 'At concerts' },
    { value: nights, label: nights === 1 ? 'Night' : 'Nights' },
    { value: festivals, label: festivals === 1 ? 'Festival' : 'Festivals' },
  ];

  return (
    <>
      {v2 ? <FestivalIdCard history={history} rarest={ranked} loading={loading} /> : <PersonaSection history={history} rarest={persona} rarity={rarity} />}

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
                    <Display as="h3">{v2 ? c.card?.name ?? 'Festival recap' : c.persona.name}</Display>
                    <p>Earned {formatDate(c.earnedAt)}{c.recapId === rarestId && <b> · Rarest</b>}</p>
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
