import { describe, expect, it } from "vitest";
import { rekapHarian } from "@/lib/rekap";
import type { Order, OrderItem } from "@/lib/types";

let urut = 0;

function item(nama: string, harga: number, jumlah: number): OrderItem {
  urut += 1;
  return {
    id: `i${urut}`,
    menu_item_id: `m${urut}`,
    nama_menu: nama,
    harga_satuan: harga,
    jumlah,
    catatan: null,
    subtotal: harga * jumlah,
  };
}

function pesanan(over: Partial<Order> & { items: OrderItem[] }): Order {
  urut += 1;
  const total = over.items.reduce((t, i) => t + i.subtotal, 0);
  return {
    id: `o${urut}`,
    nomor_antrean: urut,
    tanggal: "2026-12-10",
    nama_pelanggan: null,
    tipe: "dine_in",
    status: "diproses",
    status_bayar: "belum_bayar",
    metode_bayar: null,
    total,
    dibuat_oleh: "u1",
    dibuat_pada: "2026-12-10T04:00:00.000Z",
    ...over,
  };
}

describe("rekap harian", () => {
  it("mengabaikan pesanan dibatalkan dari jumlah dan omzet", () => {
    const rekap = rekapHarian([
      pesanan({
        items: [item("Bakmie Ayam", 15000, 2)],
        status_bayar: "lunas",
        metode_bayar: "tunai",
      }),
      pesanan({ items: [item("Bakmie Yamin", 15000, 1)], status: "dibatalkan" }),
    ]);

    expect(rekap.jumlahPesanan).toBe(1);
    expect(rekap.pesananDibatalkan).toBe(1);
    expect(rekap.omzet).toBe(30000);
    expect(rekap.belumBayar).toBe(0);
    expect(rekap.totalItem).toBe(2);
  });

  it("omzet hanya dari pesanan lunas, sisa masuk belum dibayar", () => {
    const rekap = rekapHarian([
      pesanan({ items: [item("Bakmie Spesial", 18000, 1)], status_bayar: "lunas", metode_bayar: "qris" }),
      pesanan({ items: [item("Nasi Goreng", 20000, 1)] }),
    ]);

    expect(rekap.omzet).toBe(18000);
    expect(rekap.belumBayar).toBe(20000);
    expect(rekap.perMetode.qris).toBe(18000);
    expect(rekap.perMetode.tunai).toBe(0);
  });

  it("tidak menghitung metode bayar kosong", () => {
    const rekap = rekapHarian([
      pesanan({ items: [item("Es Teh Manis", 5000, 2)], status_bayar: "lunas", metode_bayar: null }),
    ]);
    expect(rekap.omzet).toBe(10000);
    expect(rekap.perMetode).toEqual({ tunai: 0, qris: 0, transfer: 0 });
  });

  it("mengurutkan menu terlaris dan membatasi lima", () => {
    const rekap = rekapHarian([
      pesanan({
        items: [
          item("A", 10000, 1),
          item("B", 10000, 3),
          item("C", 10000, 2),
          item("D", 10000, 1),
          item("E", 10000, 1),
          item("F", 10000, 1),
        ],
      }),
    ]);

    expect(rekap.terlaris.map((t) => t.nama)).toEqual(["B", "C", "A", "D", "E"]);
    expect(rekap.terlaris[0].jumlah).toBe(3);
    expect(rekap.terlaris[0].omzet).toBe(30000);
  });

  it("menggabungkan menu sama dari beberapa pesanan", () => {
    const rekap = rekapHarian([
      pesanan({ items: [item("Bakmie Ayam", 15000, 2)] }),
      pesanan({ items: [item("Bakmie Ayam", 15000, 1)] }),
    ]);
    expect(rekap.terlaris).toHaveLength(1);
    expect(rekap.terlaris[0].jumlah).toBe(3);
    expect(rekap.terlaris[0].omzet).toBe(45000);
  });

  it("rekap kosong aman", () => {
    const rekap = rekapHarian([]);
    expect(rekap).toMatchObject({
      jumlahPesanan: 0,
      omzet: 0,
      belumBayar: 0,
      terlaris: [],
      totalItem: 0,
    });
  });
});
