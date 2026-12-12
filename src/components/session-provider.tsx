"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getBackend } from "@/lib/backend";
import type { Backend } from "@/lib/backend";
import type { SessionUser } from "@/lib/types";

interface SessionContextValue {
  backend: Backend;
  user: SessionUser | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const backend = useMemo(() => getBackend(), []);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const sesi = await backend.getSession();
      setUser(sesi);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat sesi.");
    } finally {
      setLoading(false);
    }
  }, [backend]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const signOut = useCallback(async () => {
    await backend.signOut();
    setUser(null);
  }, [backend]);

  const value = useMemo<SessionContextValue>(
    () => ({ backend, user, loading, error, signOut, reload }),
    [backend, user, loading, error, signOut, reload],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession harus dipakai di dalam SessionProvider.");
  return ctx;
}
