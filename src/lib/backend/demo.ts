"use client";

import type { Backend } from "./types";
import { todayWib } from "../format";
import { menuSeedItems } from "../menu-seed";
import type {
  MenuInput,
  MenuItem,
  MetodeBayar,
  NewOrderInput,
  Order,
  OrderItem,
  Role,
  SessionUser,
  StatusBayar,
  StatusPesanan,
} from "../types";

/**
 * Mode demo: seluruh data disimpan di localStorage browser.
 * Dipakai selama project Supabase belum disambungkan.
 */

const STORAGE_KEY = "bakmi-ligan.demo.v1";

const DEMO_USERS: Record<Role, SessionUser> = {
  admin: { id: "demo-admin", email: "pemilik@bakmieligan.id", nama: "Pak Ligan", role: "admin" },
  kasir: { id: "demo-kasir", email: "kasir@bakmieligan.id", nama: "Sari", role: "kasir" },
};

interface DemoState {
  menu: MenuItem[];
  orders: Order[];
  sessionId: string | null;
  accountNames?: Partial<Record<Role, string>>;
  accountPasswords?: Partial<Record<Role, string>>;
}

function kosongkan(): DemoState {
  return { menu: menuSeedItems(), orders: [], sessionId: null };
}

function bisaSimpan(): boolean {
  return typeof window !== "undefined" && Boolean(window.localStorage);
}

function baca(): DemoState {
  if (!bisaSimpan()) return kosongkan();
  try {
    const mentah = window.localStorage.getItem(STORAGE_KEY);
    if (!mentah) {
      const awal = kosongkan();
      simpan(awal);
      return awal;
    }
    const data = JSON.parse(mentah) as DemoState;
    if (!Array.isArray(data.menu) || !Array.isArray(data.orders)) {
      const awal = kosongkan();
      simpan(awal);
      return awal;
    }
    return data;
  } catch {
    return kosongkan();
  }
}

