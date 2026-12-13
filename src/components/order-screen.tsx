"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "./session-provider";
import {
  addToCart,
  hapusBaris,
  jumlahItem,
  setCatatan,
  totalKeranjang,
  ubahJumlah,
  type CartLine,
} from "@/lib/cart";
import { formatAntrean, formatRupiah, formatTanggal, todayWib } from "@/lib/format";
import { KATEGORI } from "@/lib/menu-seed";
import { TIPE_LABEL, type MenuItem, type Order, type TipePesanan } from "@/lib/types";

const SEMUA = "Semua";

export function OrderScreen() {
  const { backend, user } = useSession();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState<string>(SEMUA);
  const [keranjang, setKeranjang] = useState<CartLine[]>([]);
  const [nama, setNama] = useState("");
  const [tipe, setTipe] = useState<TipePesanan>("dine_in");
  const [menyimpan, setMenyimpan] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [tersimpan, setTersimpan] = useState<Order | null>(null);
  const hariIni = todayWib();

  useEffect(() => {
    let hidup = true;
    setMemuat(true);
    backend
      .listMenu()
      .then((data) => hidup && setMenu(data))
      .catch((e) => hidup && setGalat(e instanceof Error ? e.message : "Gagal memuat menu."))
      .finally(() => hidup && setMemuat(false));
    return () => {
      hidup = false;
    };
  }, [backend]);

  const terfilter = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (kategori === SEMUA || m.kategori === kategori) &&
        (!q || m.nama.toLowerCase().includes(q)),
    );
  }, [menu, cari, kategori]);

  const grupKategori = useMemo(() => {
    const urutan = [...KATEGORI, ...Array.from(new Set(menu.map((m) => m.kategori)))].filter(
      (k, i, arr) => arr.indexOf(k) === i,
    );
    return urutan
      .map((k) => ({ kategori: k, items: terfilter.filter((m) => m.kategori === k) }))
      .filter((g) => g.items.length > 0);
  }, [terfilter, menu]);

  const total = totalKeranjang(keranjang);
  const banyakItem = jumlahItem(keranjang);

  function tambah(item: MenuItem) {
    setGalat(null);
    setKeranjang((k) => addToCart(k, item));
  }

  async function simpan() {
    if (!keranjang.length || menyimpan) return;
    setMenyimpan(true);
    setGalat(null);
    try {
      const order = await backend.createOrder({
        items: keranjang.map((l) => ({
          menu_item_id: l.menu_item_id,
          jumlah: l.jumlah,
          catatan: l.catatan,
        })),
        nama_pelanggan: nama.trim() ? nama.trim() : null,
        tipe,
      });
      setTersimpan(order);
      setKeranjang([]);
      setNama("");
      setTipe("dine_in");
      setSheet(false);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan pesanan.");
    } finally {
      setMenyimpan(false);
    }
  }

  const isiKeranjang = (
    <CartBody
      lines={keranjang}
      nama={nama}
      setNama={setNama}
      tipe={tipe}
      setTipe={setTipe}
      total={total}
      menyimpan={menyimpan}
      galat={galat}
      onTambah={(id) => setKeranjang((k) => ubahJumlah(k, id, 1))}
      onKurang={(id) => setKeranjang((k) => ubahJumlah(k, id, -1))}
      onHapus={(id) => setKeranjang((k) => hapusBaris(k, id))}
      onCatatan={(id, teks) => setKeranjang((k) => setCatatan(k, id, teks))}
      onSimpan={simpan}
    />
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-40 pt-5 lg:pb-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Pesanan baru</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Buat Pesanan
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatTanggal(hariIni)} · kasir: {user?.nama}
          </p>
        </div>
        <Link href="/pesanan" className="btn btn-sm">
          Pesanan aktif →
        </Link>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_352px] lg:items-start lg:gap-8">
        <section aria-label="Daftar menu">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="search"
              className="input sm:max-w-xs"
              placeholder="Cari menu… (misal: yamin)"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              aria-label="Cari menu"
            />
            <p className="text-xs text-muted">
              {terfilter.length} menu
              {kategori !== SEMUA ? ` · ${kategori}` : ""}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {[SEMUA, ...KATEGORI].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKategori(k)}
                className={`chip ${kategori === k ? "chip-active" : ""}`}
              >
                {k}
              </button>
            ))}
          </div>

          {galat && !keranjang.length && (
            <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
              {galat}
            </p>
          )}

          {memuat ? (
            <div className="mt-6 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-card border border-line bg-card/60" />
              ))}
            </div>
          ) : grupKategori.length === 0 ? (
            <div className="mt-8 rounded-card border border-dashed border-line px-4 py-10 text-center">
              <p className="text-sm text-muted">
                {menu.length === 0
                  ? "Menu belum ada. Buka Kelola Menu untuk menambah."
                  : "Tidak ada menu yang cocok dengan pencarian."}
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-7">
              {grupKategori.map((grup) => (
                <div key={grup.kategori}>
                  <div className="flex items-baseline justify-between border-b border-line pb-1.5">
                    <h2 className="font-display text-base font-semibold">{grup.kategori}</h2>
                    <span className="micro">{grup.items.length}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {grup.items.map((item) => {
                      const diKeranjang = keranjang.find((l) => l.menu_item_id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => tambah(item)}
                          disabled={!item.tersedia}
                          className="menu-card relative flex min-h-[74px] flex-col items-start justify-between gap-1.5 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <span className="text-sm leading-snug">{item.nama}</span>
                          <span className="num flex w-full items-center justify-between text-xs text-muted">
                            {formatRupiah(item.harga)}
                            {!item.tersedia ? (
                              <span className="micro">Habis</span>
                            ) : (
                              <span className="text-base leading-none text-accent">+</span>
                            )}
                          </span>
                          {diKeranjang && (
                            <span className="num absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-medium text-paper">
                              {diKeranjang.jumlah}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="mt-8 hidden lg:sticky lg:top-24 lg:mt-0 lg:block">{isiKeranjang}</aside>
      </div>

      <button
        type="button"
        onClick={() => setSheet(true)}
        className="floating-cart lg:hidden"
        aria-label={`Buka keranjang, ${banyakItem} item, total ${formatRupiah(total)}`}
        title={`Keranjang · ${formatRupiah(total)}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        >
          <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6" />
          <circle cx="10" cy="20" r="1" />
          <circle cx="18" cy="20" r="1" />
        </svg>
        <span className="floating-cart-badge num">{banyakItem}</span>
      </button>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
          <button
            type="button"
            aria-label="Tutup keranjang"
            className="absolute inset-0 bg-ink/45"
            onClick={() => setSheet(false)}
          />
          <div className="relative max-h-[88vh] w-full overflow-y-auto rounded-t-lg bg-paper p-4 shadow-soft">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Keranjang</h2>
              <button type="button" className="btn btn-sm" onClick={() => setSheet(false)}>
                Tutup
              </button>
            </div>
            {isiKeranjang}
          </div>
        </div>
      )}

      {tersimpan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
          <div className="absolute inset-0 bg-ink/50" />
          <div className="card relative w-full max-w-sm p-6 text-center shadow-soft">
            <p className="micro">Pesanan tersimpan</p>
            <p className="num mt-2 font-display text-5xl font-semibold tracking-tight">
              #{formatAntrean(tersimpan.nomor_antrean)}
            </p>
            <p className="mt-3 text-sm text-muted">
              {TIPE_LABEL[tersimpan.tipe]}
              {tersimpan.nama_pelanggan ? ` · ${tersimpan.nama_pelanggan}` : ""}
            </p>
            <p className="num mt-1 text-xl font-medium">{formatRupiah(tersimpan.total)}</p>
            <div className="mt-6 grid gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setTersimpan(null)}
                autoFocus
              >
                Pesanan berikutnya
              </button>
              <Link href="/pesanan" className="btn">
                Lihat pesanan aktif
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CartProps {
  lines: CartLine[];
  nama: string;
  setNama: (v: string) => void;
  tipe: TipePesanan;
  setTipe: (v: TipePesanan) => void;
  total: number;
  menyimpan: boolean;
  galat: string | null;
  onTambah: (id: string) => void;
  onKurang: (id: string) => void;
  onHapus: (id: string) => void;
  onCatatan: (id: string, teks: string) => void;
  onSimpan: () => void;
}

function CartBody(props: CartProps) {
  const { lines, nama, setNama, tipe, setTipe, total, menyimpan, galat } = props;
  const kosong = lines.length === 0;

  return (
    <div className="card p-4 shadow-soft">
      <div className="flex items-baseline justify-between border-b border-line pb-2">
        <h2 className="font-display text-base font-semibold">Keranjang</h2>
        <span className="micro">{jumlahItem(lines)} item</span>
      </div>

      {kosong ? (
        <p className="px-1 py-8 text-center text-sm text-muted">
          Ketuk menu di sebelah kiri untuk menambah pesanan.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {lines.map((line) => (
            <li key={line.menu_item_id} className="py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm leading-snug">{line.nama}</p>
                  <p className="num mt-0.5 text-xs text-muted">
                    {formatRupiah(line.harga)} × {line.jumlah} ={" "}
                    <span className="text-ink">{formatRupiah(line.harga * line.jumlah)}</span>
                  </p>
                </div>
                <div className="flex flex-none items-center gap-1">
                  <button
                    type="button"
                    className="h-7 w-7 rounded-card border border-line text-sm leading-none"
                    onClick={() => props.onKurang(line.menu_item_id)}
                    aria-label={`Kurangi ${line.nama}`}
                  >
                    −
                  </button>
                  <span className="num w-6 text-center text-sm">{line.jumlah}</span>
                  <button
                    type="button"
                    className="h-7 w-7 rounded-card border border-line text-sm leading-none"
                    onClick={() => props.onTambah(line.menu_item_id)}
                    aria-label={`Tambah ${line.nama}`}
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  className="input py-1.5 text-xs"
                  placeholder="Catatan: tanpa sayur, pedas…"
                  value={line.catatan}
                  onChange={(e) => props.onCatatan(line.menu_item_id, e.target.value)}
                  aria-label={`Catatan untuk ${line.nama}`}
                />
                <button
                  type="button"
                  className="text-xs text-muted underline-offset-2 hover:text-accent hover:underline"
                  onClick={() => props.onHapus(line.menu_item_id)}
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-3 border-t border-line pt-4">
        <div>
          <label htmlFor="nama-pelanggan" className="micro">
            Nama / nomor meja <span className="normal-case tracking-normal">(opsional)</span>
          </label>
          <input
            id="nama-pelanggan"
            className="input mt-1.5"
            placeholder="misal: Meja 3 / Pak Budi"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            maxLength={60}
          />
        </div>

        <div>
          <span className="micro">Tipe pesanan</span>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(["dine_in", "takeaway"] as TipePesanan[]).map((nilai) => (
              <button
                key={nilai}
                type="button"
                onClick={() => setTipe(nilai)}
                className={`btn btn-sm ${
                  tipe === nilai ? "border-ink bg-ink text-paper hover:bg-ink" : ""
                }`}
              >
                {TIPE_LABEL[nilai]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <span className="micro">Total</span>
          <span className="num font-display text-2xl font-semibold">{formatRupiah(total)}</span>
        </div>

        {galat && (
          <p className="rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-xs">
            {galat}
          </p>
        )}

        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={props.onSimpan}
          disabled={kosong || menyimpan}
        >
          {menyimpan ? "Menyimpan…" : "Simpan Pesanan"}
        </button>
      </div>
    </div>
  );
}
