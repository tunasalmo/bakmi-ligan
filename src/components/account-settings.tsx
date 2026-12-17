"use client";

import { useEffect, useState } from "react";
import { useSession } from "./session-provider";

export function AccountSettings() {
  const { backend, user, reload } = useSession();
  const [nama, setNama] = useState("");
  const [passwordLama, setPasswordLama] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [sedangNama, setSedangNama] = useState(false);
  const [sedangPassword, setSedangPassword] = useState(false);
  const [pesanNama, setPesanNama] = useState<string | null>(null);
  const [pesanPassword, setPesanPassword] = useState<string | null>(null);

  useEffect(() => {
    setNama(user?.nama ?? "");
  }, [user?.nama]);

  async function simpanNama(e: React.FormEvent) {
    e.preventDefault();
    setPesanNama(null);
    setSedangNama(true);
    try {
      await backend.updateAccountName(nama);
      await reload();
      setPesanNama("Nama berhasil diperbarui.");
    } catch (error) {
      setPesanNama(error instanceof Error ? error.message : "Gagal menyimpan nama.");
    } finally {
      setSedangNama(false);
    }
  }

  async function simpanPassword(e: React.FormEvent) {
    e.preventDefault();
    setPesanPassword(null);
    if (passwordBaru !== konfirmasi) {
      setPesanPassword("Konfirmasi password baru tidak sama.");
      return;
    }
    setSedangPassword(true);
    try {
      await backend.updateAccountPassword(passwordLama, passwordBaru);
      setPasswordLama("");
      setPasswordBaru("");
      setKonfirmasi("");
      setPesanPassword("Password berhasil diperbarui.");
    } catch (error) {
      setPesanPassword(error instanceof Error ? error.message : "Gagal mengganti password.");
    } finally {
      setSedangPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <p className="micro">Akun</p>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Pengaturan Akun
      </h1>

      <section className="card mt-5 p-5">
        <h2 className="font-display text-lg font-semibold">Nama pengguna</h2>
        {backend.mode === "demo" && (
          <p className="mt-1 text-xs text-muted">Mode demo menyimpan nama pada browser ini.</p>
        )}
        <form onSubmit={simpanNama} className="mt-4 space-y-3">
          <div>
            <label htmlFor="nama-akun" className="micro">Nama</label>
            <input
              id="nama-akun"
              className="input mt-1.5"
              value={nama}
              maxLength={60}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </div>
          {pesanNama && (
            <p className="rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
              {pesanNama}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={sedangNama}>
            {sedangNama ? "Menyimpan…" : "Simpan nama"}
          </button>
        </form>
      </section>

      <section className="card mt-5 p-5">
        <h2 className="font-display text-lg font-semibold">Ganti password</h2>
        {backend.mode === "demo" && (
          <p className="mt-1 text-xs text-muted">
            Password demo awal adalah <code>GantiSaya123!</code>.
          </p>
        )}
        <form onSubmit={simpanPassword} className="mt-4 space-y-3">
          <div>
            <label htmlFor="password-lama" className="micro">Password lama</label>
            <input
              id="password-lama"
              type="password"
              autoComplete="current-password"
              className="input mt-1.5"
              value={passwordLama}
              onChange={(e) => setPasswordLama(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="password-baru" className="micro">Password baru</label>
            <input
              id="password-baru"
              type="password"
              autoComplete="new-password"
              className="input mt-1.5"
              value={passwordBaru}
              minLength={6}
              onChange={(e) => setPasswordBaru(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="konfirmasi-password" className="micro">Konfirmasi password baru</label>
            <input
              id="konfirmasi-password"
              type="password"
              autoComplete="new-password"
              className="input mt-1.5"
              value={konfirmasi}
              minLength={6}
              onChange={(e) => setKonfirmasi(e.target.value)}
              required
            />
          </div>
          {pesanPassword && (
            <p className="rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
              {pesanPassword}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={sedangPassword}>
            {sedangPassword ? "Memperbarui…" : "Ganti password"}
          </button>
        </form>
      </section>
    </div>
  );
}
