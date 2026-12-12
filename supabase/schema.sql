-- ============================================================================
-- Bakmie Ligan — skema database Supabase (PostgreSQL)
-- Jalankan sekali di Supabase > SQL Editor. File ini idempotent: aman diulang.
-- Zona waktu bisnis: Asia/Jakarta (WIB).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Tabel
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  nama         text not null default '',
  role         text not null default 'kasir' check (role in ('admin', 'kasir')),
  dibuat_pada  timestamptz not null default now()
);

create table if not exists public.menu_items (
  id           uuid primary key default gen_random_uuid(),
  nama         text not null,
  kategori     text not null,
  harga        integer not null check (harga >= 0),
  tersedia     boolean not null default true,
  aktif        boolean not null default true,
  dibuat_pada  timestamptz not null default now(),
  unique (nama, kategori)
);

create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  nomor_antrean   integer not null check (nomor_antrean > 0),
  tanggal         date not null default ((now() at time zone 'Asia/Jakarta')::date),
  nama_pelanggan  text,
  tipe            text not null default 'dine_in' check (tipe in ('dine_in', 'takeaway')),
  status          text not null default 'diproses' check (status in ('diproses', 'selesai', 'dibatalkan')),
  status_bayar    text not null default 'belum_bayar' check (status_bayar in ('belum_bayar', 'lunas')),
  metode_bayar    text check (metode_bayar in ('tunai', 'qris', 'transfer')),
  total           integer not null default 0 check (total >= 0),
  dibuat_oleh     uuid references auth.users (id) on delete set null,
  dibuat_pada     timestamptz not null default now(),
  unique (tanggal, nomor_antrean)
);

create index if not exists orders_tanggal_idx on public.orders (tanggal desc, dibuat_pada desc);
create index if not exists orders_status_idx on public.orders (status) where status = 'diproses';

