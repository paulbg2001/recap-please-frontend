// The menu at the top of each section. Hidden while a recap is being made or watched.
import { Avatar } from '../profile/Avatar';
import './TopNav.css';

export type Section = 'home' | 'recap' | 'points' | 'profile';

type TopNavProps = {
  active: 'recap' | 'points';
  /** The picked demo profile (N6); null for guests. */
  accountName: string | null;
  avatarUrl: string | null;
  onOpen: (section: Section) => void;
};

export function TopNav({ active, accountName, avatarUrl, onOpen }: TopNavProps) {
  const item = (section: Section) => ({
    type: 'button' as const,
    'aria-current': active === section ? ('page' as const) : undefined,
    onClick: () => onOpen(section),
  });

  return (
    <nav className="topnav" aria-label="Sections">
      <button {...item('home')}>Home</button>
      <button {...item('recap')}>Recap</button>
      <button {...item('points')}>Points &amp; prizes</button>
      <button {...item('profile')} className="me" aria-label="My Profile" title="My Profile">
        <Avatar url={avatarUrl} name={accountName} />
      </button>
    </nav>
  );
}
