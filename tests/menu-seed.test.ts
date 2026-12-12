import { describe, expect, it } from "vitest";
import { KATEGORI, MENU_SEED, menuSeedItems } from "@/lib/menu-seed";

describe("data menu awal", () => {
  it("berisi 57 menu sesuai PRD", () => {
    expect(MENU_SEED).toHaveLength(57);
  });

  it("lima kategori sesuai PRD", () => {
    const kategori = Array.from(new Set(MENU_SEED.map((m) => m.kategori)));
    expect(kategori.sort()).toEqual([...KATEGORI].sort());
  });

  it("tidak ada nama kembar dalam satu kategori", () => {
    const kunci = MENU_SEED.map((m) => `${m.kategori}::${m.nama.toLowerCase()}`);
    expect(new Set(kunci).size).toBe(MENU_SEED.length);
  });

  it("semua harga bilangan bulat positif", () => {
    for (const item of MENU_SEED) {
      expect(Number.isInteger(item.harga)).toBe(true);
      expect(item.harga).toBeGreaterThan(0);
      expect(item.nama.trim()).toBe(item.nama);
    }
  });

  it("harga sesuai file menu", () => {
    const cari = (nama: string) => MENU_SEED.find((m) => m.nama === nama)?.harga;
    expect(cari("Bakmie Ayam")).toBe(15000);
    expect(cari("Bakmie Spesial Komplit")).toBe(25000);
    expect(cari("Nasi Putih")).toBe(5000);
    expect(cari("Teh Tawar Panas")).toBe(2000);
    expect(cari("Es Batu")).toBe(1000);
  });

  it("id menu unik dan stabil", () => {
    const pertama = menuSeedItems();
    const kedua = menuSeedItems();
    expect(new Set(pertama.map((m) => m.id)).size).toBe(57);
    expect(pertama.map((m) => m.id)).toEqual(kedua.map((m) => m.id));
    expect(pertama.every((m) => m.tersedia && m.aktif)).toBe(true);
  });
});
