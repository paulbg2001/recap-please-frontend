// from prototype: #prep
import { Display } from '../../ui/Display';
import { Progress } from '../../ui/Progress';
import './Prep.css';

/** progress: 0–100, or null while the phone is still handing the photos and videos over. */
type Props = { message: string; progress: number | null; onCancel: () => void };

export function Prep({ message, progress, onCancel }: Props) {
  return (
    <section className="prep">
      <div className="orb" aria-hidden="true"><i /><i /><i /><b /><s /><s /><s /><s /></div>
      <Display className="prep-title">
        Getting your<br /><span className="text-green">shots</span> ready
      </Display>
      <p className="prep-sub" aria-live="polite">{message}</p>
      <Progress value={progress} />
      <button type="button" className="linkbtn" onClick={onCancel}>Cancel</button>
    </section>
  );
}
