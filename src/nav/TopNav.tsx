// The sections of the fan app, always in reach at the top. Hidden while a recap is being made or watched.
import './TopNav.css';

export type Section = 'recap' | 'points' | 'account';

type TopNavProps = {
  active: Section;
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
      <button {...item('recap')}>Recap</button>
      <button {...item('points')}>Points &amp; prizes</button>
      <button {...item('account')}>
        {accountName && <span className="avatar" aria-hidden="true">{accountName[0]}</span>}
        <span className="name">{accountName ?? 'Account'}</span>
      </button>
    </nav>
  );
}
