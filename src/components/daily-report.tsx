"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "./session-provider";
import { formatRupiah, formatTanggal, todayWib } from "@/lib/format";
import { rekapHarian } from "@/lib/rekap";
import { unduhPdfRekap } from "@/lib/pdf-rekap";
import { METODE_LABEL, TIPE_LABEL, type MetodeBayar, type Order } from "@/lib/types";

export function DailyReport() {
  const { backend } = useSession();
  const [tanggal, setTanggal] = useState(todayWib());
  const [orders, setOrders] = useState<Order[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangPdf, setSedangPdf] = useState(false);

  const muat = useCallback(
    async (tgl: string) => {
      setMemuat(true);
      setGalat(null);
      try {
        setOrders(await backend.listOrders(tgl));
      } catch (e) {
        setGalat(e instanceof Error ? e.message : "Gagal memuat rekap.");
      } finally {
        setMemuat(false);
      }
    },
    [backend],
  );

  useEffect(() => {
    void muat(tanggal);
  }, [muat, tanggal]);

  const rekap = useMemo(() => rekapHarian(orders), [orders]);
  const maksimal = rekap.terlaris[0]?.jumlah ?? 1;

  function unduhCsv() {
    const kepala = [
      "tanggal",
      "jam",
      "antrean",
      "tipe",
      "nama_pelanggan",
      "menu",
      "jumlah",
      "harga_satuan",
      "subtotal",
      "status",
      "status_bayar",
      "metode_bayar",
      "total_pesanan",
    ];
    const baris: string[] = [kepala.join(",")];
    for (const order of orders) {
      const jam = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(order.dibuat_pada));
      for (const item of order.items) {
        baris.push(
          [
            order.tanggal,
            jam,
            order.nomor_antrean,
            TIPE_LABEL[order.tipe],
            order.nama_pelanggan ?? "",
            item.nama_menu,
            item.jumlah,
            item.harga_satuan,
            item.subtotal,
            order.status,
            order.status_bayar,
            order.metode_bayar ? METODE_LABEL[order.metode_bayar] : "",
            order.total,
          ]
            .map((sel) => {
              const teks = String(sel);
              return /[",\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks;
            })
            .join(","),
        );
      }
    }
    const blob = new Blob([`\uFEFF${baris.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-bakmie-ligan-${tanggal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function unduhPdf() {
    setSedangPdf(true);
    setGalat(null);
    try {
      await unduhPdfRekap(tanggal, orders, rekap);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat laporan PDF.");
    } finally {
      setSedangPdf(false);
    }
  }

  const kartu = [
    { label: "Pesanan", nilai: String(rekap.jumlahPesanan), catatan: `${rekap.totalItem} item terjual` },
    { label: "Omzet lunas", nilai: formatRupiah(rekap.omzet), catatan: "hanya pesanan lunas" },
    {
      label: "Belum dibayar",
      nilai: formatRupiah(rekap.belumBayar),
      catatan: "tagihan berjalan",
    },
    {
      label: "Dibatalkan",
      nilai: String(rekap.pesananDibatalkan),
      catatan: "tidak dihitung omzet",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="micro">Rekap harian</p>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Rekap Hari Ini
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
        <button type="button" className="btn btn-sm" onClick={() => setTanggal(todayWib())}>
          Hari ini
        </button>
        <button
          type="button"
          className="btn btn-sm ml-auto"
          onClick={unduhCsv}
          disabled={!orders.length}
        >
          Ekspor CSV
        </button>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => void unduhPdf()}
          disabled={memuat || sedangPdf}
        >
          {sedangPdf ? "Membuat PDF…" : "Ekspor PDF"}
        </button>
      </div>

      <p className="mt-2 text-sm text-muted">{formatTanggal(tanggal)}</p>

      {galat && (
        <p className="mt-4 rounded-card border border-accent/40 bg-accentSoft/50 px-3 py-2 text-sm">
          {galat}
        </p>
      )}

      {memuat ? (
        <div className="mt-5 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-card border border-line bg-card/60" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {kartu.map((k) => (
              <div key={k.label} className="card p-4">
                <p className="micro">{k.label}</p>
                <p className="num mt-1.5 font-display text-2xl font-semibold leading-none">
                  {k.nilai}
                </p>
                <p className="mt-1.5 text-[11px] text-muted">{k.catatan}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <section>
              <h2 className="font-display text-base font-semibold">Rincian metode bayar</h2>
              <div className="mt-3 border-y border-line py-2">
                {(Object.keys(METODE_LABEL) as MetodeBayar[]).map((metode) => (
                  <div key={metode} className="leaders py-1 text-sm">
                    <span>{METODE_LABEL[metode]}</span>
                    <span className="dots" />
                    <span className="num">{formatRupiah(rekap.perMetode[metode])}</span>
                  </div>
                ))}
                <div className="rule-dashed mt-2 pt-2">
                  <div className="leaders text-sm font-medium">
                    <span>Total lunas</span>
                    <span className="dots" />
                    <span className="num">{formatRupiah(rekap.omzet)}</span>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Omzet dihitung dari pesanan berstatus lunas dan tidak dibatalkan.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-semibold">Menu terlaris</h2>
              {rekap.terlaris.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Belum ada item terjual pada tanggal ini.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {rekap.terlaris.map((item) => (
                    <li key={item.nama}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate">{item.nama}</span>
                        <span className="num flex-none text-muted">{item.jumlah} porsi</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${Math.max(6, (item.jumlah / maksimal) * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {orders.length === 0 && (
            <div className="mt-8 rounded-card border border-dashed border-line px-4 py-10 text-center">
              <p className="text-sm text-muted">Belum ada pesanan pada {formatTanggal(tanggal)}.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
