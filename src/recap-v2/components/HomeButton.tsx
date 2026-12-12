/** Out of the story. A small house with a party inside: on hover the roof lifts and the lights come on (recap.css, v-home). */
export function HomeButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="v-pill v-home" aria-label="Home" onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <g className="v-beams" stroke="var(--pink)" strokeWidth="1.4" strokeLinecap="round"><path d="M7 7L3.5-1M10 6.5V-3M13 7L16.5-1" /></g>
        <path d="M4 9v8.5h12V9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        <g className="v-party" fill="var(--neon)"><rect x="6.4" y="10" width="1.8" height="6" /><rect x="9.1" y="10" width="1.8" height="6" /><rect x="11.8" y="10" width="1.8" height="6" /></g>
        <path className="v-roof" d="M1.8 9.6L10 2.4l8.2 7.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="v-lbl">Home</span>
    </button>
  );
}
