import './Avatar.css';

/** The profile photo, or the initial of a demo account, or a plain figure for guests. Its size is 2em. */
export function Avatar({ url, name }: { url: string | null; name: string | null }) {
  return (
    <span className="avatar" aria-hidden="true">
      {url ? <img src={url} alt="" draggable={false} /> : name ? name[0] : (
        <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4.5" /><path d="M3 22a9 8 0 0 1 18 0z" /></svg>
      )}
    </span>
  );
}
