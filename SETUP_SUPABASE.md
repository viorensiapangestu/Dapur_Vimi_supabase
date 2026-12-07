# Setup Supabase - DAPUR VIMI

Panduan ini untuk **pembuat project Supabase** (1 orang). Anggota lain cukup lihat bagian "Untuk anggota kelompok".

## 1. Buat project Supabase (sekali saja)

1. Daftar di https://supabase.com lalu klik **New project**.
2. Isi nama (mis. `dapur-vimi`), buat **database password** (simpan!), pilih region terdekat (mis. Singapore).
3. Tunggu project selesai dibuat (1-2 menit).

## 2. Buat tabel

1. Buka **SQL Editor** > **New query**.
2. Salin seluruh isi file `supabase/schema.sql` dan tempel, lalu klik **Run**.
3. Cek di **Table Editor**: harus ada tabel `profiles`, `favorites`, `addresses`, `orders`, `order_items`, `wallet_vouchers`, `points_history`, `notifications`.

## 3. Matikan konfirmasi email (penting untuk tugas)

Secara bawaan Supabase mewajibkan konfirmasi lewat email sebelum akun bisa login.
Matikan dulu supaya pendaftaran langsung berhasil:

**Authentication > Sign In / Providers > Email > matikan "Confirm email" > Save.**

## 4. Hubungkan aplikasi

1. Buka **Project Settings > API**. Salin **Project URL** dan **anon public key**.
2. Di folder project, salin `.env.example` menjadi `.env` lalu isi:

   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
3. Jalankan:

   ```
   pnpm install
   pnpm dev
   ```
4. Buka http://localhost:8443, daftar akun baru, lalu cek tabel `profiles` di Table Editor.

> Jangan pernah memakai atau membagikan **service_role key**, dan jangan commit file `.env`
> (sudah diabaikan oleh `.gitignore`).

## Untuk anggota kelompok

1. Pembuat project membagikan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` lewat chat grup.
2. Anggota membuat file `.env` sendiri (dari `.env.example`), lalu `pnpm install` dan `pnpm dev`.
3. Untuk ikut melihat/mengedit database di dashboard: pembuat project mengundang lewat email di
   **Organization settings > Team**.

## Catatan

- **Tanpa file `.env`** aplikasi tetap jalan dalam mode lokal lama (data di localStorage, akun demo
  `vimi@example.com` / `vimi1234`). Dengan `.env`, aplikasi memakai Supabase.
- **Project gratis di-pause setelah 1 minggu tanpa aktivitas.** Sebelum presentasi/pengumpulan, buka
  dashboard Supabase dan pastikan project berstatus aktif (kalau ter-pause, klik **Restore**).
- Data yang tersimpan di database: akun (Supabase Auth), profil, poin, favorit, alamat, pesanan beserta
  itemnya, voucher, riwayat poin, dan notifikasi. Keranjang dan pilihan checkout yang belum selesai
  tetap disimpan di browser.
- Daftar menu dan voucher masih berada di `src/data.ts` (bukan di database).
- Fitur "Forgot password" masih simulasi (belum mengirim email sungguhan).
- Email tidak bisa diganti dari halaman profil pada mode database, karena email dipakai untuk login.
