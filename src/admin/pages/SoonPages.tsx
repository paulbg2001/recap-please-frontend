// The raffle: its data arrives with prizes (M6). Until then, what will be here.
import { Card, EmptyState } from '../ui/components';
import { Icon } from '../ui/icons';

export function RafflePage() {
  return (
    <Card>
      <EmptyState icon={<Icon name="raffle" size={28} />}
        text="No prizes yet. Prizes, raffle entries and the draw will be managed here." />
    </Card>
  );
}
