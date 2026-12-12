import seed from "../../data/menu.json";
import type { MenuItem } from "./types";

export const KATEGORI: string[] = ["Aneka Bakmie", "Aneka Kwetiau", "Aneka Nasi", "Lain-lainnya", "Minuman"];

interface SeedItem {
  nama: string;
  kategori: string;
  harga: number;
}

/** Daftar menu dari menu-bakmie-ligan.md (57 item). */
export const MENU_SEED: SeedItem[] = seed.items;

/** Bentuk MenuItem lengkap dari seed — dipakai mode demo dan skrip seed. */
export function menuSeedItems(): MenuItem[] {
  return MENU_SEED.map((item) => ({
    id: slugId(item.kategori, item.nama),
    nama: item.nama,
    kategori: item.kategori,
    harga: item.harga,
    tersedia: true,
    aktif: true,
  }));
}

function slugId(kategori: string, nama: string): string {
  return `${kategori}::${nama}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
