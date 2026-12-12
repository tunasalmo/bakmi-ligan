import type { MetodeBayar, Order } from "./types";

export interface MenuTerlaris {
  nama: string;
  jumlah: number;
  omzet: number;
}

export interface RekapHarian {
  jumlahPesanan: number;
  pesananDibatalkan: number;
  omzet: number;
  belumBayar: number;
  perMetode: Record<MetodeBayar, number>;
  terlaris: MenuTerlaris[];
  totalItem: number;
}

/**
 * Rekap harian mengikuti PRD:
 * - jumlah pesanan tidak termasuk yang dibatalkan
 * - omzet hanya dari pesanan lunas dan tidak dibatalkan
 * - menu terlaris dari pesanan yang tidak dibatalkan
 */
export function rekapHarian(orders: Order[]): RekapHarian {
  const perMetode: Record<MetodeBayar, number> = { tunai: 0, qris: 0, transfer: 0 };
  const petaMenu = new Map<string, MenuTerlaris>();

  let jumlahPesanan = 0;
  let pesananDibatalkan = 0;
  let omzet = 0;
  let belumBayar = 0;
  let totalItem = 0;

  for (const order of orders) {
    if (order.status === "dibatalkan") {
      pesananDibatalkan += 1;
      continue;
    }

    jumlahPesanan += 1;

    if (order.status_bayar === "lunas") {
      omzet += order.total;
      if (order.metode_bayar) perMetode[order.metode_bayar] += order.total;
    } else {
      belumBayar += order.total;
    }

    for (const item of order.items) {
      totalItem += item.jumlah;
      const sebelumnya = petaMenu.get(item.nama_menu);
      if (sebelumnya) {
        sebelumnya.jumlah += item.jumlah;
        sebelumnya.omzet += item.subtotal;
      } else {
        petaMenu.set(item.nama_menu, {
          nama: item.nama_menu,
          jumlah: item.jumlah,
          omzet: item.subtotal,
        });
      }
    }
  }

  const terlaris = [...petaMenu.values()]
    .sort((a, b) => b.jumlah - a.jumlah || b.omzet - a.omzet || a.nama.localeCompare(b.nama))
    .slice(0, 5);

  return { jumlahPesanan, pesananDibatalkan, omzet, belumBayar, perMetode, terlaris, totalItem };
}
