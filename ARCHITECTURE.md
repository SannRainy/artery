# Arsitektur Sistem — Artery Project

Dokumen ini menjelaskan arsitektur teknis aplikasi **Artery**, alur data antara frontend dan backend, skema modul, serta integrasi layanan eksternal.

## 1. Gambaran Umum Arsitektur

Artery menggunakan arsitektur **client-server terpisah** dalam satu monorepo (`npm workspaces`):

```text
+---------------------------+        HTTPS / REST (JSON + FormData)       +-----------------------------+
|   Frontend (client/)      |  ---------------------------------------->  |   Backend (server/)         |
|   Next.js 15 (Pages)      |                                             |   Express.js 4              |
|   Hosted: Vercel          |  <----------------------------------------  |   Hosted: Railway / Node    |
+---------------------------+                                             +--------------+--------------+
                                                                                         |
                                                      +----------------------------------+----------------------------------+
                                                      |                                                                     |
                                                      v                                                                     v
                                       +------------------------------+                                      +------------------------------+
                                       |  PostgreSQL (via Knex.js)    |                                      |  Supabase Storage            |
                                       |  Users, Pins, Tags, Likes,   |                                      |  Bucket: pins, avatars, dll  |
                                       |  Comments, Messages, Notif   |                                      +------------------------------+
                                       +------------------------------+
```

## 2. Arsitektur Frontend (`client/`)

- **Routing**: Menggunakan Next.js Pages Router (`client/src/pages/`):
  - `/` (`index.js`) — Feed utama, filter kategori, pencarian, dan modal detail/buat pin.
  - `/login`, `/register`, `/verify-email/[token]` — Alur autentikasi.
  - `/pins/[id]` — Halaman detail pin.
  - `/users/[id]` — Halaman profil pengguna, pin, board, dan aktivitas.
  - `/messages` — Halaman perpesanan langsung antar pengguna.
  - `/notifications` — Daftar notifikasi pengguna.
  - `/settings/[tab]` (`[tab].jsx`) — Pengaturan akun, profil, dan linked accounts.
  - `/api/proxy` (`pages/api/proxy.js`) — Next.js API route proxy ke backend (`NEXT_PUBLIC_API_URL`).
- **State & Autentikasi**:
  - [AuthContexts.jsx](file:///c:/Users/satya/OneDrive/Desktop/artery/client/src/contexts/AuthContexts.jsx) mengelola state `user`, `loading`, `login`, `register`, dan `logout`.
  - Token JWT disimpan di `Cookies` (`js-cookie`) dan `localStorage`.
- **Layer Komunikasi API**:
  - [api.js](file:///c:/Users/satya/OneDrive/Desktop/artery/client/src/services/api.js) menginisialisasi instance Axios dengan `baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'`.
  - Request interceptor otomatis menyisipkan `Authorization: Bearer <token>` dari cookie dan mengatur `Content-Type: multipart/form-data` untuk payload `FormData`.
  - Response interceptor otomatis menghapus cookie `token` ketika menerima HTTP `401`.
  - Layanan domain dipisah ke `client/src/services/` (`auth.js`, `pins.js`, `messages.js`, dll.) dan `client/src/lib/api/profile.js`.
- **SEO & Sitemap**:
  - `postbuild` menjalankan `client/generate-sitemap.mjs` yang menggabungkan rute statis `src/pages/` dan daftar ID pin dari `${NEXT_PUBLIC_API_URL}/pins?limit=1000` menjadi `public/sitemap.xml`.

## 3. Arsitektur Backend (`server/`)

Entry point berada di [server/app.js](file:///c:/Users/satya/OneDrive/Desktop/artery/server/app.js) dengan urutan pipeline middleware sebagai berikut:

1. **Keamanan & Utilitas Global**:
   - `helmet()` untuk HTTP security headers.
   - `compression()` untuk kompresi respons.
   - `req.requestId` (`uuidv4`) untuk pelacakan log dan error per request.
   - `morgan()` untuk request logging (`combined` di production, `dev` di development).
2. **CORS**:
   - Mengizinkan `http://localhost:3001`, `https://arteryproject.me`, `https://www.arteryproject.me`, domain `https://*.vercel.app`, dan `process.env.FRONTEND_URL`.
3. **Body Parser & Rate Limiter**:
   - `express.json` dan `express.urlencoded` dengan batas `10mb`.
   - `express-rate-limit` pada prefix `/api` (1000 request / 15 menit di non-test, 10000 di `test`).
4. **Routing API (`/api/v1/*`)**:
   - `GET /health` — Health check status server dan environment database.
   - `GET /api-docs` — Menyajikan `server/api-docs.html` jika tersedia.
   - `/api/v1/users` — Registrasi, verifikasi email, login, profil (`/me`, `/:id`), pencarian, ganti password, follow, boards, pins, aktivitas.
   - `/api/v1/pins` — List/filter/random pins, search, detail pin, upload pin baru (Multer + Supabase Storage), like, dan komentar.
   - `/api/v1/tags` (dilindungi `authenticate`) — Daftar tag, tag populer, dan pin berdasarkan tag.
   - `/api/v1/messages` — Inisiasi percakapan, daftar percakapan, detail & kirim pesan.
   - `/api/v1/notifications` — Ambil notifikasi dan tandai sudah dibaca.
   - `/api/v1/linked-accounts` — Kelola akun tertaut pengguna.
5. **Static Uploads & Global Error Handler**:
   - `/uploads` menyajikan file statis lokal dari `public/uploads` dengan header `Cross-Origin-Resource-Policy: cross-origin`.
   - Error middleware terpusat menangani `MulterError`, `UnauthorizedError`, dan error server umum (stack trace hanya dikirim saat `NODE_ENV !== 'production'`).

## 4. Database & Migrasi (`server/migrations/`)

Skema database dikelola oleh Knex.js (`server/knexfile.js`) dengan urutan migrasi:
1. `0001_initial_schema.js` — Tabel inti (users, pins, tags, likes, comments, dll.).
2. `0002_add_messaging_table.js` — Tabel percakapan & pesan.
3. `0003_add_notifications_table.js` — Tabel notifikasi.
4. `0004_add_profile_fields_to_users.js` — Tambahan field profil pengguna.
5. `0005_add_profile_default_tab_to_users.js` — Pengaturan default tab profil.
6. `0006_create_linked_accounts_table.js` — Tabel akun tertaut.
7. `0008_modify_avatar_url.js` — Penyesuaian kolom `avatar_url`.
8. `0009_add_verification_to_users.js` — Kolom verifikasi email pada tabel `users`.
