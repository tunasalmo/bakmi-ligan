"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "./session-provider";
import { formatAntrean, formatJam, formatRupiah, formatTanggal } from "@/lib/format";
import {
  BAYAR_LABEL,
  METODE_LABEL,
  STATUS_LABEL,
  TIPE_LABEL,
  type MetodeBayar,
  type Order,
} from "@/lib/types";

export function OrderDetail() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { backend } = useSession();
  const [order, setOrder] = useState<Order | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    try {
      const data = await backend.getOrder(id);
      if (!data) setGalat("Pesanan tidak ditemukan.");
      setOrder(data);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat pesanan.");
    } finally {
      setMemuat(false);
    }
  }, [backend, id]);

  useEffect(() => {
    void muat();
  }, [muat]);

  async function ubah(fn: () => Promise<void>) {
    setSibuk(true);
    setGalat(null);
    try {
      await fn();
      await muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan perubahan.");
    } finally {
      setSibuk(false);
    }
  }

  if (memuat) {
    return <div className="mx-auto max-w-2xl px-4 py-10 text-sm text-muted">Memuat pesanan…</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-muted">{galat ?? "Pesanan tidak ditemukan."}</p>
        <Link href="/riwayat" className="btn btn-sm mt-4">
          ← Riwayat
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/riwayat" className="text-sm text-muted hover:text-ink">
          ← Riwayat
        </Link>
        <p className="micro">{STATUS_LABEL[order.status]}</p>
      </div>

      <article className="card mt-4 p-5 shadow-soft sm:p-7">
        <header className="text-center">
          <p className="micro">Bakmie Ligan · nota</p>
          <h1 className="num mt-1 font-display text-3xl font-semibold">
            #{formatAntrean(order.nomor_antrean)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatTanggal(order.tanggal)} · {formatJam(order.dibuat_pada)} WIB
          </p>
        </header>

        <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-1 border-y border-line py-2 text-xs text-muted">
          <span>{TIPE_LABEL[order.tipe]}</span>
          <span>{order.nama_pelanggan ?? "tanpa nama"}</span>
          <span className={order.status_bayar === "lunas" ? "text-olive" : "text-accent"}>
            {BAYAR_LABEL[order.status_bayar]}
            {order.metode_bayar ? ` · ${METODE_LABEL[order.metode_bayar]}` : ""}
          </span>
        </div>

        <ul className="mt-4 space-y-2">
          {order.items.map((item) => (
            <li key={item.id}>
              <div className="leaders text-sm">
                <span className="min-w-0">
                  <span className="num mr-1 text-muted">{item.jumlah}×</span>
                  {item.nama_menu}
                </span>
                <span className="dots" />
                <span className="num flex-none">{formatRupiah(item.subtotal)}</span>
              </div>
              {item.catatan && <p className="text-xs text-muted">catatan: {item.catatan}</p>}
              {item.jumlah > 1 && (
                <p className="num text-[11px] text-muted">
                  @ {formatRupiah(item.harga_satuan)}
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="rule-dashed mt-4 pt-3">
          <div className="flex items-baseline justify-between">
            <span className="micro">Total</span>
            <span className="num font-display text-2xl font-semibold">
              {formatRupiah(order.total)}
            </span>
          </div>
        </div>
      </article>

      {galat && (
        <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
          {galat}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {order.status === "diproses" && order.status_bayar === "belum_bayar" &&
          (Object.keys(METODE_LABEL) as MetodeBayar[]).map((metode) => (
            <button
              key={metode}
              type="button"
              className="btn btn-sm"
              disabled={sibuk}
              onClick={() =>
                ubah(async () => {
                  await backend.updateOrderPayment(order.id, "lunas", metode);
                })
              }
            >
              Lunas {METODE_LABEL[metode]}
            </button>
          ))}

        {order.status === "diproses" && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={sibuk}
              onClick={() =>
                ubah(async () => {
                  await backend.updateOrderStatus(order.id, "selesai");
                })
              }
            >
              Tandai selesai
            </button>
            <button
              type="button"
              className="btn btn-sm text-muted"
              disabled={sibuk}
              onClick={() => {
                if (!window.confirm("Batalkan pesanan ini? Pesanan tetap tercatat.")) return;
                void ubah(async () => {
                  await backend.updateOrderStatus(order.id, "dibatalkan");
                });
              }}
            >
              Batalkan
            </button>
          </>
        )}

        {order.status === "selesai" && order.status_bayar === "belum_bayar" && (
          <p className="text-xs text-accent">Pesanan selesai tetapi belum ditandai lunas.</p>
        )}
      </div>
    </div>
  );
}
