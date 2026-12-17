"use client";

import type { Backend } from "./types";
import { getSupabase } from "../supabase-client";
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

interface OrderRow {
  id: string;
  nomor_antrean: number;
  tanggal: string;
  nama_pelanggan: string | null;
  tipe: Order["tipe"];
  status: Order["status"];
  status_bayar: Order["status_bayar"];
  metode_bayar: Order["metode_bayar"];
  total: number;
  dibuat_oleh: string | null;
  dibuat_pada: string;
  order_items?: OrderItem[] | null;
}

function mapOrder(row: OrderRow): Order {
  const items = (row.order_items ?? []).map((item) => ({
    id: item.id,
    menu_item_id: item.menu_item_id,
    nama_menu: item.nama_menu,
    harga_satuan: Number(item.harga_satuan),
    jumlah: Number(item.jumlah),
    catatan: item.catatan,
    subtotal: Number(item.subtotal),
  }));
  return {
    id: row.id,
    nomor_antrean: Number(row.nomor_antrean),
    tanggal: row.tanggal,
    nama_pelanggan: row.nama_pelanggan,
    tipe: row.tipe,
    status: row.status,
    status_bayar: row.status_bayar,
    metode_bayar: row.metode_bayar,
    total: Number(row.total),
    dibuat_oleh: row.dibuat_oleh,
    dibuat_pada: row.dibuat_pada,
    items,
  };
}

function pesan(error: unknown, cadangan: string): string {
  if (error && typeof error === "object" && "message" in error) {
    const teks = String((error as { message: unknown }).message ?? "").trim();
    if (teks) return teks;
  }
  return cadangan;
}

async function profil(userId: string, email: string): Promise<SessionUser> {
  const { data } = await getSupabase()
    .from("profiles")
    .select("id, nama, role")
    .eq("id", userId)
    .maybeSingle();

  const role: Role = data?.role === "admin" ? "admin" : "kasir";
  const nama = (data?.nama as string | undefined)?.trim() || email.split("@")[0] || "Staf";
  return { id: userId, email, nama, role };
}

