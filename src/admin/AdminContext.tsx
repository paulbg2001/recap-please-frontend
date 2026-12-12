// What every admin page can ask the shell for: end the session, move to another page, say it has unsaved work.
import { createContext, useContext, useEffect } from 'react';
import type { AdminPageKey } from './routes';

export type AdminShell = {
  /** Back to the login, with a reason. The page you were on opens again after it. */
  logout: (message: string | null) => void;
  /** search: what follows "?" in the address, e.g. "place=12" to open the map on that place. */
  navigate: (page: AdminPageKey, search?: string) => void;
  /** True while a form has changes not saved yet: leaving asks first. */
  setDirty: (dirty: boolean) => void;
  simulated: boolean;
  setSimulated: (on: boolean) => void;
};

export const AdminContext = createContext<AdminShell | null>(null);

export function useAdmin(): AdminShell {
  const shell = useContext(AdminContext);
  if (!shell) throw new Error('useAdmin outside the admin shell');
  return shell;
}

/** Marks the page dirty while `dirty` is true; closing the tab asks too. */
export function useUnsavedChanges(dirty: boolean): void {
  const { setDirty } = useAdmin();
  useEffect(() => {
    setDirty(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      setDirty(false);
    };
  }, [dirty, setDirty]);
}
