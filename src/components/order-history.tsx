"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "./session-provider";
import {
  formatAntrean,
  formatJam,
  formatRupiah,
  formatTanggal,
  formatTanggalSingkat,
  todayWib,
} from "@/lib/format";
import { BAYAR_LABEL, STATUS_LABEL, type Order } from "@/lib/types";

export function OrderHistory() {
  const { backend } = useSession();
  const [tanggal, setTanggal] = useState(todayWib());
  const [orders, setOrders] = useState<Order[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  const muat = useCallback(
    async (tgl: string) => {
      setMemuat(true);
      setGalat(null);
      try {
        setOrders(await backend.listOrders(tgl));
      } catch (e) {
        setGalat(e instanceof Error ? e.message : "Gagal memuat riwayat.");
      } finally {
        setMemuat(false);
      }
    },
    [backend],
  );

  useEffect(() => {
    void muat(tanggal);
  }, [muat, tanggal]);

  const lunas = orders.filter((o) => o.status !== "dibatalkan" && o.status_bayar === "lunas");
  const omzet = lunas.reduce((t, o) => t + o.total, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="micro">Riwayat</p>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Riwayat Pesanan
      </h1>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="micro">Tanggal</span>
          <input
            type="date"
            className="input w-auto"
            value={tanggal}
            max={todayWib()}
            onChange={(e) => e.target.value && setTanggal(e.target.value)}
          />
        </label>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn-sm" onClick={() => setTanggal(todayWib())}>
            Hari ini
          </button>
        </div>
      </div>

      <p className="mt-2 text-sm text-muted">{formatTanggal(tanggal)}</p>

      <div className="mt-4 grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
        <div>
          <p className="num font-display text-xl font-semibold">{orders.length}</p>
          <p className="micro">Pesanan</p>
        </div>
        <div>
          <p className="num font-display text-xl font-semibold">{lunas.length}</p>
          <p className="micro">Lunas</p>
        </div>
        <div>
          <p className="num font-display text-xl font-semibold">{formatRupiah(omzet)}</p>
          <p className="micro">Omzet lunas</p>
        </div>
      </div>

      {galat && (
        <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
          {galat}
        </p>
      )}

      {memuat ? (
        <div className="mt-5 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-card border border-line bg-card/60" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-line px-4 py-12 text-center">
          <p className="font-display text-lg">Tidak ada pesanan</p>
          <p className="mt-1 text-sm text-muted">
            Belum ada pesanan tercatat pada {formatTanggalSingkat(tanggal)}.
          </p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/riwayat/${order.id}`}
                className="flex items-center gap-4 py-3 transition-colors hover:bg-ink/[0.03]"
              >
                <span className="num w-12 flex-none font-display text-xl font-semibold">
                  {formatAntrean(order.nomor_antrean)}
                </span>
                <span className="num w-12 flex-none text-xs text-muted">
                  {formatJam(order.dibuat_pada)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {order.items.map((i) => `${i.jumlah}× ${i.nama_menu}`).join(", ") || "—"}
                </span>
                <span className="flex flex-none items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      order.status === "dibatalkan"
                        ? "bg-ink/5 text-muted"
                        : order.status === "selesai"
                          ? "bg-olive/10 text-olive"
                          : "border border-line text-ink"
                    }`}
                  >
                    {STATUS_LABEL[order.status]}
                  </span>
                  <span
                    className={`hidden rounded-full px-2 py-0.5 text-[11px] sm:inline ${
                      order.status_bayar === "lunas"
                        ? "bg-olive/10 text-olive"
                        : "bg-accentSoft text-accent"
                    }`}
                  >
                    {BAYAR_LABEL[order.status_bayar]}
                  </span>
                  <span className="num w-24 text-right text-sm">{formatRupiah(order.total)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
