// Activations and the raffle: their data arrives with check-ins (M4) and prizes (M6). Until then, what will be here.
import { useAdmin } from '../AdminContext';
import { AdminButton, Card, EmptyState } from '../ui/components';
import { Icon } from '../ui/icons';

export function ActivationsPage() {
  const { navigate } = useAdmin();
  return (
    <Card>
      <EmptyState icon={<Icon name="activations" size={28} />}
        text="No check-ins yet. When fans snap photos at the activations, the traffic and the BP tokens show up here."
        action={<AdminButton variant="secondary" onClick={() => navigate('map')}>See the places</AdminButton>} />
    </Card>
  );
}

export function RafflePage() {
  return (
    <Card>
      <EmptyState icon={<Icon name="raffle" size={28} />}
        text="No prizes yet. Prizes, raffle entries and the draw will be managed here." />
    </Card>
  );
}
