# Artery Project — Visual Discovery & Social Creative Platform

**Artery** adalah platform *visual discovery & social creative* yang memadukan pengalaman **Pinterest** (Masonry visual discovery, Boards, Multi-tag), **Instagram** (Profil kreator, Followers/Following, Direct Messages), dan **Threads** (Nested replies, Comment likes, Repost/Quote).

Dibangun dengan arsitektur **Full-Stack Next.js (Pages Router + Serverless API Routes)** yang di-deploy ke **Vercel**, didukung **Supabase PostgreSQL** (via Knex.js + Transaction Pooler) dan **Supabase Storage**.

---

## Fitur Utama

### 1. Visual Discovery (Pinterest-style)
- **Feed Switcher**: Tab **Untuk Anda** (ranking kombinasi engagement & recency), **Mengikuti**, dan **Terbaru**.
- **Masonry Grid & Infinite Scroll**: Mendukung *cursor-based pagination* & *skeleton loading*.
- **Boards / Koleksi**: Buat board publik maupun privat, simpan/hapus pin ke board, dan kelola board di profil.
- **Multi-tag & Smart Search**: Hingga 8 tag per pin, pencarian dengan debounce, riwayat pencarian (`localStorage`), dan saran judul.

### 2. Social Ecosystem (Instagram × Threads-style)
- **Nested Comments & Comment Likes**: Balas komentar secara berjenjang dan sukai komentar.
- **Repost / Quote**: Bagikan ulang pin dengan catatan quote singkat (maks. 280 karakter).
- **Creator Profile**: Statistik kreator (Pins, Followers, Following), tab **Pins**, **Boards**, **Disukai**, dan **Activity**.
- **Direct Messages & Notifications**: Pesan antar pengguna dan notifikasi dengan badge unread otomatis di header.
- **Content Moderation**: Fitur **Laporkan** (pin, komentar, pengguna) melalui `POST /api/v1/reports`.

### 3. Security, UX & Production Readiness
- **Rate Limiting**: Proteksi brute-force per IP pada endpoint autentikasi (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/resend-verification`, `/demo-login`).
- **Upload Security**: Validasi MIME type, ekstensi, ukuran file, dan **magic-byte signature** (JPEG, PNG, GIF, WEBP).
- **Fallback Verification & Reset Password**: Pop-up kode verifikasi/reset backup otomatis muncul jika email API (SendGrid) belum dikonfigurasi.
- **1-Click Demo Login**: Pengunjung/recruiter dapat langsung masuk dengan 1 klik di `/login`.
- **Dark Mode & Mobile Navigation**: Toggle tema terang/gelap dan *bottom navigation bar* untuk layar mobile.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  User["Browser / Mobile"] --> NextUI["Next.js Pages & React UI"]
  NextUI --> API["Next.js Serverless API (/api/v1/*)"]
  API --> RateLimit["Rate Limiter & Auth JWT"]
  API --> Upload["Magic-Byte Upload Validator"]
  RateLimit --> DB["Supabase PostgreSQL (Knex Pooler)"]
  Upload --> Storage["Supabase Storage (pins & avatars)"]
  API --> Email["SendGrid / Backup Pop-up Fallback"]
```

---

## Skema Database (Ringkas)

```mermaid
erDiagram
  users ||--o{ pins : creates
  users ||--o{ boards : owns
  boards ||--o{ board_pins : contains
  pins ||--o{ board_pins : saved_in
  pins ||--o{ pin_tags : has
  tags ||--o{ pin_tags : categorizes
  pins ||--o{ pin_likes : receives
  pins ||--o{ pin_comments : has
  pin_comments ||--o{ pin_comments : replies_to
  pin_comments ||--o{ comment_likes : receives
  pins ||--o{ pin_reposts : shared_as
  users ||--o{ follows : follows
  users ||--o{ notifications : receives
  users ||--o{ reports : submits
```

---

## Tech Stack

- **Frontend**: Next.js 15 (Pages Router), React 19, Tailwind CSS 3 (`darkMode: 'class'`), React Hook Form + Yup, Axios, React Masonry CSS, React Toastify, Heroicons, React Icons
- **Backend (Serverless)**: Next.js API Routes (`/api/v1/*`), Knex.js, PostgreSQL (`pg`), JWT (`jsonwebtoken`), Bcrypt, Formidable
- **Storage & Infra**: Supabase Storage, Vercel, GitHub Actions CI
- **Testing**: Node.js built-in test runner (`node --test`) + Playwright E2E smoke spec

---

## Menjalankan Secara Lokal

### 1. Install Dependencies
```bash
npm install
```

### 2. Konfigurasi Environment (`client/.env.local`)
```env
DATABASE_URL=postgresql://user:password@host:6543/postgres
JWT_SECRET=your_jwt_secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
# Opsional (jika tidak diisi, mode pop-up backup aktif otomatis):
SENDGRID_API_KEY=your_sendgrid_api_key
SENDER_EMAIL=noreply@arteryproject.me
```

### 3. Jalankan Development Server
```bash
npm run dev
```
Aplikasi berjalan di `http://localhost:3001`.

### 4. Jalankan Automated Tests, Seed Data & Build
```bash
npm test
npm run seed   # Opsional: isi data dummy (membutuhkan DATABASE_URL)
npm run build
```

---

## Studi Kasus Teknis (Portfolio Highlights)
1. **Migrasi Backend Express → Serverless Next.js (Vercel)**: Menghindari batas koneksi *Session Mode* dengan pooling terkontrol (`max: 2`, `idleTimeoutMillis`) dan index database (`0010_add_performance_indexes.js`).
2. **Keamanan Upload Tanpa Trust Header**: Validasi *magic-byte signature* pada buffer gambar di `client/src/lib/server/upload.js` untuk mencegah upload file palsu yang hanya mengganti `Content-Type` atau ekstensi.
3. **Single-Use Reset Password Tanpa Migrasi Kolom**: Token JWT reset password menyertakan potongan signature hash password saat ini (`pwdSig`), sehingga token otomatis hangus begitu password berhasil diubah.
