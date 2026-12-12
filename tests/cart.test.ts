import { describe, expect, it } from "vitest";
import {
  addToCart,
  hapusBaris,
  jumlahItem,
  MAKS_JUMLAH,
  setCatatan,
  setJumlah,
  totalKeranjang,
  ubahJumlah,
  type CartLine,
} from "@/lib/cart";
import type { MenuItem } from "@/lib/types";

const bakmie: MenuItem = {
  id: "m1",
  nama: "Bakmie Ayam",
  kategori: "Aneka Bakmie",
  harga: 15000,
  tersedia: true,
  aktif: true,
};

const teh: MenuItem = {
  id: "m2",
  nama: "Es Teh Manis",
  kategori: "Minuman",
  harga: 5000,
  tersedia: true,
  aktif: true,
};

describe("keranjang", () => {
  it("menambah item baru", () => {
    const isi = addToCart([], bakmie);
    expect(isi).toHaveLength(1);
    expect(isi[0].jumlah).toBe(1);
    expect(totalKeranjang(isi)).toBe(15000);
  });

  it("menggabungkan menu yang sama", () => {
    const isi = addToCart(addToCart([], bakmie), bakmie);
    expect(isi).toHaveLength(1);
    expect(isi[0].jumlah).toBe(2);
    expect(totalKeranjang(isi)).toBe(30000);
  });

  it("menghitung total beberapa baris", () => {
    const isi = addToCart(addToCart([], bakmie), teh, 3);
    expect(jumlahItem(isi)).toBe(4);
    expect(totalKeranjang(isi)).toBe(15000 + 15000);
  });

  it("jumlah nol menghapus baris", () => {
    const isi = setJumlah(addToCart([], bakmie), "m1", 0);
    expect(isi).toHaveLength(0);
  });

  it("membatasi jumlah maksimum", () => {
    const isi = setJumlah(addToCart([], bakmie, 500), "m1", 500);
    expect(isi[0].jumlah).toBe(MAKS_JUMLAH);
  });

  it("tidak menambah bila item tidak ada", () => {
    const isi: CartLine[] = [];
    expect(ubahJumlah(isi, "tidak-ada", 1)).toEqual([]);
  });

  it("menyimpan catatan per baris", () => {
    const isi = setCatatan(addToCart([], bakmie), "m1", "tanpa sayur");
    expect(isi[0].catatan).toBe("tanpa sayur");
  });

  it("menghapus baris", () => {
    const isi = hapusBaris(addToCart(addToCart([], bakmie), teh), "m1");
    expect(isi.map((l) => l.menu_item_id)).toEqual(["m2"]);
  });
});
