#!/usr/bin/env node
/**
 * Seed Supabase untuk Bakmie Ligan:
 *   1. mengisi menu_items dari data/menu.json (hanya item yang belum ada),
 *   2. membuat akun admin & kasir (kalau belum ada),
 *   3. mengatur peran profilnya.
 *
 * Pakai: npm run seed   (butuh .env.local berisi URL + service role key)
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function muatEnv() {
  for (const nama of [".env.local", ".env"]) {
    const berkas = path.resolve(process.cwd(), nama);
    if (!fs.existsSync(berkas)) continue;
    for (const baris of fs.readFileSync(berkas, "utf8").split(/\r?\n/)) {
      const isi = baris.trim();
      if (!isi || isi.startsWith("#")) continue;
      const pisah = isi.indexOf("=");
      if (pisah < 0) continue;
      const kunci = isi.slice(0, pisah).trim();
      const nilai = isi.slice(pisah + 1).trim().replace(/^["']|["']$/g, "");
      if (!(kunci in process.env)) process.env[kunci] = nilai;
    }
  }
}

muatEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "✗ NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local.\n" +
      "  Salin .env.example ke .env.local lalu isi dari Supabase > Project Settings > API.",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const seed = JSON.parse(fs.readFileSync(path.resolve("data/menu.json"), "utf8"));
const barisMenu = seed.items.map(({ nama, kategori, harga }) => ({ nama, kategori, harga }));

const akun = [
  {
    email: process.env.SEED_ADMIN_EMAIL || "admin@bakmieligan.id",
    password: process.env.SEED_ADMIN_PASSWORD || "GantiSaya123!",
    nama: process.env.SEED_ADMIN_NAMA || "Pemilik Ligan",
    role: "admin",
  },
  {
    email: process.env.SEED_KASIR_EMAIL || "kasir@bakmieligan.id",
    password: process.env.SEED_KASIR_PASSWORD || "GantiSaya123!",
    nama: process.env.SEED_KASIR_NAMA || "Kasir Ligan",
    role: "kasir",
  },
];

async function cariUser(email) {
  let halaman = 1;
  while (halaman <= 20) {
    const { data, error } = await supabase.auth.admin.listUsers({ page: halaman, perPage: 200 });
    if (error) throw error;
    const ketemu = data.users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
    if (ketemu) return ketemu;
    if (data.users.length < 200) return null;
    halaman += 1;
  }
  return null;
}

async function seedMenu() {
  const { error } = await supabase.from("menu_items").upsert(barisMenu, {
    onConflict: "nama,kategori",
    ignoreDuplicates: true,
  });
  if (error) {
    if (error.message.includes("relation") || error.code === "42P01") {
      throw new Error("Tabel menu_items belum ada. Jalankan supabase/schema.sql di SQL Editor dulu.");
    }
    throw new Error(error.message);
  }

  const { count, error: galatHit } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true });
  if (galatHit) throw new Error(galatHit.message);
  console.log(`✓ menu_items: ${count} baris (seed ${barisMenu.length} menu unik).`);
}

async function seedAkun() {
  for (const data of akun) {
    let user = await cariUser(data.email);
    if (!user) {
      const { data: dibuat, error } = await supabase.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: { nama: data.nama },
      });
      if (error) throw new Error(`${data.email}: ${error.message}`);
      user = dibuat.user;
      console.log(`✓ akun dibuat: ${data.email}`);
    } else {
      console.log(`· akun sudah ada: ${data.email}`);
    }

    const { error: galatProfil } = await supabase
      .from("profiles")
      .update({ role: data.role, nama: data.nama })
      .eq("id", user.id);
    if (galatProfil) {
      throw new Error(`profil ${data.email}: ${galatProfil.message}`);
    }
    console.log(`  → role: ${data.role}`);
  }
}

try {
  console.log(`Seed ke ${url}`);
  await seedMenu();
  await seedAkun();
  console.log("\nSelesai. Login memakai email/password di atas, lalu ganti password-nya.");
} catch (e) {
  console.error(`\n✗ Gagal: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