create table if not exists public.order_items (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.orders (id) on delete cascade,
  menu_item_id   uuid references public.menu_items (id) on delete set null,
  nama_menu      text not null,
  harga_satuan   integer not null check (harga_satuan >= 0),
  jumlah         integer not null check (jumlah > 0 and jumlah <= 99),
  catatan        text,
  subtotal       integer not null check (subtotal >= 0)
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- 2. Fungsi bantu
-- ---------------------------------------------------------------------------

-- Apakah user yang sedang login berperan admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Profil otomatis saat user auth baru dibuat (default kasir).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nama', ''), split_part(new.email, '@', 1)),
    'kasir'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Kolom inti pesanan tidak boleh diubah oleh kasir (hanya status/bayar).
create or replace function public.guard_order_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(current_setting('bl.internal', true), '') = 'on' then
    return new;
  end if;

  if new.nomor_antrean is distinct from old.nomor_antrean
     or new.tanggal is distinct from old.tanggal
     or new.total is distinct from old.total
     or new.dibuat_oleh is distinct from old.dibuat_oleh
     or new.dibuat_pada is distinct from old.dibuat_pada then
    raise exception 'Hanya status pesanan yang boleh diubah.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists orders_guard_update on public.orders;
create trigger orders_guard_update
before update on public.orders
for each row execute function public.guard_order_update();

-- Buat pesanan: nomor antrean per hari, harga & total dihitung di server.
-- Input: p_items = [{ "menu_item_id": uuid, "jumlah": int, "catatan": text }]
create or replace function public.create_order(
  p_items          jsonb,
  p_nama_pelanggan text default null,
  p_tipe           text default 'dine_in'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_tanggal  date := (now() at time zone 'Asia/Jakarta')::date;
  v_nomor    integer;
  v_order    public.orders;
  v_total    integer := 0;
  v_item     jsonb;
  v_menu     public.menu_items;
  v_jumlah   integer;
  v_catatan  text;
begin
  if v_uid is null then
    raise exception 'Sesi login berakhir, silakan masuk ulang.' using errcode = '28000';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pesanan harus berisi minimal satu item.' using errcode = '22023';
  end if;

  if p_tipe is null or p_tipe not in ('dine_in', 'takeaway') then
    raise exception 'Tipe pesanan tidak valid.' using errcode = '22023';
  end if;

  -- Kunci per tanggal supaya dua kasir tidak mendapat nomor antrean sama.
  perform pg_advisory_xact_lock(hashtext('bakmi-ligan:' || v_tanggal::text));

  select coalesce(max(nomor_antrean), 0) + 1
    into v_nomor
    from public.orders
   where tanggal = v_tanggal;

  insert into public.orders (nomor_antrean, tanggal, nama_pelanggan, tipe, dibuat_oleh)
  values (
    v_nomor,
    v_tanggal,
    nullif(btrim(coalesce(p_nama_pelanggan, '')), ''),
    p_tipe,
    v_uid
  )
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_jumlah := coalesce((v_item ->> 'jumlah')::integer, 0);
    v_catatan := nullif(btrim(coalesce(v_item ->> 'catatan', '')), '');

    if v_jumlah < 1 or v_jumlah > 99 then
      raise exception 'Jumlah item tidak valid.' using errcode = '22023';
    end if;

    select * into v_menu
      from public.menu_items
     where id = (v_item ->> 'menu_item_id')::uuid;

    if not found or not v_menu.aktif then
      raise exception 'Menu tidak ditemukan atau sudah nonaktif.' using errcode = '22023';
    end if;

    if not v_menu.tersedia then
      raise exception 'Menu "%" sedang habis.', v_menu.nama using errcode = '22023';
    end if;

    insert into public.order_items
      (order_id, menu_item_id, nama_menu, harga_satuan, jumlah, catatan, subtotal)
    values (
      v_order.id,
      v_menu.id,
      v_menu.nama,
      v_menu.harga,
      v_jumlah,
      v_catatan,
      v_menu.harga * v_jumlah
    );

    v_total := v_total + (v_menu.harga * v_jumlah);
  end loop;

  perform set_config('bl.internal', 'on', true);
  update public.orders
     set total = v_total
   where id = v_order.id
  returning * into v_order;
  perform set_config('bl.internal', 'off', true);

  return jsonb_build_object(
    'id', v_order.id,
    'nomor_antrean', v_order.nomor_antrean,
    'tanggal', v_order.tanggal,
    'total', v_order.total,
    'tipe', v_order.tipe,
    'status', v_order.status,
    'status_bayar', v_order.status_bayar,
    'nama_pelanggan', v_order.nama_pelanggan,
    'dibuat_pada', v_order.dibuat_pada
  );
end;
$$;

-- Kasir boleh menandai menu habis / tersedia lagi, tanpa hak ubah harga.
create or replace function public.set_menu_tersedia(
  p_menu_id  uuid,
  p_tersedia boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sesi login berakhir, silakan masuk ulang.' using errcode = '28000';
  end if;

  update public.menu_items
     set tersedia = p_tersedia
   where id = p_menu_id
     and aktif;

  if not found then
    raise exception 'Menu tidak ditemukan atau sudah nonaktif.' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles    enable row level security;
alter table public.menu_items  enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- menu_items: kasir hanya melihat menu aktif; admin melihat semua dan boleh ubah.
drop policy if exists menu_select on public.menu_items;
create policy menu_select on public.menu_items
  for select to authenticated
  using (aktif or public.is_admin());

drop policy if exists menu_insert on public.menu_items;
create policy menu_insert on public.menu_items
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists menu_update on public.menu_items;
create policy menu_update on public.menu_items
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists menu_delete on public.menu_items;
create policy menu_delete on public.menu_items
  for delete to authenticated
  using (public.is_admin());

-- orders: semua staf boleh membaca; update terbatas status/bayar (dijaga trigger).
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders
  for select to authenticated
  using (true);

drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders
  for update to authenticated
  using (true)
  with check (true);

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items
  for select to authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- 4. Hak akses (urutan penting: cabut dulu, baru beri yang spesifik)
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated;

grant select on public.profiles to authenticated;
grant update (nama) on public.profiles to authenticated;

grant select, insert, update, delete on public.menu_items to authenticated;

grant select on public.orders to authenticated;
grant update (status, status_bayar, metode_bayar) on public.orders to authenticated;

grant select on public.order_items to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.create_order(jsonb, text, text) to authenticated;
grant execute on function public.set_menu_tersedia(uuid, boolean) to authenticated;

-- anon tidak mendapat akses tabel apa pun: aplikasi wajib login.
