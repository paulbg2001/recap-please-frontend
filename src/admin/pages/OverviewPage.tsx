// The C4 dashboard: reach, top audience per concert, the heatmap. With ?sample, the same on sample numbers.
import { useEffect, useState, type ReactNode } from 'react';
import { ApiError, getConcertStats, getHeatmap, getReach, getVoteResults } from '../../api';
import type { ArtistVotes, ConcertStat, Heatmap, Reach } from '../../types';
import { useAdmin } from '../AdminContext';
import { CrowdWaves } from '../CrowdWaves';
import { TopVotes } from '../fans/TopVotes';
import { HeatmapGrid } from '../HeatmapGrid';
import { ReachRow } from '../ReachRow';
import { SAMPLE_CONCERTS, SAMPLE_HEATMAP, SAMPLE_REACH } from '../sampleStats';
import { TopConcerts } from '../TopConcerts';
import { Status } from '../ui/components';
import { SESSION_ENDED } from '../ui/useAdminApi';

type Section<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'missing' } | { status: 'error' };
type Stats = { reach: Section<Reach>; concerts: Section<ConcertStat[]>; heatmap: Section<Heatmap> };

const LOADING: Stats = { reach: { status: 'loading' }, concerts: { status: 'loading' }, heatmap: { status: 'loading' } };
const SAMPLE_STATS: Stats = {
  reach: { status: 'ok', data: SAMPLE_REACH },
  concerts: { status: 'ok', data: SAMPLE_CONCERTS },
  heatmap: { status: 'ok', data: SAMPLE_HEATMAP },
};

function section<T>(result: PromiseSettledResult<T>): Section<T> {
  if (result.status === 'fulfilled') return { status: 'ok', data: result.value };
  return result.reason instanceof ApiError && result.reason.status === 404 ? { status: 'missing' } : { status: 'error' };
}

const unauthorized = (result: PromiseSettledResult<unknown>) =>
  result.status === 'rejected' && result.reason instanceof ApiError && result.reason.status === 401;

export function OverviewPage({ sample }: { sample: boolean }) {
  const { logout, simulated } = useAdmin();
  const [loaded, setLoaded] = useState<{ simulated: boolean; stats: Stats } | null>(null);

  // Simulating or clearing fans (Settings) changes the numbers: they load again
  useEffect(() => {
    if (sample) return;
    let cancelled = false;
    Promise.allSettled([getReach(), getConcertStats(), getHeatmap()]).then((results) => {
      if (cancelled) return;
      if (results.some(unauthorized)) return logout(SESSION_ENDED);
      const [reach, concerts, heatmap] = results;
      setLoaded({ simulated, stats: { reach: section(reach), concerts: section(concerts), heatmap: section(heatmap) } });
    });
    return () => { cancelled = true; };
  }, [sample, simulated, logout]);

  const stats = sample ? SAMPLE_STATS : loaded?.simulated === simulated ? loaded.stats : LOADING;

  // The same night in the waves and in the heatmap; null: the busiest
  const [night, setNight] = useState<string | null>(null);

  // The vote is a glance here, the whole of it on /admin/fans
  const [votes, setVotes] = useState<ArtistVotes[] | null>(null);
  useEffect(() => {
    if (sample) return;
    let cancelled = false;
    getVoteResults().then((v) => { if (!cancelled) setVotes(v); }, () => {});
    return () => { cancelled = true; };
  }, [sample]);

  return (
    <>
      <Load section={stats.reach} what="Reach">{(reach) => <ReachRow reach={reach} />}</Load>
      {/* While it loads or when it can't, the heatmap below says so */}
      {stats.heatmap.status === 'ok' && <div className="mt-[clamp(14px,1.4vw,24px)]"><CrowdWaves heatmap={stats.heatmap.data} picked={night} onPick={setNight} /></div>}
      <div className="admin-grid mt-[clamp(14px,1.4vw,24px)]">
        <Load section={stats.concerts} what="Concert audiences">{(concerts) => <TopConcerts stats={concerts} />}</Load>
        <div className="flex min-w-0 flex-col gap-[clamp(14px,1.4vw,24px)]">
          <Load section={stats.heatmap} what="Heatmap">{(heatmap) => <HeatmapGrid heatmap={heatmap} picked={night} onPick={setNight} />}</Load>
          {!sample && votes && <TopVotes results={votes} />}
        </div>
      </div>
    </>
  );
}

function Load<T>({ section, what, children }: { section: Section<T>; what: string; children: (data: T) => ReactNode }) {
  if (section.status === 'ok') return <>{children(section.data)}</>;
  return <Status text={section.status === 'loading' ? 'Loading…'
    : section.status === 'missing' ? `${what}: not available yet.`
    : `${what}: couldn't load. Refresh to try again.`} />;
}
