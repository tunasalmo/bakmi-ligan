# PRD: Aplikasi Pemesanan Bakmie Ligan

Versi 1.0 · 10 Desember 2026 · Status: Draft untuk review

Dokumen pendamping: `menu-bakmie-ligan.md` (daftar menu dan harga awal, dipakai sebagai data seed).

## 1. Ringkasan

Aplikasi web sederhana untuk mencatat pesanan pelanggan Bakmie Ligan. Staf/kasir memilih menu dari daftar, aplikasi langsung menghitung total harga, dan semua pesanan tersimpan sebagai riwayat per hari. Tujuannya mengganti pencatatan manual (kertas/ingatan) dengan alur yang cepat, akurat, dan bisa direkap di akhir hari.

Aplikasi dibangun sebagai web app (bisa dipakai di HP/tablet/laptop) dan di-deploy memakai Vercel dan Supabase dengan paket gratis.

## 2. Latar Belakang dan Masalah

- Pesanan dicatat manual sehingga rawan salah hitung dan salah catat.
- Total harga dihitung di kepala/kalkulator, memakan waktu saat ramai.
- Tidak ada riwayat pesanan yang rapi, sehingga omzet harian sulit dicek.
- Perubahan harga atau menu harus diberitahukan satu per satu ke staf.

## 3. Tujuan dan Metrik Sukses

**Tujuan**

1. Mempercepat pencatatan pesanan.
2. Menghilangkan salah hitung total.
3. Menyediakan riwayat dan rekap pesanan harian otomatis.
4. Memudahkan pemilik mengubah menu dan harga sendiri.

**Metrik sukses (setelah 2 minggu pemakaian)**

- Input satu pesanan (3 item) selesai dalam kurang dari 30 detik.
- 100% pesanan hari berjalan tercatat di aplikasi.
- Selisih total aplikasi vs uang masuk di akhir hari mendekati nol.
- Pemilik bisa mengubah harga menu tanpa bantuan developer.

## 4. Pengguna

- **Kasir/Staf**: menginput pesanan, melihat total, menandai pesanan selesai/dibayar.
- **Pemilik/Admin**: mengelola menu dan harga, melihat riwayat dan rekap harian.

*Asumsi: pelanggan tidak memakai aplikasi sendiri. Pelanggan menyebutkan pesanan, lalu staf yang menginput. Jika nanti ingin pelanggan memesan sendiri lewat QR di meja, itu masuk fase 2.*

## 5. Ruang Lingkup

**Masuk MVP**

- Login staf/admin.
- Kelola menu (nama, kategori, harga, status tersedia/habis).
- Buat pesanan: pilih menu, atur jumlah, catatan per item, total otomatis.
- Info pesanan: nomor antrean, nama/nomor meja (opsional), tipe (makan di tempat/bungkus).
- Status pesanan: Diproses, Selesai, Dibatalkan; status bayar: Belum bayar, Lunas.
- Riwayat pesanan per hari dengan filter tanggal.
- Rekap harian: jumlah pesanan, total omzet, menu terlaris.

**Tidak masuk MVP (fase berikutnya)**

- Pemesanan mandiri oleh pelanggan (QR meja).
- Integrasi pembayaran online (QRIS payment gateway).
- Cetak struk thermal/Bluetooth.
- Manajemen stok bahan baku, diskon/promo, multi-cabang.

## 6. User Stories

1. Sebagai kasir, saya ingin menambahkan menu ke pesanan dengan satu ketukan agar input cepat.
2. Sebagai kasir, saya ingin melihat total harga otomatis agar tidak salah hitung.
3. Sebagai kasir, saya ingin mengubah jumlah atau menghapus item sebelum pesanan disimpan.
4. Sebagai kasir, saya ingin menandai menu yang habis agar tidak terpilih lagi.
5. Sebagai kasir, saya ingin menandai pesanan sudah dibayar.
6. Sebagai pemilik, saya ingin mengubah harga dan menambah menu baru sendiri.
7. Sebagai pemilik, saya ingin melihat semua pesanan hari ini dan hari-hari sebelumnya beserta total omzetnya.

## 7. Kebutuhan Fungsional

### 7.1 Autentikasi

