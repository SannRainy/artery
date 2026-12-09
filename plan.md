# Plan Renovasi & Upgrade Artery Project (Portfolio Ready)

Target: Mengubah **Artery** menjadi platform *visual discovery & social creative* (perpaduan **Pinterest + Instagram/Threads**) yang terasa seperti produk digital nyata, stabil di production, dan layak menjadi portofolio profesional.

---

## Tiga Pengalaman Utama (North Star)
1. **Visual Discovery (Pinterest)**: Masonry grid, infinite scroll, dan pencarian cepat yang langsung menampilkan konten visual menarik.
2. **Social Interaction (Instagram / Threads)**: Like, komentar, repost, dan follow yang terasa natural.
3. **Creator Identity**: Profil kreator sebagai tempat memamerkan karya, koleksi (Boards), dan identitas kreatif.

---

## Phase 1 — Stabilization *(Prioritas Tertinggi)*
- **API Standardization**: Helper response & error terpusat (`{ success, data, error, meta }`) agar konsisten di seluruh `/api/v1/*`, tetap kompatibel dengan consumer frontend yang ada.
- **Database Optimization**:
  - Konfigurasi koneksi optimal untuk Supabase Transaction Pooler (`port 6543`) di environment serverless Vercel.
  - Migrasi index database (`pins.created_at`, `pin_likes(pin_id, user_id)`, `follows(follower_id, following_id)`, `notifications(user_id, is_read)`, `messages(conversation_id, created_at)`).
  - Strategi *cascading delete / account deletion* yang aman dan bersih.
  - Dukungan *cursor-based pagination* pada feed utama.
- **Authentication Security**: Rate limiting pada endpoint sensitif (`/users/login`, `/users/register`, `/users/forgot-password`, `/users/reset-password`, `/users/resend-verification`).
- **Upload Security**: Validasi ketat MIME type, ekstensi file, ukuran maksimum, dan *magic-byte signature* (JPEG/PNG/GIF/WEBP) sebelum upload ke Supabase Storage.
- **Error Handling**: Penanganan error terpusat di backend dan *error/empty state* yang jelas di frontend.

---

## Phase 2 — Core Experience
- **Boards & Save Pin**: Simpan pin ke koleksi/board (publik maupun privat).
- **Multi-tag**: Dukung banyak tag per pin serta filter tag populer.
- **Smart Search**: Debounce, search history, saran pencarian, dan empty state yang informatif.
- **For You / Following Feed**: Tab eksplorasi umum vs konten dari kreator yang diikuti + ranking feed sederhana (kombinasi recency & engagement).
- **Creator Profile**: Lengkapi tab **Pins**, **Boards/Saved**, **Liked**, statistik kreator, serta pengaturan privasi visibilitas profil/konten.

---

## Phase 3 — Social Ecosystem
- **Nested Comments**: Balas komentar (*threaded reply*) dan like komentar.
- **Repost / Quote**: Bagikan ulang pin dengan catatan singkat ala Threads.
- **Notifications & Direct Messages**: Realtime ringan (Supabase Realtime / polling efisien) dengan badge unread di header.
- **Content Moderation & Reporting**: Fitur report pin, user, dan komentar, serta mekanisme moderasi/sembunyikan konten bermasalah.

---

## Phase 4 — UI/UX Polish
- **Design System**: Standarisasi komponen UI (`Button`, `Input`, `Modal`, `Skeleton`).
- **Skeleton Loading, Error State & Optimistic Updates**: Pengalaman loading dan interaksi yang instan.
- **Dark Mode**: Preferensi tema terang/gelap.
- **Mobile Navigation**: *Bottom navigation bar* ala Instagram/Threads untuk layar mobile + layout responsif.

---

## Phase 5 — Production & Portfolio
- **Automated Testing**: Unit test, integration test API, dan End-to-End test (Playwright) untuk alur utama.
- **CI/CD**: GitHub Actions untuk lint, build check, dan test otomatis sebelum deploy ke Vercel.
- **Portfolio Packaging**: `README.md` profesional (arsitektur, ERD, tech stack, studi kasus teknis), akun demo (*1-click demo login*), serta screenshot/GIF preview.
