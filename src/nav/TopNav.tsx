// The menu at the top of each section. Hidden while a recap is being made or watched.
import './TopNav.css';

export type Section = 'home' | 'recap' | 'points';

type TopNavProps = {
  active: Exclude<Section, 'home'>;
  /** The picked demo profile (N6); null for guests. */
  accountName: string | null;
  onOpen: (section: Section) => void;
};

export function TopNav({ active, accountName, onOpen }: TopNavProps) {
  const item = (section: Section) => ({
    type: 'button' as const,
    'aria-current': active === section ? ('page' as const) : undefined,
    onClick: () => onOpen(section),
  });

  return (
    <nav className="topnav" aria-label="Sections">
      <button {...item('home')}>
        {accountName && <span className="avatar" aria-hidden="true">{accountName[0]}</span>}
        Home
      </button>
      <button {...item('recap')}>Recap</button>
      <button {...item('points')}>Points &amp; prizes</button>
    </nav>
  );
}
