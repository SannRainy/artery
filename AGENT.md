# AGENT.md — Panduan Kerja AI Agent di Repositori Artery

Dokumen ini berisi konteks teknis, konvensi, dan aturan penting bagi AI coding agent yang bekerja pada repositori **Artery**.

## 1. Arsitektur & Deployment (Full Vercel)

- Aplikasi **Artery** kini berjalan **full-stack di Vercel** melalui workspace `client/` (`artery_frontend`, Next.js 15 Pages Router + Serverless API Routes di `client/src/pages/api/v1/*`).
- **Tidak lagi menggunakan backend Railway / Express terpisah** untuk deployment production. Folder `server/` dipertahankan sebagai arsip migrasi Knex (`server/migrations/`) dan referensi lama.
- Konfigurasi Next.js berada di `client/next.config.js` (bukan di root). Jangan pernah melakukan commit folder `client/.next` atau file `.env*`.

## 2. Perintah Penting

- Install seluruh dependencies: `npm install` (dari root)
- Jalankan development server (port 3001): `npm run dev`
- Build production Next.js: `npm run build`
- Jalankan unit & API handler tests (`node --test`): `npm test`
- Seed data dummy ke database (butuh `DATABASE_URL` di environment): `npm run seed`
- Jalankan migrasi database Knex (opsional): `npm --workspace server run migrate`

## 3. Konvensi Kode & Pitfall yang Harus Dihindari

1. **Komunikasi API Frontend (`client/src/services/api.js`)**:
   - Selalu gunakan instance Axios `api` dari `client/src/services/api.js` dengan default `baseURL = process.env.NEXT_PUBLIC_API_URL || '/api/v1'` (same-origin dengan Vercel).
   - Request interceptor otomatis menyisipkan `Authorization: Bearer <token>` dari `Cookies.get('token')` dan mengatur `multipart/form-data` untuk `FormData`.
   - Response interceptor pada HTTP `401` otomatis membersihkan `Cookies.remove('token')` dan `localStorage.removeItem('token')`.
   - Pastikan seluruh helper yang mengakses `window` atau `localStorage` memeriksa `typeof window !== 'undefined'` agar aman saat pre-rendering / SSR Next.js.

2. **Serverless API Routes (`client/src/pages/api/v1/*`)**:
   - Gunakan `getDb()` dari `client/src/lib/server/db.js` (Knex + PostgreSQL dengan `pool: { min: 0, max: 2 }`, optimal untuk Supabase Transaction Pooler port `6543`).
   - Gunakan `requireAuth` / `getOptionalUser` / `methodNotAllowed` dari `client/src/lib/server/auth.js`.
   - Gunakan `applyRateLimit` dari `client/src/lib/server/rateLimit.js` pada endpoint autentikasi sensitif.
   - Upload gambar wajib melalui `parseMultipartForm` di `client/src/lib/server/upload.js` (validasi MIME, ekstensi, ukuran file, dan *magic-byte signature*) sebelum diunggah ke Supabase Storage (`client/src/lib/server/supabase.js`).
   - Untuk endpoint yang mengirim email (`register`, `resend-verification`, `forgot-password`), cek `isEmailConfigured()` dari `client/src/lib/server/email.js` dan kembalikan fallback pop-up (`backupVerification` / `backupReset`) bila layanan email belum tersedia.

3. **Konsistensi Export & UI**:
   - Fungsi follow/unfollow di `client/src/lib/api/profile.js` bernama `toggleFollowUser`.
   - Halaman **Edit Profil** berjalan sebagai modal di `/users/[id]` (`EditProfileModal.jsx`), terpisah dari halaman **Pengaturan** (`/settings/[tab]`).
   - Infinite scroll berulang hanya aktif di tab feed **Untuk Anda** (`for_you`) dan **Terbaru** (`latest`), sedangkan tab **Mengikuti** (`following`) berhenti saat seluruh pin telah dimuat.

## 4. Checklist Sebelum Menyelesaikan Tugas

- Jalankan `npm test` untuk memastikan unit & API handler tests lulus.
- Jalankan `npm run build` untuk memastikan `next build` & `generate-sitemap.mjs` sukses tanpa error.
- Pastikan tidak ada kredensial/secret (`.env`, `.env.local`, `DATABASE_URL`, `JWT_SECRET`, service key) yang ter-commit ke repositori.
