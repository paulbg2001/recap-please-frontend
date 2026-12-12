import { API_URL } from '../../api';
import { useAdmin } from '../AdminContext';
import { DemoTools } from '../DemoTools';
import { AdminButton, Card } from '../ui/components';

export function SettingsPage() {
  const { logout } = useAdmin();
  return (
    <div className="admin-grid">
      <DemoTools />
      <div className="flex flex-col gap-[clamp(14px,1.4vw,24px)]">
        <Card title="Session">
          <p className="mb-4 text-[.9em] text-mute">Logged in as the organizer, in this tab only. Closing the tab logs you out.</p>
          <AdminButton variant="secondary" onClick={() => logout(null)}>Log out</AdminButton>
        </Card>
        <Card title="About">
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[.9em]">
            <dt className="text-mute">Server</dt><dd className="truncate">{API_URL}</dd>
            <dt className="text-mute">Build</dt><dd>{import.meta.env.MODE}</dd>
          </dl>
        </Card>
      </div>
    </div>
  );
}
