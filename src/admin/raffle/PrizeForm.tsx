// A prize, new or existing: name, description, sponsor, how many, its picture and whether it's in the draw.
import { useEffect, useMemo, useRef } from 'react';
import type { PrizeInput } from '../../types';
import { AdminButton, ConfirmInline, Field, NumberInput, TextArea, TextInput, Toggle } from '../ui/components';
import { MAX_QUANTITY } from './raffle';

type Props = {
  draft: PrizeInput;
  isNew: boolean;
  dirty: boolean;
  /** The picture saved on the server, if any. */
  imageUrl: string | null;
  /** A picture chosen here, not saved yet. */
  image: File | null;
  busy: boolean;
  error: string | null;
  onChange: (draft: PrizeInput) => void;
  onImage: (file: File | null) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
};

export function PrizeForm({ draft, isNew, dirty, imageUrl, image, busy, error, onChange, onImage, onSave, onCancel, onDelete }: Props) {
  const set = <K extends keyof PrizeInput>(key: K, value: PrizeInput[K]) => onChange({ ...draft, [key]: value });
  const picker = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? imageUrl;

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="flex items-center justify-between gap-2">
        <p className="admin-kicker">{isNew ? 'New prize' : 'Edit prize'}</p>
        {dirty && <span className="text-[.8em] font-bold text-[#ffd36e]">Unsaved changes</span>}
      </div>

      <button type="button" className="raffle-image-pick" onClick={() => picker.current?.click()} aria-label="Choose the prize picture">
        {shown ? <img src={shown} alt="" /> : <span>+ Add a picture<br /><small>PNG or JPEG, up to 2 MB</small></span>}
      </button>
      <input ref={picker} type="file" accept="image/png,image/jpeg" className="sr-only"
        onChange={(e) => { onImage(e.target.files?.[0] ?? null); e.target.value = ''; }} />
      {image && <button type="button" className="self-start text-[.85em] font-bold text-mute underline" onClick={() => onImage(null)}>Keep the old picture</button>}

      <Field label="Name">
        {(id) => <TextInput id={id} value={draft.name} maxLength={255} autoFocus={isNew} required
          placeholder="iPhone 17" onChange={(e) => set('name', e.target.value)} />}
      </Field>

      <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-3">
        <Field label="Sponsor">
          {(id) => <TextInput id={id} value={draft.sponsor ?? ''} maxLength={255} placeholder="Optional"
            onChange={(e) => set('sponsor', e.target.value)} />}
        </Field>
        <Field label="How many">
          {(id) => <NumberInput id={id} min={1} max={MAX_QUANTITY} step={1} required value={Number.isNaN(draft.quantity) ? '' : draft.quantity}
            onChange={(e) => set('quantity', e.target.value === '' ? Number.NaN : Number(e.target.value))} />}
        </Field>
      </div>

      <Field label="Description" help="Fans read it in the app, under the picture.">
        {(id) => <TextArea id={id} value={draft.description ?? ''} maxLength={500} placeholder="Two tickets for Beach, Please! 2027, backstage included"
          onChange={(e) => set('description', e.target.value)} />}
      </Field>

      <Toggle checked={draft.active} onChange={(on) => set('active', on)} label={draft.active ? 'Active: in the app and in the draw' : 'Hidden: not drawn'} />

      {error && <p className="admin-field-error" role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <AdminButton type="submit" busy={busy} disabled={!dirty}>{isNew ? 'Add prize' : 'Save'}</AdminButton>
        <AdminButton variant="secondary" onClick={onCancel} disabled={busy}>{isNew ? 'Cancel' : 'Close'}</AdminButton>
        {!isNew && (
          <ConfirmInline question={`Delete ${draft.name || 'this prize'}? This can't be undone.`} onConfirm={onDelete} busy={busy}>
            {(ask) => <AdminButton variant="danger" className="ml-auto" onClick={ask} disabled={busy}>Delete</AdminButton>}
          </ConfirmInline>
        )}
      </div>
    </form>
  );
}
