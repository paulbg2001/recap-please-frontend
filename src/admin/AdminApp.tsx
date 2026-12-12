// /admin (M2): the organizer's shell. Login once, a menu on the left (a drawer on phones), one page per address.
// /admin?sample: the overview on sample numbers, no login, clearly labelled, for the pitch.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clearSession, getSession } from '../session';
import { BpLogo } from '../ui/BpLogo';
import { hoverLight } from '../ui/hoverLight';
import { WorldBackdrop } from '../ui/WorldBackdrop';
import { AdminContext, type AdminShell } from './AdminContext';
import { OrganizerLogin } from './OrganizerLogin';
import { FansPage } from './fans/FansPage';
import { RecapPage } from './pages/RecapPage';
import { MapPage } from './pages/MapPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProgramPage } from './pages/ProgramPage';
import { SettingsPage } from './pages/SettingsPage';
import { ActivationsPage } from './activations/ActivationsPage';
import { RafflePage } from './raffle/RafflePage';
import { ADMIN_PAGES, pageFromPath, pageInfo, type AdminPageKey } from './routes';
import { isSimulated, setSimulated as saveSimulated } from './simulated';
import { AdminButton, AdminToast, PageHeader } from './ui/components';
import { Icon } from './ui/icons';
import './admin.css';
import './shell.css';
import '../ui/motion.css';

/** The story's world behind each page, dimmed. */
const WORLDS: Record<AdminPageKey, number> = { overview: 8, map: 14, program: 10, activations: 11, raffle: 2, fans: 3, recap: 12, settings: 8 };

const SAMPLE = new URLSearchParams(location.search).has('sample');

export function AdminApp() {
  const [loggedIn, setLoggedIn] = useState(() => SAMPLE || getSession('ORGANIZER') !== null);
  const [notice, setNotice] = useState<string | null>(null);
  const [page, setPage] = useState<AdminPageKey>(() => (SAMPLE ? 'overview' : pageFromPath(location.pathname)));
  const [simulated, setSimulatedState] = useState(isSimulated);
  const [drawer, setDrawer] = useState(false);
  // A page with unsaved changes: leaving it asks first
  const dirty = useRef(false);
  const [leaving, setLeaving] = useState<AdminPageKey | null>(null);

  const logout = useCallback((message: string | null) => {
    clearSession('ORGANIZER');
    dirty.current = false;
    setNotice(message);
    setLoggedIn(false);
  }, []);

  const go = useCallback((key: AdminPageKey, search?: string) => {
    const path = pageInfo(key).path + (search ? `?${search}` : '');
    if (location.pathname + location.search !== path) history.pushState(null, '', path);
    setPage(key);
    setDrawer(false);
    setLeaving(null);
    dirty.current = false;
    window.scrollTo(0, 0);
  }, []);

  const navigate = useCallback((key: AdminPageKey, search?: string) => {
    if (dirty.current) setLeaving(key);
    else go(key, search);
  }, [go]);

  const shell: AdminShell = useMemo(() => ({
    logout,
    navigate,
    setDirty: (on: boolean) => { dirty.current = on; },
    simulated,
    setSimulated: (on: boolean) => { saveSimulated(on); setSimulatedState(on); },
  }), [logout, navigate, simulated]);

  // Back and Forward move between pages like links
  useEffect(() => {
    const back = () => { setPage(pageFromPath(location.pathname)); setLeaving(null); dirty.current = false; };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // "/" jumps to the page's search, Esc closes the drawer
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
      const typing = e.target instanceof HTMLElement && (e.target.closest('input, textarea, select') || e.target.isContentEditable);
      if (e.key === '/' && !typing) {
        const search = document.querySelector<HTMLInputElement>('[data-admin-search]');
        if (search) { e.preventDefault(); search.focus(); }
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, []);

  useEffect(() => hoverLight(document.body), []);

  if (!loggedIn) {
    return <OrganizerLogin notice={notice} onLogin={() => { setNotice(null); setLoggedIn(true); }} />;
  }

  const info = pageInfo(page);

  return (
    <AdminContext.Provider value={shell}>
      <div className="admin admin-shell">
        <WorldBackdrop world={WORLDS[page]} light className="admin-world" />
        <aside className={`admin-nav ${drawer ? 'open' : ''}`} aria-label="Dashboard">
          <div className="admin-nav-brand">
            <BpLogo className="admin-logo" />
            <p className="font-display text-[1.6em] uppercase leading-none">Recap, <span className="admin-glow">Please!</span></p>
            <p className="admin-kicker mt-1">Organizer</p>
          </div>
          <nav>
            <ul>
              {(SAMPLE ? ADMIN_PAGES.slice(0, 1) : ADMIN_PAGES).map((p) => (
                <li key={p.key}>
                  <a href={p.path} aria-current={p.key === page ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); navigate(p.key); }}>
                    <Icon name={p.key} />
                    {p.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="admin-nav-foot">
            {(SAMPLE || simulated) && <span className="admin-badge">{SAMPLE ? 'Sample data' : 'Data: simulated'}</span>}
            {!SAMPLE && (
              <button type="button" className="admin-nav-logout" onClick={() => logout(null)}>
                <Icon name="logout" /> Log out
              </button>
            )}
          </div>
        </aside>
        {drawer && <button type="button" className="admin-scrim" aria-label="Close menu" onClick={() => setDrawer(false)} />}

        <div className="admin-main">
          <div className="admin-topbar">
            <button type="button" className="admin-icon-btn" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              <Icon name="menu" size={22} />
            </button>
            <span className="font-display text-[1.3em] uppercase">{info.title}</span>
          </div>

          {leaving && (
            <div className="admin-leave" role="alertdialog" aria-label="Unsaved changes">
              <span>You have unsaved changes on this page. Leave anyway?</span>
              <AdminButton variant="danger" onClick={() => go(leaving)}>Leave</AdminButton>
              <AdminButton variant="secondary" onClick={() => setLeaving(null)}>Stay</AdminButton>
            </div>
          )}

          <PageHeader title={info.title} description={info.description} />
          <Page page={page} />
        </div>
        <AdminToast />
      </div>
    </AdminContext.Provider>
  );
}

function Page({ page }: { page: AdminPageKey }): ReactNode {
  switch (page) {
    case 'overview': return <OverviewPage sample={SAMPLE} />;
    case 'map': return <MapPage />;
    case 'program': return <ProgramPage />;
    case 'activations': return <ActivationsPage />;
    case 'raffle': return <RafflePage />;
    case 'fans': return <FansPage />;
    case 'recap': return <RecapPage />;
    case 'settings': return <SettingsPage />;
  }
}
