"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "./session-provider";
import { formatRupiah } from "@/lib/format";
import { KATEGORI } from "@/lib/menu-seed";
import type { MenuItem } from "@/lib/types";

interface Draft {
  nama: string;
  kategori: string;
  harga: string;
}

const DRAFT_KOSONG: Draft = { nama: "", kategori: KATEGORI[0], harga: "" };

export function MenuManager() {
  const { backend, user } = useSession();
  const admin = user?.role === "admin";

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cari, setCari] = useState("");
  const [baru, setBaru] = useState<Draft>(DRAFT_KOSONG);
  const [menyimpan, setMenyimpan] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draftEdit, setDraftEdit] = useState<Draft>(DRAFT_KOSONG);
  const [sibukId, setSibukId] = useState<string | null>(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    try {
      setMenu(await backend.listMenu({ includeInactive: true }));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat menu.");
    } finally {
      setMemuat(false);
    }
  }, [backend]);

  useEffect(() => {
    void muat();
  }, [muat]);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return q ? menu.filter((m) => m.nama.toLowerCase().includes(q)) : menu;
  }, [menu, cari]);

  const grup = useMemo(() => {
    const urutan = [...KATEGORI, ...Array.from(new Set(menu.map((m) => m.kategori)))].filter(
      (k, i, arr) => arr.indexOf(k) === i,
    );
    return urutan
      .map((k) => ({ kategori: k, items: daftar.filter((m) => m.kategori === k) }))
      .filter((g) => g.items.length > 0);
  }, [daftar, menu]);

  async function simpanBaru(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    const harga = Number(baru.harga);
    if (!baru.nama.trim()) return setGalat("Nama menu wajib diisi.");
    if (!Number.isFinite(harga) || harga < 0) return setGalat("Harga tidak valid.");
    setMenyimpan(true);
    try {
      const item = await backend.createMenuItem({
        nama: baru.nama,
        kategori: baru.kategori,
        harga,
        tersedia: true,
        aktif: true,
      });
      setMenu((list) => [...list, item]);
      setBaru({ ...DRAFT_KOSONG, kategori: baru.kategori });
      setInfo(`"${item.nama}" ditambahkan.`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menambah menu.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function ubah(item: MenuItem, patch: Partial<MenuItem>) {
    setSibukId(item.id);
    setGalat(null);
    setInfo(null);
    try {
      await backend.updateMenuItem(item.id, patch);
      setMenu((list) => list.map((m) => (m.id === item.id ? { ...m, ...patch } : m)));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan menu.");
    } finally {
      setSibukId(null);
    }
  }

  async function simpanEdit(item: MenuItem) {
    const harga = Number(draftEdit.harga);
    if (!draftEdit.nama.trim()) return setGalat("Nama menu wajib diisi.");
    if (!Number.isFinite(harga) || harga < 0) return setGalat("Harga tidak valid.");
    await ubah(item, {
      nama: draftEdit.nama.trim(),
      kategori: draftEdit.kategori,
      harga: Math.trunc(harga),
    });
    setEditId(null);
    setInfo(`"${draftEdit.nama.trim()}" diperbarui.`);
  }

  async function toggleTersedia(item: MenuItem) {
    setSibukId(item.id);
    setGalat(null);
    setInfo(null);
    try {
      await backend.setMenuTersedia(item.id, !item.tersedia);
      setMenu((list) =>
        list.map((m) => (m.id === item.id ? { ...m, tersedia: !item.tersedia } : m)),
      );
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal mengubah status menu.");
    } finally {
      setSibukId(null);
    }
  }

  if (!admin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <p className="micro">Status menu</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Ketersediaan Menu
        </h1>
        <p className="mt-1 text-sm text-muted">
          Tandai menu yang habis supaya tidak bisa dipesan. Nama dan harga hanya bisa diubah admin.
        </p>

        {galat && (
          <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
            {galat}
          </p>
        )}

        <div className="mt-5 flex items-center gap-3">
          <input
            type="search"
            className="input sm:max-w-xs"
            placeholder="Cari menu…"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            aria-label="Cari menu"
          />
          <span className="text-xs text-muted">{daftar.length} tampil</span>
        </div>

        {memuat ? (
          <p className="mt-6 text-sm text-muted">Memuat menu…</p>
        ) : grup.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Tidak ada menu yang cocok.</p>
        ) : (
          <div className="mt-5 space-y-6">
            {grup.map((g) => (
              <section key={g.kategori}>
                <div className="flex items-baseline justify-between border-b border-line pb-1.5">
                  <h2 className="font-display text-base font-semibold">{g.kategori}</h2>
                  <span className="micro">{g.items.length} menu</span>
                </div>
                <ul className="divide-y divide-line">
                  {g.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{item.nama}</p>
                        <p className="num text-xs text-muted">{formatRupiah(item.harga)}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          item.tersedia ? "bg-olive/10 text-olive" : "bg-accentSoft text-accent"
                        }`}
                      >
                        {item.tersedia ? "Tersedia" : "Habis"}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm flex-none"
                        disabled={sibukId === item.id}
                        onClick={() => toggleTersedia(item)}
                      >
                        {item.tersedia ? "Tandai habis" : "Tersedia lagi"}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="micro">Admin</p>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Kelola Menu
      </h1>
      <p className="mt-1 text-sm text-muted">
        {menu.length} menu · ubah harga berlaku untuk pesanan baru saja.
      </p>

      <form onSubmit={simpanBaru} className="card mt-5 grid gap-3 p-4 sm:grid-cols-[1.6fr_1fr_0.9fr_auto]">
        <div>
          <label htmlFor="menu-nama" className="micro">
            Nama menu
          </label>
          <input
            id="menu-nama"
            className="input mt-1.5"
            placeholder="misal: Bakmie Yamin"
            value={baru.nama}
            onChange={(e) => setBaru({ ...baru, nama: e.target.value })}
            maxLength={80}
          />
        </div>
        <div>
          <label htmlFor="menu-kategori" className="micro">
            Kategori
          </label>
          <select
            id="menu-kategori"
            className="input mt-1.5"
            value={baru.kategori}
            onChange={(e) => setBaru({ ...baru, kategori: e.target.value })}
          >
            {KATEGORI.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="menu-harga" className="micro">
            Harga
          </label>
          <input
            id="menu-harga"
            type="number"
            min={0}
            step={500}
            inputMode="numeric"
            className="input mt-1.5"
            placeholder="18000"
            value={baru.harga}
            onChange={(e) => setBaru({ ...baru, harga: e.target.value })}
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn btn-primary w-full" disabled={menyimpan}>
            {menyimpan ? "Menyimpan…" : "Tambah"}
          </button>
        </div>
      </form>

      {(galat || info) && (
        <p
          className={`mt-4 rounded-card px-3 py-2 text-sm ${
            galat
              ? "border border-accent/40 bg-accentSoft/50"
              : "border border-olive/30 bg-olive/5 text-olive"
          }`}
        >
          {galat ?? info}
        </p>
      )}

      <div className="mt-5 flex items-center gap-3">
        <input
          type="search"
          className="input sm:max-w-xs"
          placeholder="Cari menu…"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          aria-label="Cari menu"
        />
        <span className="text-xs text-muted">{daftar.length} tampil</span>
      </div>

      {memuat ? (
        <p className="mt-6 text-sm text-muted">Memuat menu…</p>
      ) : grup.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Tidak ada menu yang cocok.</p>
      ) : (
        <div className="mt-5 space-y-6">
          {grup.map((g) => (
            <section key={g.kategori}>
              <div className="flex items-baseline justify-between border-b border-line pb-1.5">
                <h2 className="font-display text-base font-semibold">{g.kategori}</h2>
                <span className="micro">{g.items.length} menu</span>
              </div>

              <ul className="divide-y divide-line">
                {g.items.map((item) => {
                  const sibuk = sibukId === item.id;
                  const mengedit = editId === item.id;
                  if (mengedit) {
                    return (
                      <li key={item.id} className="grid gap-2 py-3 sm:grid-cols-[1.5fr_1fr_0.8fr_auto]">
                        <input
                          className="input"
                          value={draftEdit.nama}
                          onChange={(e) => setDraftEdit({ ...draftEdit, nama: e.target.value })}
                          aria-label="Nama menu"
                        />
                        <select
                          className="input"
                          value={draftEdit.kategori}
                          onChange={(e) => setDraftEdit({ ...draftEdit, kategori: e.target.value })}
                          aria-label="Kategori"
                        >
                          {[...KATEGORI, draftEdit.kategori]
                            .filter((k, i, arr) => arr.indexOf(k) === i)
                            .map((k) => (
                              <option key={k} value={k}>
                                {k}
                              </option>
                            ))}
                        </select>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          className="input"
                          value={draftEdit.harga}
                          onChange={(e) => setDraftEdit({ ...draftEdit, harga: e.target.value })}
                          aria-label="Harga"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={sibuk}
                            onClick={() => simpanEdit(item)}
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setEditId(null);
                              setGalat(null);
                            }}
                          >
                            Batal
                          </button>
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={item.id}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${
                        item.aktif ? "" : "opacity-55"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">
                          {item.nama}
                          {!item.aktif && <span className="micro ml-2">nonaktif</span>}
                        </p>
                        {!item.tersedia && item.aktif && (
                          <p className="text-[11px] text-accent">sedang habis</p>
                        )}
                      </div>

                      <span className="num w-24 text-right text-sm">{formatRupiah(item.harga)}</span>

                      <div className="flex flex-none flex-wrap gap-1.5">
                        {item.aktif && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={sibuk}
                            onClick={() => toggleTersedia(item)}
                          >
                            {item.tersedia ? "Tandai habis" : "Tersedia lagi"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setEditId(item.id);
                            setDraftEdit({
                              nama: item.nama,
                              kategori: item.kategori,
                              harga: String(item.harga),
                            });
                            setGalat(null);
                            setInfo(null);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm text-muted"
                          disabled={sibuk}
                          onClick={() => {
                            const yakin = item.aktif
                              ? window.confirm(
                                  `Nonaktifkan "${item.nama}"? Menu ini tidak akan muncul di layar pesanan.`,
                                )
                              : true;
                            if (yakin) void ubah(item, { aktif: !item.aktif });
                          }}
                        >
                          {item.aktif ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
