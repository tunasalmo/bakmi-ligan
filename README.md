# Bakmie Ligan — Aplikasi Pemesanan

Aplikasi web untuk mencatat pesanan Bakmie Ligan: pilih menu, total dihitung otomatis, nomor antrean
dibuat per hari, status pesanan/bayar dilacak, plus riwayat dan rekap harian. Dibangun sesuai
`prd-bakmie-ligan.md` dengan data menu dari `menu-bakmie-ligan.md` (57 item, 5 kategori).

Stack: Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres, Auth, RLS).
Semua halaman aplikasi berjalan di browser dengan sesi Supabase; harga dan total pesanan dihitung
di database, bukan di client.

## Status saat ini

Aplikasi sudah bisa dijalankan **tanpa** database: bila `.env.local` belum berisi kredensial
Supabase, aplikasi otomatis masuk **mode demo** — menu 57 item langsung tersedia dan semua data
pesanan disimpan di `localStorage` browser. Cocok untuk mencoba alur dan presentasi.

Rekap harian dapat diekspor ke CSV atau PDF formal. PDF berisi kop surat, ringkasan, rincian
metode bayar, 5 menu terlaris, detail pesanan, serta header dan footer per halaman.

Untuk pemakaian nyata, sambungkan project Supabase (langkah di bawah) lalu data pindah ke database.

## Menjalankan lokal

```bash
npm install
npm run dev          # http://localhost:3000
```

Mode demo: di halaman masuk pilih **Kasir** atau **Admin** (tanpa password).

## Menyambungkan Supabase

1. Buat project baru di [supabase.com](https://supabase.com) (paket gratis cukup).
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, lalu Run. File ini idempotent
   (aman dijalankan ulang).
3. Salin `.env.example` menjadi `.env.local`, isi dari **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (hanya untuk skrip seed, jangan dipakai di client)
4. Jalankan seed:

```bash
npm run seed
```

Seed mengisi 57 menu (tanpa menimpa harga yang sudah diubah), membuat akun admin & kasir, dan
mengatur perannya. Akun default (ubah password setelah login):

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@bakmieligan.id` | `GantiSaya123!` |
| Kasir | `kasir@bakmieligan.id` | `GantiSaya123!` |

5. Restart `npm run dev`. Halaman masuk sekarang memakai email + password, dan badge "Mode demo"
   di header hilang.

Catatan Supabase Auth: biarkan "Confirm email" sesuai selera. Akun dibuat lewat Admin API dengan
`email_confirm: true`, jadi langsung bisa masuk.

## Peran dan hak akses

- **Kasir**: buat pesanan, tandai lunas (tunai/QRIS/transfer), tandai selesai/batal, lihat riwayat
  dan rekap, serta menandai menu **habis/tersedia** (hanya kolom ketersediaan).
- **Admin**: semua di atas, plus tambah menu, ubah nama/kategori/harga, dan menonaktifkan menu.

Batas ini ditegakkan di database: RLS aktif di semua tabel, `orders` hanya boleh di-update pada
kolom `status`, `status_bayar`, `metode_bayar` (trigger menolak perubahan `total`/`nomor_antrean`),
dan tabel `menu_items` hanya bisa diubah admin — kasir lewat RPC `set_menu_tersedia`.

## Struktur

```
src/app/(app)/            halaman setelah login (layout + gerbang sesi)
  page.tsx                Buat Pesanan
  pesanan/                Pesanan Aktif
  riwayat/[id]/           Riwayat + detail nota
  rekap/                  Rekap harian + ekspor CSV
  menu/                   Kelola Menu (admin) / Ketersediaan (kasir)
src/app/login/            halaman masuk
src/components/           layar-layar utama
src/lib/backend/          antarmuka data: Supabase + mode demo (localStorage)
src/lib/                  tipe, format Rupiah/tanggal WIB, keranjang, rekap
supabase/schema.sql       tabel, fungsi, RLS, hak akses
data/menu.json            hasil parse menu-bakmie-ligan.md (dipakai seed & demo)
scripts/seed.mjs          seed menu + akun
scripts/validate-sql.py   cek statis schema.sql (pglast), tanpa server Postgres
tests/                    uji unit keranjang, rekap, format, data menu
```

## Perintah

```bash
npm run dev        # server pengembangan
npm run build      # build produksi
npm run typecheck  # tsc --noEmit
npm run test       # vitest (26 uji)
npm run seed       # seed Supabase (butuh .env.local)
npm run validate:sql
```

## Keputusan teknis

- **Nomor antrean** dibuat di dalam fungsi `create_order` dengan `pg_advisory_xact_lock` per tanggal
  dan unique `(tanggal, nomor_antrean)`, jadi dua kasir tidak mungkin dapat nomor sama. Reset
  otomatis karena perhitungannya per tanggal WIB.
- **Harga disalin** ke `order_items.nama_menu`/`harga_satuan`, sehingga perubahan harga tidak
  mengubah nota lama. `total` dihitung ulang dari `menu_items` di server.
- **Zona waktu**: tanggal pesanan dihitung `(now() at time zone 'Asia/Jakarta')::date`; tampilan
  memakai `Intl` dengan `timeZone: "Asia/Jakarta"`.
- **Menu tidak dihapus** kalau sudah pernah dipesan — cukup dinonaktifkan (`aktif = false`).
- **Format uang** `Rp 25.000` dengan angka tabular.
- **Tipografi**: Bree Serif untuk judul dan Nunito Sans untuk antarmuka. Keduanya disimpan lokal
  dan berlisensi SIL Open Font License 1.1; salinan lisensi ada di `public/fonts/OFL.txt`.

## Deploy

Push ke GitHub → import ke Vercel, set tiga environment variable yang sama seperti `.env.local`.
Perhatikan ketentuan paket Hobby Vercel (ditujukan non-komersial) dan paket gratis Supabase
(project bisa di-pause bila lama tidak aktif, tanpa backup otomatis) — ekspor CSV rekap berkala
sebagai cadangan.

## Belum termasuk (fase berikutnya)

Pemesanan mandiri lewat QR meja, pembayaran online (QRIS gateway), cetak struk thermal, stok bahan
baku, diskon/promo, multi-cabang, mode offline, dan PWA.