function simpan(state: DemoState): void {
  if (!bisaSimpan()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function sesi(state: DemoState): SessionUser | null {
  if (!state.sessionId) return null;
  const user = Object.values(DEMO_USERS).find((u) => u.id === state.sessionId);
  if (!user) return null;
  return { ...user, nama: state.accountNames?.[user.role] ?? user.nama };
}

function wajibSesi(state: DemoState): SessionUser {
  const user = sesi(state);
  if (!user) throw new Error("Sesi berakhir, silakan masuk ulang.");
  return user;
}

function wajibAdmin(state: DemoState): void {
  if (wajibSesi(state).role !== "admin") {
    throw new Error("Hanya admin yang boleh mengubah menu.");
  }
}

function salin<T>(nilai: T): T {
  return JSON.parse(JSON.stringify(nilai)) as T;
}

export function createDemoBackend(): Backend {
  return {
    mode: "demo",

    async signInDemo(role) {
      const state = baca();
      state.accountPasswords = {
        ...state.accountPasswords,
        [role]: state.accountPasswords?.[role] ?? "GantiSaya123!",
      };
      state.sessionId = DEMO_USERS[role].id;
      simpan(state);
      return { ...DEMO_USERS[role], nama: state.accountNames?.[role] ?? DEMO_USERS[role].nama };
    },

    async signIn() {
      throw new Error("Mode demo: masuk dengan memilih peran, bukan email/password.");
    },

    async getSession() {
      return sesi(baca());
    },

    async signOut() {
      const state = baca();
      state.sessionId = null;
      simpan(state);
    },

    async updateAccountName(nama) {
      const namaBaru = nama.trim();
      if (!namaBaru) throw new Error("Nama tidak boleh kosong.");
      const state = baca();
      const user = wajibSesi(state);
      state.accountNames = { ...state.accountNames, [user.role]: namaBaru };
      simpan(state);
      return { ...user, nama: namaBaru };
    },

    async updateAccountPassword(passwordLama, passwordBaru) {
      if (passwordBaru.length < 6) throw new Error("Password baru minimal 6 karakter.");
      const state = baca();
      const user = wajibSesi(state);
      const passwordSekarang = state.accountPasswords?.[user.role];
      if (passwordLama !== passwordSekarang) {
        throw new Error("Password lama tidak sesuai.");
      }
      if (passwordLama === passwordBaru) {
        throw new Error("Password baru harus berbeda dari password lama.");
      }
      state.accountPasswords = { ...state.accountPasswords, [user.role]: passwordBaru };
      simpan(state);
    },

    async listMenu(options) {
      const state = baca();
      return salin(state.menu.filter((m) => (options?.includeInactive ? true : m.aktif)));
    },

    async createMenuItem(input) {
      const state = baca();
      wajibAdmin(state);
      const nama = input.nama.trim();
      if (!nama) throw new Error("Nama menu wajib diisi.");
      if (state.menu.some((m) => m.nama.toLowerCase() === nama.toLowerCase() && m.kategori === input.kategori)) {
        throw new Error("Menu dengan nama itu sudah ada di kategori yang sama.");
      }
      const item: MenuItem = {
        id: crypto.randomUUID(),
        nama,
        kategori: input.kategori,
        harga: Math.max(0, Math.trunc(input.harga)),
        tersedia: input.tersedia,
        aktif: input.aktif ?? true,
      };
      state.menu = [...state.menu, item];
      simpan(state);
      return salin(item);
    },

    async updateMenuItem(id, patch) {
      const state = baca();
      wajibAdmin(state);
      const index = state.menu.findIndex((m) => m.id === id);
      if (index < 0) throw new Error("Menu tidak ditemukan.");
      const lama = state.menu[index];
      state.menu[index] = {
        ...lama,
        ...patch,
        nama: (patch.nama ?? lama.nama).trim(),
        harga: patch.harga === undefined ? lama.harga : Math.max(0, Math.trunc(patch.harga)),
      };
      simpan(state);
    },

    async setMenuTersedia(id, tersedia) {
      const state = baca();
      wajibSesi(state);
      const item = state.menu.find((m) => m.id === id);
      if (!item || !item.aktif) throw new Error("Menu tidak ditemukan atau nonaktif.");
      item.tersedia = tersedia;
      simpan(state);
    },

    async createOrder(input) {
      const state = baca();
      const user = wajibSesi(state);
      if (!input.items.length) throw new Error("Pesanan harus berisi minimal satu item.");

      const tanggal = todayWib();
      const items: OrderItem[] = [];

      for (const baris of input.items) {
        const menu = state.menu.find((m) => m.id === baris.menu_item_id);
        if (!menu || !menu.aktif) throw new Error("Ada menu yang sudah tidak tersedia.");
        if (!menu.tersedia) throw new Error(`Menu "${menu.nama}" sedang habis.`);
        const jumlah = Math.trunc(baris.jumlah);
        if (jumlah < 1 || jumlah > 99) throw new Error("Jumlah item tidak valid.");
        items.push({
          id: crypto.randomUUID(),
          menu_item_id: menu.id,
          nama_menu: menu.nama,
          harga_satuan: menu.harga,
          jumlah,
          catatan: baris.catatan.trim() ? baris.catatan.trim() : null,
          subtotal: menu.harga * jumlah,
        });
      }

      const nomor =
        state.orders
          .filter((o) => o.tanggal === tanggal)
          .reduce((maks, o) => Math.max(maks, o.nomor_antrean), 0) + 1;

      const order: Order = {
        id: crypto.randomUUID(),
        nomor_antrean: nomor,
        tanggal,
        nama_pelanggan: input.nama_pelanggan?.trim() ? input.nama_pelanggan.trim() : null,
        tipe: input.tipe,
        status: "diproses",
        status_bayar: "belum_bayar",
        metode_bayar: null,
        total: items.reduce((t, i) => t + i.subtotal, 0),
        dibuat_oleh: user.id,
        dibuat_pada: new Date().toISOString(),
        items,
      };

      state.orders = [...state.orders, order];
      simpan(state);
      return salin(order);
    },

    async listOrders(tanggal) {
      const state = baca();
      return salin(
        state.orders
          .filter((o) => o.tanggal === tanggal)
          .sort((a, b) => a.nomor_antrean - b.nomor_antrean),
      );
    },

    async getOrder(id) {
      const state = baca();
      const ketemu = state.orders.find((o) => o.id === id);
      return ketemu ? salin(ketemu) : null;
    },

    async updateOrderStatus(id, status) {
      const state = baca();
      wajibSesi(state);
      const order = state.orders.find((o) => o.id === id);
      if (!order) throw new Error("Pesanan tidak ditemukan.");
      order.status = status;
      simpan(state);
    },

    async updateOrderPayment(id, statusBayar, metode) {
      const state = baca();
      wajibSesi(state);
      const order = state.orders.find((o) => o.id === id);
      if (!order) throw new Error("Pesanan tidak ditemukan.");
      order.status_bayar = statusBayar;
      order.metode_bayar = statusBayar === "lunas" ? metode : null;
      simpan(state);
    },
  };
}
