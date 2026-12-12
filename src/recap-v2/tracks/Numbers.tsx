// Tracks 01, 02, 03, 04 and 06: what the clips say by themselves.
import { useState, type CSSProperties } from 'react';
import type { FestivalMap } from '../../types';
import { formatClock, plural } from '../../lib/format';
import { stageLabel } from '../../story/recapViews';
import { CountUp, Pick, Polaroid } from '../components/parts';
import { shortHours } from '../components/text';
import { heatSpots, type HeatSpot } from '../data/festivalMap';
import { PLAN } from '../data/mapPlan';
import { useStory, type WidgetProps } from '../story';

/** Where the four thumbnails land around the radar. */
const LANDINGS = [['-50%', '10%', '-10deg'], ['30%', '-20%', '6deg'], ['50%', '40%', '-4deg'], ['-5%', '70%', '8deg']];

export function ReconstructWidget({ active }: WidgetProps) {
  const { data, thumb } = useStory();
  return (
    <>
      <div className="v-radar"><div className="v-sweep" /></div>
      <div className="v-cnt">
        <small>RECONSTRUCTING YOUR FESTIVAL</small>
        <strong><CountUp to={data.clipsPlaced} active={active} /></strong>
        <div>{data.clipsPlaced === 1 ? 'clip' : 'clips'} placed{data.topStage && <> · most at <span className="v-g">{data.topStage}</span></>}</div>
      </div>
      {data.swipeCandidates.slice(0, LANDINGS.length).map((id, i) => {
        const [x, y, r] = LANDINGS[i];
        return <Polaroid key={id} thumb={thumb(id)} className="v-fly" style={{ '--x': x, '--y': y, '--r': r, '--wait': `${i * .15}s` } as CSSProperties} />;
      })}
    </>
  );
}

export function HoursWidget({ active }: WidgetProps) {
  const { data, question, answer } = useStory();
  const [picked, setPicked] = useState<string | null>(null);
  // Under an hour we count minutes, never "0 hours"
  const isHours = data.hoursAtStages >= 1;
  const time = Math.round(data.hoursAtStages * (isHours ? 1 : 60));
  const unit = isHours ? 'Hour' : 'Minute';
  return (
    <div className="v-duo">
      <div className="v-big"><CountUp to={time} active={active} /></div>
      <div>{time === 1 ? unit : `${unit}s`}</div>
      {question && (
        <Pick
          label="Who were you watching?"
          title={`1 CLIP NEEDS YOU, ${formatClock(question.t)} · WHO WERE YOU WATCHING?`}
          options={question.candidates.map((s) => ({
            value: String(s.id), text: <>{s.artist}<span>{stageLabel(s.stage)} · {formatClock(s.startsAt)}</span></>,
          }))}
          value={picked}
          reply={picked ? 'Called it.' : ''}
          onPick={(value) => { setPicked(value); answer(question.id, Number(value)); }}
        />
      )}
    </div>
  );
}

export function MainCharacterWidget({ active }: WidgetProps) {
  const { mainCharacter, artistCounts } = useStory().data;
  if (!mainCharacter) return <Cast artists={artistCounts.slice(0, MAX_CAST)} active={active} />;
  const { mostFilmed, favourite, favouriteFrom, runnerUp } = mainCharacter;
  const other = favourite ?? runnerUp;
  const isTwist = favourite && favourite.name !== mostFilmed.name;
  const width = (count: number) => ({ width: `${active ? Math.max(4, (count / mostFilmed.count) * 100) : 4}%` });
  return (
    <div className="v-mc v-glass">
      {other && other.name !== mostFilmed.name && (
        <div className="v-row">
          <small>{!favourite ? 'RUNNER-UP' : favouriteFrom === 'app' ? 'YOUR FAVOURITE' : 'BOOKED THE MOST'}</small>
          <b>{other.name}</b>
          <div className="v-bar"><i style={width(other.count)} /></div>
          <span>{plural(other.count, 'clip')}</span>
        </div>
      )}
      <div className="v-row v-hot">
        <small>YOUR MAIN CHARACTER</small>
        <b>{mostFilmed.name}</b>
        <div className="v-bar"><i style={width(mostFilmed.count)} /></div>
        <span>{plural(mostFilmed.count, 'clip')}</span>
      </div>
      {isTwist && <div className="v-twist">Plot twist</div>}
    </div>
  );
}

const MAX_CAST = 3;

/** Nobody stands out: the top artists side by side. */
function Cast({ artists, active }: { artists: { name: string; count: number }[]; active: boolean }) {
  return (
    <div className="v-mc v-glass">
      {artists.map((a) => (
        <div key={a.name} className="v-row v-hot">
          <small>{artists.length > 1 ? 'CO-STAR' : 'THE WHOLE SHOW'}</small>
          <b>{a.name}</b>
          <div className="v-bar"><i style={{ width: `${active ? (a.count / artists[0].count) * 100 : 4}%` }} /></div>
          <span>{plural(a.count, 'clip')}</span>
        </div>
      ))}
    </div>
  );
}

