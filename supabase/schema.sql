-- =====================================================================
-- DAPUR VIMI - skema database Supabase
-- Jalankan sekali di: Supabase Dashboard > SQL Editor > New query > Run
-- Aman dijalankan ulang (memakai IF NOT EXISTS / DROP IF EXISTS).
-- =====================================================================

-- ---------- TABEL ----------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  email      text not null default '',
  phone      text not null default '',
  photo      text not null default '',
  points     integer not null default 0 check (points >= 0),
  lifetime   integer not null default 0 check (lifetime >= 0),
  lang       text not null default 'English',
  prefs      jsonb not null default '{"order":true,"promo":true,"reward":true,"general":false,"email":true}',
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  primary key (user_id, product_id)
);

create table if not exists public.addresses (
  user_id uuid not null references auth.users (id) on delete cascade,
  id      text not null,
  label   text not null,
  street  text not null,
  area    text not null,
  km      numeric(6,2) not null default 0,
  lat     double precision,
  lng     double precision,
  primary key (user_id, id)
);

create table if not exists public.orders (
  user_id         uuid not null references auth.users (id) on delete cascade,
  id              text not null,                       -- contoh: VM-261207-1234
  mode            text not null check (mode in ('pickup', 'delivery')),
  subtotal        integer not null,
  fee             integer not null default 0,
  discount        integer not null default 0,
  total           integer not null,
  recipient_name  text not null default '',
  recipient_phone text not null default '',
  pickup_date     text not null default '',
  pickup_time     text not null default '',
  address         jsonb,                               -- salinan alamat saat order dibuat
  voucher         text,
  prep            integer not null default 10,
  status          text not null check (status in ('received', 'preparing', 'ready', 'completed', 'cancelled')),
  paid            boolean not null default false,
  status_at       timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.order_items (
  user_id    uuid not null,
  order_id   text not null,
  item_id    text not null,
  product_id text not null,
  name       text not null,
  size       text not null,
  sugar      integer not null default 50,
  ice        text not null default '',
  toppings   text[] not null default '{}',
  addons     text[] not null default '{}',
  note       text,
  qty        integer not null check (qty > 0),
  unit_price integer not null,
  primary key (user_id, order_id, item_id),
  foreign key (user_id, order_id) references public.orders (user_id, id) on delete cascade
);

create table if not exists public.wallet_vouchers (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  voucher_id text not null,                            -- v1..v4, lihat VOUCHERS di src/data.ts
  status     text not null check (status in ('Active', 'Used')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.points_history (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  type       text not null check (type in ('earn', 'redeem')),
  title      text not null,
  points     integer not null,
  status     text not null,
  wallet_id  text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.notifications (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  cat        text not null check (cat in ('order', 'promo', 'reward', 'general')),
  title      text not null,
  body       text not null,
  link       text,
  read       boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------- KEAMANAN (Row Level Security) ----------
-- Setiap user hanya bisa membaca/menulis barisnya sendiri.
-- Tanpa ini, siapa pun yang punya anon key bisa melihat data semua orang.

alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array[
    'favorites', 'addresses', 'orders', 'order_items',
    'wallet_vouchers', 'points_history', 'notifications'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.favorites, public.addresses, public.orders,
  public.order_items, public.wallet_vouchers, public.points_history,
  public.notifications
to authenticated;

-- ---------- USER BARU ----------
-- Saat seseorang mendaftar, otomatis dibuatkan profil + bonus 100 poin
-- + 3 notifikasi sambutan (sama seperti perilaku aplikasi sebelumnya).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email, phone, points, lifetime)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    100, 100
  );

  insert into public.points_history (user_id, id, type, title, points, status)
  values (new.id, 'welcome', 'earn', 'Welcome bonus', 100, 'Earned');

  insert into public.notifications (user_id, id, cat, title, body, link, read) values
    (new.id, 'n1', 'promo',   'Weekend Happiness Deal',  'Get a free topping on any Thai Tea this weekend.', '/product/t1',     false),
    (new.id, 'n2', 'reward',  'You have a new voucher',  'Redeem Free Topping with just 100 points.',        '/rewards/vouchers', false),
    (new.id, 'n3', 'general', 'New stall hours',         'We are now open daily 10:00 - 21:00.',             null,              true);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
