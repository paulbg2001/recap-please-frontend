/** On every account screen: nobody may take this for the festival's real sign-in. */
export function DemoBanner() {
  return (
    <p role="note" className="rounded-[4cqw] bg-surface p-[4cqw] text-[3.4cqw] font-semibold leading-[1.4] shadow-[inset_0_0_0_1px_var(--color-green)]">
      DEMO — simulated login. A real integration would use the festival's own sign-in.
    </p>
  );
}
