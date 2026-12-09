# Arsitektur Sistem — Artery Project

Dokumen ini menjelaskan arsitektur teknis aplikasi **Artery** setelah migrasi penuh ke **Vercel Serverless** (tanpa backend Railway terpisah), mencakup frontend, API routes, keamanan, database, dan storage.

## 1. Gambaran Umum Arsitektur (Full-Stack Vercel)

Seluruh antarmuka dan REST API dijalankan dalam satu aplikasi **Next.js 15 (Pages Router)** di `client/` dan di-deploy langsung ke **Vercel**:

```text
+-------------------------------------------------------------------+
|                        Vercel Platform                            |
|                                                                   |
|  +-----------------------------+   +---------------------------+  |
|  |  Next.js Frontend (Pages)   |   |  Next.js API Routes       |  |
|  |  /, /users/[id], /messages, |-->|  /api/v1/* (Serverless)   |  |
|  |  /notifications, /settings  |   |  Auth, Pins, Boards,      |  |
|  +-----------------------------+   |  Comments, Reposts, Chat  |  |
|                                    +-------------+-------------+  |
+--------------------------------------------------|----------------+
                                                   |
                      +----------------------------+----------------------------+
                      |                                                         |
                      v                                                         v
       +------------------------------+                          +------------------------------+
       |  Supabase PostgreSQL         |                          |  Supabase Storage            |
       |  (Transaction Pooler :6543)  |                          |  Buckets: pins, avatars      |
       |  via Knex.js (max: 2 pool)   |                          +------------------------------+
       +------------------------------+
```

## 2. Arsitektur Frontend (`client/src/`)

- **Routing (`pages/`)**:
  - `/` (`index.js`) — Feed utama (*Untuk Anda*, *Mengikuti*, *Terbaru*), kategori, *smart search* dengan riwayat, *infinite scroll* berkelanjutan untuk feed eksplorasi, serta modal detail & buat pin.
  - `/login`, `/register`, `/forgot-password`, `/reset-password/[token]`, `/verify-email/[token]` — Autentikasi lengkap dengan **1-Click Demo Login** dan pop-up fallback jika email API tidak tersedia.
  - `/pins/[id]` — Halaman detail pin.
  - `/users/[id]` — Profil kreator dengan cover banner, tab **Pins**, **Boards**, **Disukai**, **Aktivitas**, serta **Edit Profil Modal** (`EditProfileModal.jsx`).
  - `/messages` — Direct Messages antar pengguna (responsif mobile & desktop, polling 10 detik).
  - `/notifications` — Activity feed notifikasi dengan filter **Semua** / **Belum Dibaca**.
  - `/settings/[tab]` — Pengaturan akun (**Preferensi**, **Keamanan & Password**, **Notifikasi**, **Akun Terhubung**).
- **State & Tema**:
  - [AuthContexts.jsx](file:///c:/Users/satya/OneDrive/Desktop/artery/client/src/contexts/AuthContexts.jsx) mengelola sesi JWT (`Cookies` + `localStorage`), `login`, `loginWithDemo`, `register`, dan `logout`.
  - [ThemeContext.jsx](file:///c:/Users/satya/OneDrive/Desktop/artery/client/src/contexts/ThemeContext.jsx) mengelola tema terang/gelap (`darkMode: 'class'`).
- **Layer Komunikasi API**:
  - [api.js](file:///c:/Users/satya/OneDrive/Desktop/artery/client/src/services/api.js) menggunakan `baseURL = process.env.NEXT_PUBLIC_API_URL || '/api/v1'` (same-origin) dengan interceptor token otomatis dan pembersihan sesi pada HTTP `401`.
- **SEO & Sitemap**:
  - `postbuild` menjalankan `client/generate-sitemap.mjs` untuk menghasilkan `client/public/sitemap.xml`.

## 3. Arsitektur Serverless API (`client/src/pages/api/v1/`)

- **Keamanan & Utilitas (`client/src/lib/server/`)**:
  - `auth.js`: Verifikasi JWT (`requireAuth`, `getOptionalUser`) dengan `JWT_SECRET` / `SUPABASE_JWT_SECRET`.
  - `rateLimit.js`: Rate limiter per IP pada endpoint autentikasi (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/resend-verification`, `/demo-login`).
  - `upload.js`: Validasi MIME type, ekstensi, batas ukuran file, serta *magic-byte signature* (JPEG, PNG, GIF, WEBP) sebelum upload ke Supabase Storage.
  - `apiResponse.js`: Standarisasi format error (`sendError`, `withApiHandler`).
  - `email.js`: Pengiriman email via SendGrid (`isEmailConfigured`, `sendEmail`) dengan fallback mode pop-up.
  - `db.js`: Singleton Knex instance dengan `acquireConnectionTimeout: 10000` dan `pool: { min: 0, max: 2 }` untuk serverless Vercel.
- **Endpoint Domain**:
  - `/api/v1/health` — Health check koneksi database & environment variables.
  - `/api/v1/users/*` — `login`, `demo-login`, `register`, `verify-email/[token]`, `resend-verification`, `forgot-password`, `reset-password`, `change-password`, `me`, `[id]`, `[id]/follow`, `[id]/pins`, `[id]/liked-pins`, `[id]/boards`, `[id]/activity`, `search`.
  - `/api/v1/pins/*` — `GET/POST /pins` (cursor & page pagination, feed ranking), `GET/DELETE /pins/[id]`, `POST /pins/[id]/like`, `POST /pins/[id]/comments` (nested reply), `POST /pins/[id]/repost`, `GET /pins/search`, `GET /pins/random-titles`.
  - `/api/v1/comments/[id]/like` — Toggle like pada komentar.
  - `/api/v1/boards/*` — `GET/POST /boards`, `GET/DELETE /boards/[id]`, `POST /boards/[id]/pins`.
  - `/api/v1/tags/*` — Daftar tag & tag populer (publik).
  - `/api/v1/messages/*` — Daftar percakapan, inisiasi chat, detail & kirim pesan.
  - `/api/v1/notifications/*` — Daftar notifikasi, tandai dibaca, dan `unread-count`.
  - `/api/v1/reports` — Pelaporan konten (`pin`, `comment`, `user`).
  - `/api/v1/linked-accounts/*` — Kelola akun tertaut.

## 4. Database, Migrasi & Seeding

- Skema database berada di `server/migrations/` (`0001` s/d `0012`), mencakup tabel inti (`users`, `pins`, `tags`, `pin_tags`, `boards`, `follows`, `pin_likes`, `pin_comments`, `conversations`, `messages`, `notifications`, `linked_accounts`) serta tabel tambahan (`board_pins`, `comment_likes`, `pin_reposts`, `reports`, dan index performa `0010`).
- Helper `ensureBoardPinsTable` (`boards.js`) dan `ensureSocialTables` (`social.js`) memastikan tabel/kolom baru tersedia secara idempoten di production.
- Script seeding tersedia di `client/scripts/seed-dummy.mjs` (`npm run seed`).
