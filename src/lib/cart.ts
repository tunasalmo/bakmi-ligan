import type { MenuItem } from "./types";

export interface CartLine {
  menu_item_id: string;
  nama: string;
  harga: number;
  jumlah: number;
  catatan: string;
}

export const MAKS_JUMLAH = 99;

/** Tambah menu ke keranjang; menu yang sama digabung jumlahnya. */
export function addToCart(lines: CartLine[], item: MenuItem, tambahan = 1): CartLine[] {
  const ada = lines.find((l) => l.menu_item_id === item.id);
  if (ada) return setJumlah(lines, item.id, ada.jumlah + tambahan);
  return [
    ...lines,
    { menu_item_id: item.id, nama: item.nama, harga: item.harga, jumlah: clamp(tambahan), catatan: "" },
  ];
}

export function setJumlah(lines: CartLine[], menuItemId: string, jumlah: number): CartLine[] {
  const n = clamp(jumlah);
  if (n <= 0) return hapusBaris(lines, menuItemId);
  return lines.map((l) => (l.menu_item_id === menuItemId ? { ...l, jumlah: n } : l));
}

export function ubahJumlah(lines: CartLine[], menuItemId: string, delta: number): CartLine[] {
  const ada = lines.find((l) => l.menu_item_id === menuItemId);
  if (!ada) return lines;
  return setJumlah(lines, menuItemId, ada.jumlah + delta);
}

export function setCatatan(lines: CartLine[], menuItemId: string, catatan: string): CartLine[] {
  return lines.map((l) => (l.menu_item_id === menuItemId ? { ...l, catatan } : l));
}

export function hapusBaris(lines: CartLine[], menuItemId: string): CartLine[] {
  return lines.filter((l) => l.menu_item_id !== menuItemId);
}

export function totalKeranjang(lines: CartLine[]): number {
  return lines.reduce((jumlah, l) => jumlah + l.harga * l.jumlah, 0);
}

export function jumlahItem(lines: CartLine[]): number {
  return lines.reduce((jumlah, l) => jumlah + l.jumlah, 0);
}

function clamp(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAKS_JUMLAH, Math.max(0, Math.trunc(n)));
}
