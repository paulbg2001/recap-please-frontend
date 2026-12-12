// Stand-in for B1's screens/Prep.tsx (same props), until it lands. Delete then.

type PrepProps = { message: string; progress: number | null; onCancel: () => void };

export function PrepFallback({ message, onCancel }: PrepProps) {
  return (
    <section className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqh] px-[8cqw] text-center">
      <div className="display text-[15cqw]">Getting your<br /><span className="text-green">photos</span> ready</div>
      <p className="min-h-[11cqw] max-w-[74cqw] text-[3.8cqw] font-semibold leading-[1.4] text-ink">{message}</p>
      <button type="button" className="text-[3.2cqw] font-bold text-mute underline" onClick={onCancel}>Cancel</button>
    </section>
  );
}