- Login dengan email dan password (Supabase Auth).
- Dua peran: `admin` dan `kasir`. Kasir tidak bisa mengubah harga/menu atau menghapus riwayat.

### 7.2 Manajemen Menu (admin)

- Tambah, ubah, nonaktifkan menu: nama, kategori, harga (rupiah, bilangan bulat), status tersedia.
- Kategori awal sesuai `menu-bakmie-ligan.md`: Aneka Bakmie, Aneka Kwetiau, Aneka Nasi, Lain-lainnya, Minuman (total 57 item).
- Perubahan harga hanya berlaku untuk pesanan baru. Pesanan lama tetap memakai harga saat dipesan (harga disalin ke item pesanan).
- Menu tidak dihapus permanen jika sudah pernah dipesan, cukup dinonaktifkan.

### 7.3 Pembuatan Pesanan

- Halaman utama menampilkan daftar menu per kategori dengan tombol tambah (+) dan kolom pencarian cepat (karena menu cukup banyak).
- Keranjang menampilkan item, jumlah (+/-), catatan (misal: tanpa sayur, pedas), subtotal item, dan **total keseluruhan** yang diperbarui langsung.
- Field opsional: nama pelanggan atau nomor meja, tipe pesanan (makan di tempat/bungkus).
- Tombol Simpan Pesanan membuat nomor antrean otomatis yang reset setiap hari (contoh: #001, #002).
- Menu berstatus habis tampil redup dan tidak bisa ditambahkan.

### 7.4 Status Pesanan

- Status pesanan: `diproses` → `selesai`, atau `dibatalkan`.
- Status bayar: `belum_bayar` → `lunas`. Metode bayar opsional dicatat: tunai/QRIS/transfer.
- Pesanan yang masih diproses ditampilkan di daftar Pesanan Aktif.

### 7.5 Riwayat dan Rekap

- Daftar pesanan default menampilkan hari ini, dengan pemilih tanggal untuk hari lain.
- Detail pesanan: item, jumlah, harga, catatan, total, waktu, status.
- Rekap harian: jumlah pesanan (tidak termasuk batal), total omzet (hanya lunas), rincian per metode bayar, 5 menu terlaris.
- Zona waktu: Asia/Jakarta (WIB) untuk pemisahan hari.
- Ekspor rekap ke CSV (opsional, nice to have).

## 8. Kebutuhan Non-Fungsional

- **Mobile-first**: nyaman dipakai di HP dan tablet; tombol besar, minim ketikan.
- **Performa**: halaman termuat kurang dari 3 detik pada koneksi 4G.
- **Keamanan**: Row Level Security (RLS) aktif di semua tabel; hanya user terautentikasi yang bisa baca/tulis; perubahan menu hanya admin.
- **Ketersediaan**: cukup untuk satu outlet; downtime singkat dapat diterima.
- **Bahasa**: antarmuka Bahasa Indonesia; format uang `Rp 25.000`.
- **Opsional**: PWA agar bisa dipasang di layar utama HP.

## 9. Alur Utama

1. Kasir login → halaman **Buat Pesanan**.
2. Pelanggan menyebut pesanan → kasir ketuk menu (+) hingga sesuai.
3. Kasir cek total di keranjang, sebut ke pelanggan.
4. Kasir isi nama/meja (jika perlu) → **Simpan Pesanan** → muncul nomor antrean.
5. Setelah pelanggan bayar → kasir tandai **Lunas**.
6. Setelah makanan disajikan → tandai **Selesai**.
7. Di akhir hari, pemilik membuka **Rekap Hari Ini**.

## 10. Layar yang Dibutuhkan

1. Login
2. Buat Pesanan (daftar menu + keranjang)
3. Pesanan Aktif
4. Riwayat Pesanan (filter tanggal) + Detail Pesanan
5. Rekap Harian
6. Kelola Menu (admin)

## 11. Model Data (Supabase / PostgreSQL)

**profiles**: id (uuid, = auth.users.id), nama, role (`admin` | `kasir`)

**menu_items**: id, nama, kategori, harga (integer), tersedia (boolean), aktif (boolean), dibuat_pada

**orders**: id, nomor_antrean (integer), tanggal (date, WIB), nama_pelanggan / meja (text, nullable), tipe (`dine_in` | `takeaway`), status (`diproses` | `selesai` | `dibatalkan`), status_bayar (`belum_bayar` | `lunas`), metode_bayar (nullable), total (integer), dibuat_oleh (uuid), dibuat_pada (timestamptz)

**order_items**: id, order_id, menu_item_id, nama_menu (salinan), harga_satuan (salinan), jumlah, catatan, subtotal

Catatan teknis:

- Nomor antrean per hari dibuat lewat fungsi database (atau trigger) agar tidak bentrok saat dua kasir input bersamaan; unik per (`tanggal`, `nomor_antrean`).
- `total` dihitung ulang di server/fungsi database dari `order_items`, bukan dipercaya dari client.
- Index pada `orders(tanggal)` untuk query riwayat dan rekap.
- Data awal `menu_items` diisi dari `menu-bakmie-ligan.md` lewat skrip seed.

## 12. Arsitektur dan Deployment

- **Frontend + API**: Next.js (App Router) + Tailwind CSS, di-deploy di **Vercel**.
- **Database, Auth, dan API data**: **Supabase** (PostgreSQL, Supabase Auth, RLS).
- **Opsional realtime**: Supabase Realtime agar Pesanan Aktif di layar lain ikut terbarui.
- Environment variable di Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (service role key hanya di server, jangan di client).
- Alur: push ke GitHub → Vercel auto-deploy.

**Hal yang perlu diperhatikan pada paket gratis (cek ketentuan terbaru sebelum go-live):**

- Paket Hobby Vercel secara ketentuan ditujukan untuk penggunaan pribadi/non-komersial. Karena aplikasi ini dipakai untuk usaha, periksa syarat layanannya; alternatifnya paket berbayar Vercel atau hosting gratis lain (misal Cloudflare Pages) dengan Supabase tetap sebagai backend.
- Proyek Supabase gratis dapat otomatis di-pause jika tidak aktif sekitar seminggu. Untuk restoran yang buka tiap hari ini kecil kemungkinannya, tetapi perlu diingat saat libur panjang.
- Paket gratis Supabase tidak menyertakan backup otomatis yang andal. Lakukan ekspor data berkala (rekap CSV) sebagai cadangan.
- Batas penyimpanan dan bandwidth paket gratis sangat cukup untuk ratusan pesanan per hari berisi teks saja.

## 13. Rencana Rilis

| Tahap | Isi | Perkiraan |
|---|---|---|
| 1. Fondasi | Setup Supabase, skema DB, RLS, Auth, deploy awal Vercel | 2-3 hari |
| 2. Menu | CRUD menu (admin), seed dari file menu, status habis | 2 hari |
| 3. Pesanan | Layar Buat Pesanan, keranjang, total, nomor antrean | 3-4 hari |
| 4. Riwayat dan Rekap | Riwayat per tanggal, detail, rekap harian | 2-3 hari |
| 5. Uji coba | Dipakai langsung 3-7 hari paralel dengan pencatatan manual, perbaikan | 1 minggu |

## 14. Risiko dan Mitigasi

- **Internet putus di outlet**: MVP butuh koneksi. Mitigasi: siapkan pencatatan manual cadangan; mode offline masuk fase 2.
- **Staf kesulitan memakai**: UI dibuat sederhana, tombol besar, dan beri pelatihan 15 menit.
- **Salah input harga menu**: hanya admin yang bisa ubah harga, dan perubahan tidak memengaruhi pesanan lama.
- **Batas paket gratis**: pantau penggunaan dan lakukan ekspor data rutin.

## 15. Pertanyaan Terbuka

1. Berapa kasir yang akan memakai aplikasi, dan di perangkat apa (HP, tablet, laptop)?
2. Apakah perlu cetak struk, atau cukup tampil di layar?
3. Apakah ada varian menu (ukuran, topping, level pedas) yang mengubah harga?
4. Apakah perlu diskon atau biaya tambahan (misal ongkos bungkus)?
5. Apakah pesanan yang sudah lunas boleh diedit atau dibatalkan, dan oleh siapa?
6. Apakah pelanggan nantinya ingin bisa memesan sendiri lewat QR di meja?
