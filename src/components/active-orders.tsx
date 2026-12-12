"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "./session-provider";
import { formatAntrean, formatJam, formatRupiah, formatTanggal, todayWib } from "@/lib/format";
import {
  BAYAR_LABEL,
  METODE_LABEL,
  TIPE_LABEL,
  type MetodeBayar,
  type Order,
} from "@/lib/types";

export function ActiveOrders() {
  const { backend } = useSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [prosesId, setProsesId] = useState<string | null>(null);
  const hariIni = todayWib();

  const muat = useCallback(async () => {
    setGalat(null);
    try {
      const data = await backend.listOrders(hariIni);
      setOrders(data);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat pesanan.");
    } finally {
      setMemuat(false);
    }
  }, [backend, hariIni]);

  useEffect(() => {
    void muat();
  }, [muat]);

  const aktif = orders.filter((o) => o.status === "diproses");
  const belumBayar = aktif
    .filter((o) => o.status_bayar === "belum_bayar")
    .reduce((t, o) => t + o.total, 0);

  async function lunas(order: Order, metode: MetodeBayar) {
    setProsesId(order.id);
    setGalat(null);
    try {
      await backend.updateOrderPayment(order.id, "lunas", metode);
      setOrders((list) =>
        list.map((o) => (o.id === order.id ? { ...o, status_bayar: "lunas", metode_bayar: metode } : o)),
      );
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menandai lunas.");
    } finally {
      setProsesId(null);
    }
  }

  async function selesai(order: Order) {
    setProsesId(order.id);
    setGalat(null);
    try {
      await backend.updateOrderStatus(order.id, "selesai");
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status: "selesai" } : o)));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyelesaikan pesanan.");
    } finally {
      setProsesId(null);
    }
  }

  async function batalkan(order: Order) {
    const yakin = window.confirm(
      `Batalkan pesanan #${formatAntrean(order.nomor_antrean)}? Pesanan tetap tercatat sebagai dibatalkan.`,
    );
    if (!yakin) return;
    setProsesId(order.id);
    setGalat(null);
    try {
      await backend.updateOrderStatus(order.id, "dibatalkan");
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status: "dibatalkan" } : o)));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membatalkan pesanan.");
    } finally {
      setProsesId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="micro">Hari ini · {formatTanggal(hariIni)}</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Pesanan Aktif
        </h1>
        <p className="num text-sm text-muted">
          {aktif.length} pesanan · belum bayar {formatRupiah(belumBayar)}
        </p>
      </div>

      {galat && (
        <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
          {galat}
        </p>
      )}

      {memuat ? (
        <div className="mt-6 space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-card border border-line bg-card/60" />
          ))}
        </div>
      ) : aktif.length === 0 ? (
        <div className="mt-10 rounded-card border border-dashed border-line px-4 py-12 text-center">
          <p className="font-display text-lg">Belum ada pesanan berjalan</p>
          <p className="mt-1 text-sm text-muted">Pesanan baru muncul di sini setelah disimpan.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {aktif.map((order) => {
            const sibuk = prosesId === order.id;
            return (
              <article key={order.id} className="card p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-none text-center">
                    <p className="micro leading-none">Antrean</p>
                    <p className="num mt-1 font-display text-3xl font-semibold leading-none">
                      {formatAntrean(order.nomor_antrean)}
                    </p>
                    <p className="num mt-1 text-[11px] text-muted">{formatJam(order.dibuat_pada)}</p>
                  </div>

                  <div className="min-w-0 flex-1 border-l border-line pl-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full border border-line px-2 py-0.5">
                        {TIPE_LABEL[order.tipe]}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          order.status_bayar === "lunas"
                            ? "bg-olive/10 text-olive"
                            : "bg-accentSoft text-accent"
                        }`}
                      >
                        {BAYAR_LABEL[order.status_bayar]}
                        {order.status_bayar === "lunas" && order.metode_bayar
                          ? ` · ${METODE_LABEL[order.metode_bayar]}`
                          : ""}
                      </span>
                      {order.nama_pelanggan && (
                        <span className="text-muted">{order.nama_pelanggan}</span>
                      )}
                    </div>

                    <ul className="mt-2 space-y-1">
                      {order.items.map((item) => (
                        <li key={item.id} className="text-sm leading-snug">
                          <span className="num mr-1 text-muted">{item.jumlah}×</span>
                          {item.nama_menu}
                          {item.catatan && (
                            <span className="text-xs text-muted"> — {item.catatan}</span>
                          )}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                      <span className="num text-base font-medium">{formatRupiah(order.total)}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {order.status_bayar === "belum_bayar" &&
                          (Object.keys(METODE_LABEL) as MetodeBayar[]).map((metode) => (
                            <button
                              key={metode}
                              type="button"
                              className="btn btn-sm"
                              disabled={sibuk}
                              onClick={() => lunas(order, metode)}
                            >
                              Lunas {METODE_LABEL[metode]}
                            </button>
                          ))}
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={sibuk}
                          onClick={() => selesai(order)}
                        >
                          Selesai
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm text-muted"
                          disabled={sibuk}
                          onClick={() => batalkan(order)}
                        >
                          Batalkan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-8 text-xs leading-relaxed text-muted">
        Pesanan yang sudah selesai atau dibatalkan tetap tersimpan dan bisa dibuka di Riwayat.
      </p>
    </div>
  );
}
