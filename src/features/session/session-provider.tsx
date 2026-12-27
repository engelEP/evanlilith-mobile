import {
  createContext,
  use,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { session } from "@/api/app-session";
import type { SessionSnapshot } from "@/api/session";

export interface SessionValue extends SessionSnapshot {
  /** Rejects with `ApiError`. */
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);

  useEffect(() => {
    void session.restore();
  }, []);

  const value = useMemo(
    () => ({
      ...snapshot,
      signIn: session.signIn,
      signOut: session.signOut,
    }),
    [snapshot],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession needs a SessionProvider");
  return value;
}
