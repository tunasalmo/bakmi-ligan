"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SessionProvider, useSession } from "@/components/session-provider";
import { AppShell } from "@/components/app-shell";

function Gate({ children }: { children: React.ReactNode }) {
  const { user, loading, error } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="micro">Memuat sesi…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6">
        <div className="card max-w-sm p-6">
          <p className="font-display text-lg">Gagal memuat sesi</p>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <button type="button" className="btn btn-primary mt-4" onClick={() => location.reload()}>
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <AppShell>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Gate>{children}</Gate>
    </SessionProvider>
  );
}
