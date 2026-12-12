"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBackend } from "@/lib/backend";
import { supabaseConfigured } from "@/lib/supabase-client";
import type { Role } from "@/lib/types";

export default function LoginPage() {
  const backend = getBackend();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState<string | null>(null);
  const [sedang, setSedang] = useState<null | Role | "form">(null);
  const [cekSesi, setCekSesi] = useState(true);

  useEffect(() => {
    let hidup = true;
    backend
      .getSession()
      .then((sesi) => {
        if (!hidup) return;
        if (sesi) router.replace("/");
        else setCekSesi(false);
      })
      .catch(() => hidup && setCekSesi(false));
    return () => {
      hidup = false;
    };
  }, [backend, router]);

  async function masukDemo(role: Role) {
    setPesan(null);
    setSedang(role);
    try {
      if (!backend.signInDemo) throw new Error("Mode demo tidak tersedia.");
      await backend.signInDemo(role);
      router.replace("/");
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal masuk.");
      setSedang(null);
    }
  }

  async function masukForm(e: React.FormEvent) {
    e.preventDefault();
    setPesan(null);
    setSedang("form");
    try {
      await backend.signIn(email, password);
      router.replace("/");
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal masuk.");
      setSedang(null);
    }
  }

  if (cekSesi) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="micro">Memuat…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid min-h-dvh max-w-5xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <section>
        <p className="micro">Warung bakmi · pencatatan pesanan</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Bakmie Ligan
        </h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
          Satu layar untuk mencatat pesanan, menghitung total, dan merekap omzet harian.
          Nomor antrean dibuat otomatis dan direset setiap pagi.
        </p>

        <div className="mt-8 max-w-sm border-t border-line pt-4">
          <div className="leaders text-sm">
            <span>Nomor antrean</span>
            <span className="dots" />
            <span className="num text-muted">001</span>
          </div>
          <div className="leaders mt-2 text-sm">
            <span>Total pesanan</span>
            <span className="dots" />
            <span className="num text-muted">dihitung otomatis</span>
          </div>
          <div className="leaders mt-2 text-sm">
            <span>Rekap harian</span>
            <span className="dots" />
            <span className="num text-muted">per tanggal</span>
          </div>
        </div>
      </section>

      <section className="card p-6 shadow-soft sm:p-7">
        <h2 className="font-display text-xl font-semibold">Masuk</h2>

        {pesan && (
          <p className="mt-3 rounded-card border border-accent/40 bg-accentSoft/60 px-3 py-2 text-sm text-ink">
            {pesan}
          </p>
        )}

        {supabaseConfigured ? (
          <form onSubmit={masukForm} className="mt-5 space-y-4">
            <div>
              <label htmlFor="email" className="micro">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="input mt-1.5"
                placeholder="nama@bakmieligan.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="micro">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                className="input mt-1.5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={sedang === "form"}>
              {sedang === "form" ? "Memeriksa…" : "Masuk"}
            </button>
            <p className="text-[11px] leading-relaxed text-muted">
              Akun dibuat lewat skrip seed (<code>npm run seed</code>). Hubungi pemilik bila belum punya
              akses.
            </p>
          </form>
        ) : (
          <div className="mt-5 space-y-3">
            <p className="text-sm leading-relaxed text-muted">
              Database Supabase belum disambungkan, jadi aplikasi berjalan dalam mode demo dengan data
              di perangkat ini. Pilih peran untuk mencoba:
            </p>
            <button
              type="button"
              className="btn w-full justify-between"
              onClick={() => masukDemo("kasir")}
              disabled={sedang === "kasir"}
            >
              <span>Masuk sebagai Kasir</span>
              <span className="micro">input pesanan</span>
            </button>
            <button
              type="button"
              className="btn w-full justify-between"
              onClick={() => masukDemo("admin")}
              disabled={sedang === "admin"}
            >
              <span>Masuk sebagai Admin</span>
              <span className="micro">menu &amp; rekap</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
