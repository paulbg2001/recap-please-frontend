// The form of one place, on the right of the map. The circle on the map follows it live.
import type { PlaceInput } from '../../api';
import type { StageType } from '../../types';
import { AdminButton, ConfirmInline, Field, NumberInput, Select, TextArea, TextInput, TimeInput, Toggle } from '../ui/components';
import { MAX_RADIUS, MIN_RADIUS, TYPE_LABEL, TYPE_ORDER } from './places';

type Props = {
  draft: PlaceInput;
  isNew: boolean;
  dirty: boolean;
  busy: boolean;
  error: string | null;
  onChange: (draft: PlaceInput) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  /** Draws the stage's front row on the map; null while the map isn't calibrated. */
  onDrawFront: (() => void) | null;
};

export function PlaceForm({ draft, isNew, dirty, busy, error, onChange, onSave, onCancel, onDelete, onDrawFront }: Props) {
  const set = <K extends keyof PlaceInput>(key: K, value: PlaceInput[K]) => onChange({ ...draft, [key]: value });
  const earns = draft.type !== 'STAGE';

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="flex items-center justify-between gap-2">
        <p className="admin-kicker">{isNew ? 'New place' : 'Edit place'}</p>
        {dirty && <span className="text-[.8em] font-bold text-[#ffd36e]">Unsaved changes</span>}
      </div>

      <Field label="Name">
        {(id) => <TextInput id={id} value={draft.name} maxLength={255} autoFocus={isNew} required
          placeholder="Ferris wheel" onChange={(e) => set('name', e.target.value)} />}
      </Field>

      <Field label="Type">
        {(id) => (
          <Select id={id} value={draft.type} onChange={(e) => set('type', e.target.value as StageType)}>
            {TYPE_ORDER.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </Select>
        )}
      </Field>

      <Field label={`Radius · ${Math.round(draft.radiusMeters)} m`} help="A photo or a check-in within this distance counts as here.">
        {(id) => (
          <input id={id} type="range" min={MIN_RADIUS} max={MAX_RADIUS} step={5} className="admin-range"
            value={draft.radiusMeters} onChange={(e) => set('radiusMeters', Number(e.target.value))} />
        )}
      </Field>

      {draft.type === 'STAGE' && (
        <div className="flex flex-col gap-2">
          <p className="text-[.9em] font-bold">Front row</p>
          <p className="text-[.85em] text-mute">
            {draft.front?.length
              ? `${draft.front.length} corners. Fans with clips inside it get the “Front row” stat.`
              : 'Not drawn: fans get no “Front row” stat at this stage.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <AdminButton variant="secondary" disabled={!onDrawFront || busy} title={onDrawFront ? undefined : 'Calibrate the map first'}
              onClick={() => onDrawFront?.()}>
              {draft.front?.length ? 'Edit front row' : 'Draw front row'}
            </AdminButton>
            {!!draft.front?.length && (
              <AdminButton variant="secondary" disabled={busy} onClick={() => set('front', [])}>Remove</AdminButton>
            )}
          </div>
        </div>
      )}

      {earns && (
        <Field label="BP tokens per check-in" help="0 or empty: no tokens here.">
          {(id) => <NumberInput id={id} min={0} max={1000} value={draft.tokens ?? ''}
            onChange={(e) => set('tokens', e.target.value === '' ? null : Number(e.target.value))} />}
        </Field>
      )}

      {earns && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Opens">
            {(id) => <TimeInput id={id} value={draft.opensAt ?? ''} onChange={(e) => set('opensAt', e.target.value || null)} />}
          </Field>
          <Field label="Closes" help="After midnight is fine.">
            {(id) => <TimeInput id={id} value={draft.closesAt ?? ''} onChange={(e) => set('closesAt', e.target.value || null)} />}
          </Field>
        </div>
      )}

      {draft.type !== 'STAGE' && (
        <Field label="Sponsor">
          {(id) => <TextInput id={id} value={draft.sponsor ?? ''} maxLength={255} placeholder="Optional"
            onChange={(e) => set('sponsor', e.target.value)} />}
        </Field>
      )}

      <Field label="Description" help="Fans read it next to the pin.">
        {(id) => <TextArea id={id} value={draft.description ?? ''} maxLength={500} placeholder="Ride the wheel and snap the sea from the top"
          onChange={(e) => set('description', e.target.value)} />}
      </Field>

      <Toggle checked={draft.active !== false} onChange={(on) => set('active', on)}
        label={draft.active !== false ? 'Live for fans' : 'Hidden from fans'} />

      {error && <p className="admin-field-error" role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <AdminButton type="submit" busy={busy} disabled={!dirty}>{isNew ? 'Add place' : 'Save'}</AdminButton>
        <AdminButton variant="secondary" onClick={onCancel} disabled={busy}>{isNew ? 'Cancel' : 'Close'}</AdminButton>
        {!isNew && (
          <ConfirmInline question={`Delete ${draft.name || 'this place'}? This can't be undone.`} onConfirm={onDelete} busy={busy}>
            {(ask) => <AdminButton variant="danger" className="ml-auto" onClick={ask} disabled={busy}>Delete</AdminButton>}
          </ConfirmInline>
        )}
      </div>
      <p className="text-[.8em] text-mute">Drag the circle to move it, its edge handle to resize. Ctrl+Z undoes the last move.</p>
    </form>
  );
}
