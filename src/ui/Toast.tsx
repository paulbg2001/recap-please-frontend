import { useSyncExternalStore } from 'react';
import { getToast, subscribeToast } from './toastStore';

/** Mounted once, by AppFrame. Call toast(text) to show something. */
export function Toast() {
  const { text, visible } = useSyncExternalStore(subscribeToast, getToast);
  return (
    <div className={`toast ${visible ? 'on' : ''}`} role="status">
      {text}
    </div>
  );
}