export function SongWidget() {
  const { data: { peak: best, calmPeak, songGuess }, song, setSong } = useStory();
  const [choice, setChoice] = useState<'yes' | 'no' | null>(song ? 'yes' : null);
  const peak = best ?? calmPeak;
  if (!peak) return null;
  const where = [peak.artist, peak.stage].filter(Boolean).join(' · ');
  return (
    <div className="v-np">
      <div className="v-peak"><strong>{formatClock(peak.t)}</strong><span>{plural(peak.count, 'clip')} in 5 minutes</span></div>
      {(songGuess || peak.artist) && (
        <div className="v-now v-glass">
          <div className="v-art" />
          <div className="v-meta">
            <small>YOU WERE FILMING</small>
            <b>{songGuess ? song ?? songGuess.title : peak.artist}</b>
            <span>{songGuess ? where : peak.stage}</span>
            {songGuess && <div className="v-prog"><i /></div>}
          </div>
        </div>
      )}
      {songGuess && choice !== 'no' && (
        <Pick
          two
          label="Is this the song?"
          options={[{ value: 'yes', text: "That's the one" }, { value: 'no', text: 'Not this one' }]}
          value={choice}
          reply={choice === 'yes' ? 'Locked. Track 01 of your Replay.' : ''}
          onPick={(value) => {
            setChoice(value === 'yes' ? 'yes' : 'no');
            if (value === 'yes') setSong(song ?? songGuess.title);
          }}
        />
      )}
      {songGuess && choice === 'no' && (
        <Pick
          label="Which song was it?"
          title="WHICH ONE WAS IT?"
          options={[songGuess.title, ...songGuess.alternatives].map((title) => ({ value: title, text: title }))}
          value={null}
          reply=""
          onPick={(title) => { setSong(title); setChoice('yes'); }}
        />
      )}
    </div>
  );
}

export function HomeBaseWidget() {
  const { data, festivalMap } = useStory();
  const [broken, setBroken] = useState(false);
  const spots = festivalMap?.imageUrl && !broken ? heatSpots(data, festivalMap) : null;
  return spots && festivalMap ? <HeatMap map={festivalMap} spots={spots} onBroken={() => setBroken(true)} /> : <HeatPlan />;
}

/** The organizer's own map, dimmed, with the heat in front of each stage. */
function HeatMap({ map, spots, onBroken }: { map: FestivalMap; spots: HeatSpot[]; onBroken: () => void }) {
  const left = (x: number) => `${(x / map.width) * 100}%`;
  const top = (y: number) => `${(y / map.height) * 100}%`;
  return (
    <div className="v-heat v-heatmap v-glass" style={{ '--ratio': map.width / map.height } as CSSProperties}>
      <img src={map.imageUrl ?? ''} alt="Festival map" draggable={false} onError={onBroken} />
      {spots.map((s, i) => (
        <div key={s.name} className="v-blob" style={{
          left: left(s.x - s.radius), top: top(s.y - s.radius), width: left(s.radius * 2), height: top(s.radius * 2), animationDelay: `${i * .5}s`,
        }} />
      ))}
      {/* Off the heat, above and below in turn: neighbouring stages are closer than their labels are wide */}
      {spots.map((s, i) => (
        <div key={s.name} className="v-tag" style={{
          left: `clamp(15%, ${left(s.x)}, 85%)`, top: `clamp(6%, ${top(s.y + (i % 2 ? .8 : -.8) * s.radius)}, 94%)`,
        }}>{s.label} · {shortHours(s.hours).toUpperCase()}</div>
      ))}
    </div>
  );
}

function HeatPlan() {
  const { plan, zoneHours } = useStory().data;
  const zones = zoneHours.flatMap(({ stage, hours }) => {
    const place = plan.find((s) => s.name === stage);
    return place ? [{ ...place, hours }] : [];
  });
  const longest = Math.max(...zones.map((z) => z.hours));
  return (
    <div className="v-heat v-glass">
      {zones.map((z, i) => {
        const size = 22 + 40 * (z.hours / longest);
        const left = Math.min(100 - size / 2, Math.max(size / 2, (z.x / PLAN.width) * 100));
        const top = Math.min(88 - size / 2, Math.max(size / 2, (z.y / PLAN.height) * 100));
        return (
          <div key={z.name}>
            <div className="v-blob" style={{ left: `${left - size / 2}%`, top: `${top - size / 2}%`, width: `${size}%`, height: `${size}%`, animationDelay: `${i * .5}s` }} />
            <div className="v-tag" style={{ left: `${Math.min(78, Math.max(22, left))}%`, top: `${top}%` }}>{z.label} · {shortHours(z.hours).toUpperCase()}</div>
          </div>
        );
      })}
      <div className="v-sea">BLACK SEA</div>
    </div>
  );
}
