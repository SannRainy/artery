# AGENT.md — Panduan Kerja AI Agent di Repositori Artery

Dokumen ini berisi konteks teknis, konvensi, dan aturan penting bagi AI coding agent yang bekerja pada repositori **Artery**.

## 1. Struktur Monorepo & Workspace

- Repositori ini menggunakan **npm workspaces** (`"workspaces": ["client", "server"]` di `package.json` root).
- **Frontend (`client/`, package `artery_frontend`)**: Next.js 15 (Pages Router), React 19, Tailwind CSS.
  - Konfigurasi Next.js berada di `client/next.config.js` (bukan di root).
  - Jangan pernah melakukan commit folder `client/.next`.
- **Backend (`server/`, package `artery_backend`)**: Express.js 4, Knex.js, PostgreSQL (`pg`), Supabase Storage.

## 2. Perintah Penting

- Install seluruh dependencies: `npm install` (dari root)
- Jalankan frontend dev (port 3001): `npm run dev`
- Build frontend production: `npm --workspace client run build`
- Jalankan backend (port 3000): `npm run start` atau `npm --workspace server run dev`
- Migrasi database: `npm --workspace server run migrate`
- Jalankan test backend (Jest + Supertest): `npm --workspace server test`

## 3. Konvensi Kode & Pitfall yang Harus Dihindari

1. **Komunikasi API Frontend (`client/src/services/api.js`)**:
   - Selalu gunakan instance Axios `api` dari `client/src/services/api.js` yang sudah memiliki baseURL `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'`.
   - Interceptor di `api.js` sudah otomatis menyisipkan header `Authorization` dari `Cookies.get('token')` dan mengatur `multipart/form-data` untuk `FormData`. Jangan mengimpor `getAuthHeaders` dari `services/auth` (fungsi tersebut tidak diekspor dari `services/auth.js`).
   - Pastikan seluruh helper yang mengakses `window` atau `localStorage` memeriksa `typeof window !== 'undefined'` agar tidak gagal saat pre-rendering / SSR Next.js.

2. **Konsistensi Export**:
   - Fungsi follow/unfollow di `client/src/lib/api/profile.js` bernama `toggleFollowUser` (bukan `followUser`).
   - Jika menggunakan `handleApiError`, pastikan diimpor dari `client/src/lib/errorHandler.js`.

3. **CORS & Environment Variable**:
   - Frontend bergantung pada `NEXT_PUBLIC_API_URL` (harus menyertakan `/api/v1`, contoh: `https://<backend-host>/api/v1`).
   - Backend (`server/app.js`) memvalidasi `Origin` melalui `allowedOrigins` + pola `https://*.vercel.app`. Jika menambah domain custom baru, perbarui `allowedOrigins` atau set `FRONTEND_URL` di environment backend.
   - Jangan hardcode `http://localhost:3000` tanpa fallback ke environment variable.

4. **Database & Storage**:
   - Backend menggunakan PostgreSQL untuk `development` dan `production`, serta `mysql2` untuk `test` (`server/knexfile.js`). Saat menulis query Knex baru, perhatikan kompatibilitas dialek SQL (seperti `RANDOM()` vs `RAND()` pada `server/routes/pins.js`).
   - Upload gambar pin menggunakan `multer.memoryStorage()` dan diunggah ke Supabase Storage via `server/utils/supabaseClient.js`.

## 4. Checklist Sebelum Menyelesaikan Tugas

- Jika mengubah file di `client/`, pastikan tidak ada `Attempted import error` atau penggunaan API browser tanpa guard saat `next build`.
- Jika mengubah route atau middleware di `server/`, jalankan `npm --workspace server test` jika environment test tersedia.
- Pastikan tidak ada kredensial/secret (`.env`, API key, service key) yang ter-commit ke repositori.
