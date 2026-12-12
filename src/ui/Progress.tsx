/** value: 0–100, or null while the duration is unknown. */
export function Progress({ value }: { value: number | null }) {
  return (
    <div className={`prog ${value === null ? 'indet' : ''}`} role="progressbar" aria-valuenow={value ?? undefined}>
      <i style={value === null ? undefined : { width: `${value}%` }} />
    </div>
  );
}
