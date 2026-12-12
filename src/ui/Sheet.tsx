// from prototype: .sheet, openSheet
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Bottom sheet over the whole app frame. Tapping outside it, or Escape, closes it. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const frame = document.querySelector('[data-app-frame]');
  if (!frame) return null;
  // data-interactive: React events from a portal still reach the story, which must not navigate
  return createPortal(
    <div className="sheet-bg" data-interactive onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>,
    frame,
  );
}
