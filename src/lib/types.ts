export type Role = "admin" | "kasir";

export type TipePesanan = "dine_in" | "takeaway";

export type StatusPesanan = "diproses" | "selesai" | "dibatalkan";

export type StatusBayar = "belum_bayar" | "lunas";

export type MetodeBayar = "tunai" | "qris" | "transfer";

export interface MenuItem {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  tersedia: boolean;
  aktif: boolean;
}

export interface OrderItem {
  id: string;
  menu_item_id: string | null;
  nama_menu: string;
  harga_satuan: number;
  jumlah: number;
  catatan: string | null;
  subtotal: number;
}

export interface Order {
  id: string;
  nomor_antrean: number;
  tanggal: string;
  nama_pelanggan: string | null;
  tipe: TipePesanan;
  status: StatusPesanan;
  status_bayar: StatusBayar;
  metode_bayar: MetodeBayar | null;
  total: number;
  dibuat_oleh: string | null;
  dibuat_pada: string;
  items: OrderItem[];
}

export interface NewOrderItem {
  menu_item_id: string;
  jumlah: number;
  catatan: string;
}

export interface NewOrderInput {
  items: NewOrderItem[];
  nama_pelanggan: string | null;
  tipe: TipePesanan;
}

export interface SessionUser {
  id: string;
  email: string;
  nama: string;
  role: Role;
}

export interface MenuInput {
  nama: string;
  kategori: string;
  harga: number;
  tersedia: boolean;
  aktif?: boolean;
}

export const TIPE_LABEL: Record<TipePesanan, string> = {
  dine_in: "Makan di tempat",
  takeaway: "Bungkus",
};

export const STATUS_LABEL: Record<StatusPesanan, string> = {
  diproses: "Diproses",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const BAYAR_LABEL: Record<StatusBayar, string> = {
  belum_bayar: "Belum bayar",
  lunas: "Lunas",
};

export const METODE_LABEL: Record<MetodeBayar, string> = {
  tunai: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
};