export function createSupabaseBackend(): Backend {
  return {
    mode: "supabase",

    async signIn(email, password) {
      const { data, error } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes("invalid login")) {
          throw new Error("Email atau password salah.");
        }
        throw new Error(pesan(error, "Gagal masuk."));
      }
      if (!data.user) throw new Error("Gagal masuk: sesi tidak terbentuk.");
      return profil(data.user.id, data.user.email ?? email);
    },

    async getSession() {
      const { data } = await getSupabase().auth.getSession();
      const user = data.session?.user;
      if (!user) return null;
      return profil(user.id, user.email ?? "");
    },

    async signOut() {
      await getSupabase().auth.signOut();
    },

    async updateAccountName(nama) {
      const namaBaru = nama.trim();
      if (!namaBaru) throw new Error("Nama tidak boleh kosong.");
      const { data: sesi } = await getSupabase().auth.getSession();
      const user = sesi.session?.user;
      if (!user) throw new Error("Sesi berakhir, silakan masuk ulang.");

      const { error } = await getSupabase()
        .from("profiles")
        .update({ nama: namaBaru })
        .eq("id", user.id);
      if (error) throw new Error(pesan(error, "Gagal menyimpan nama."));
      return profil(user.id, user.email ?? "");
    },

    async updateAccountPassword(passwordLama, passwordBaru) {
      if (!passwordLama) throw new Error("Password lama wajib diisi.");
      if (passwordBaru.length < 6) throw new Error("Password baru minimal 6 karakter.");
      if (passwordLama === passwordBaru) {
        throw new Error("Password baru harus berbeda dari password lama.");
      }

      const { data: sesi } = await getSupabase().auth.getSession();
      const user = sesi.session?.user;
      const email = user?.email;
      if (!email) throw new Error("Sesi berakhir, silakan masuk ulang.");

      const { error: galatVerifikasi } = await getSupabase().auth.signInWithPassword({
        email,
        password: passwordLama,
      });
      if (galatVerifikasi) throw new Error("Password lama tidak sesuai.");

      const { error } = await getSupabase().auth.updateUser({ password: passwordBaru });
      if (error) throw new Error(pesan(error, "Gagal mengganti password."));
    },

    async listMenu(options) {
      let query = getSupabase()
        .from("menu_items")
        .select("id, nama, kategori, harga, tersedia, aktif")
        .order("kategori", { ascending: true })
        .order("nama", { ascending: true });
      if (!options?.includeInactive) query = query.eq("aktif", true);
      const { data, error } = await query;
      if (error) throw new Error(pesan(error, "Gagal memuat menu."));
      return (data ?? []).map((row) => ({
        id: row.id as string,
        nama: row.nama as string,
        kategori: row.kategori as string,
        harga: Number(row.harga),
        tersedia: Boolean(row.tersedia),
        aktif: Boolean(row.aktif),
      }));
    },

    async createMenuItem(input: MenuInput) {
      const nama = input.nama.trim();
      if (!nama) throw new Error("Nama menu wajib diisi.");
      const { data, error } = await getSupabase()
        .from("menu_items")
        .insert({
          nama,
          kategori: input.kategori,
          harga: Math.max(0, Math.trunc(input.harga)),
          tersedia: input.tersedia,
          aktif: input.aktif ?? true,
        })
        .select("id, nama, kategori, harga, tersedia, aktif")
        .single();
      if (error) {
        if (error.code === "23505") throw new Error("Menu dengan nama itu sudah ada.");
        throw new Error(pesan(error, "Gagal menambah menu."));
      }
      return {
        id: data.id as string,
        nama: data.nama as string,
        kategori: data.kategori as string,
        harga: Number(data.harga),
        tersedia: Boolean(data.tersedia),
        aktif: Boolean(data.aktif),
      };
    },

    async updateMenuItem(id, patch) {
      const payload: Record<string, unknown> = {};
      if (patch.nama !== undefined) payload.nama = patch.nama.trim();
      if (patch.kategori !== undefined) payload.kategori = patch.kategori;
      if (patch.tersedia !== undefined) payload.tersedia = patch.tersedia;
      if (patch.aktif !== undefined) payload.aktif = patch.aktif;
      if (patch.harga !== undefined) payload.harga = Math.max(0, Math.trunc(patch.harga));
      if (!Object.keys(payload).length) return;

      const { error } = await getSupabase().from("menu_items").update(payload).eq("id", id);
      if (error) {
        if (error.code === "23505") throw new Error("Menu dengan nama itu sudah ada.");
        throw new Error(pesan(error, "Gagal menyimpan menu."));
      }
    },

    async setMenuTersedia(id, tersedia) {
      const { error } = await getSupabase().rpc("set_menu_tersedia", {
        p_menu_id: id,
        p_tersedia: tersedia,
      });
      if (error) throw new Error(pesan(error, "Gagal mengubah status menu."));
    },

    async createOrder(input: NewOrderInput) {
      const { data, error } = await getSupabase().rpc("create_order", {
        p_items: input.items.map((item) => ({
          menu_item_id: item.menu_item_id,
          jumlah: item.jumlah,
          catatan: item.catatan,
        })),
        p_nama_pelanggan: input.nama_pelanggan,
        p_tipe: input.tipe,
      });
      if (error) throw new Error(pesan(error, "Gagal menyimpan pesanan."));
      const hasil = data as Record<string, unknown>;
      return {
        id: String(hasil.id),
        nomor_antrean: Number(hasil.nomor_antrean),
        tanggal: String(hasil.tanggal),
        nama_pelanggan: (hasil.nama_pelanggan as string | null) ?? null,
        tipe: hasil.tipe as Order["tipe"],
        status: hasil.status as Order["status"],
        status_bayar: hasil.status_bayar as Order["status_bayar"],
        metode_bayar: null,
        total: Number(hasil.total),
        dibuat_oleh: null,
        dibuat_pada: String(hasil.dibuat_pada),
        items: [],
      };
    },

    async listOrders(tanggal) {
      const { data, error } = await getSupabase()
        .from("orders")
        .select("*, order_items(*)")
        .eq("tanggal", tanggal)
        .order("nomor_antrean", { ascending: true });
      if (error) throw new Error(pesan(error, "Gagal memuat pesanan."));
      return (data ?? []).map((row) => mapOrder(row as OrderRow));
    },

    async getOrder(id) {
      const { data, error } = await getSupabase()
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(pesan(error, "Gagal memuat pesanan."));
      return data ? mapOrder(data as OrderRow) : null;
    },

    async updateOrderStatus(id: string, status: StatusPesanan) {
      const { error } = await getSupabase()
        .from("orders")
        .update({ status })
        .eq("id", id);
      if (error) throw new Error(pesan(error, "Gagal mengubah status pesanan."));
    },

    async updateOrderPayment(id: string, statusBayar: StatusBayar, metode: MetodeBayar | null) {
      const { error } = await getSupabase()
        .from("orders")
        .update({ status_bayar: statusBayar, metode_bayar: statusBayar === "lunas" ? metode : null })
        .eq("id", id);
      if (error) throw new Error(pesan(error, "Gagal mengubah status bayar."));
    },
  };
}
