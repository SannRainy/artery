# Artery Project

Artery adalah aplikasi web berbagi karya seni dan inspirasi visual (bergaya Pinterest) yang dibangun dengan arsitektur monorepo npm workspaces: **Next.js** di sisi frontend (`client/`) dan **Express.js + Knex.js** di sisi backend (`server/`).

## Fitur Utama

- **Eksplorasi & Pencarian Pin**: Feed pin dengan layout masonry, filter kategori (`Pixel char`, `Illustration`, `Sketsa anime`, `Sketsa`, `Ilustrasi karakter`), dan pencarian dengan debounce.
- **Interaksi Pin**: Upload pin baru (disimpan ke Supabase Storage), like, dan komentar.
- **Profil & Sosial**: Halaman profil pengguna (`/users/[id]`), edit profil & avatar, follow/unfollow pengguna, serta linked accounts.
- **Pesan & Notifikasi**: Percakapan antar pengguna (`/messages`) dan notifikasi aktivitas (`/notifications`).
- **Autentikasi & Keamanan**: Registrasi, login berbasis JWT, verifikasi email (`/verify-email/[token]`), serta ubah password (`/settings/[tab]`).

## Tech Stack

### Frontend (`client/`)
- **Framework**: Next.js 15 (`pages` router) + React 19
- **Styling**: Tailwind CSS 3 + PostCSS + Autoprefixer
- **HTTP Client**: Axios (dengan interceptor JWT dari cookie)
- **UI & Form**: Heroicons, React Icons, Framer Motion, React Masonry CSS, React Toastify, React Hook Form + Yup

### Backend (`server/`)
- **Framework**: Express.js 4
- **Database & Query Builder**: PostgreSQL (`pg`) melalui Knex.js + `knex-paginate` (MySQL2 untuk environment `test`)
- **Storage**: Supabase Storage (`@supabase/supabase-js`) + Multer (memory storage, maks 5 MB)
- **Keamanan & Middleware**: Helmet, CORS, `express-rate-limit`, Compression, Morgan, JWT (`jsonwebtoken`), Bcrypt
- **Email**: Nodemailer / SendGrid (`SENDGRID_API_KEY`, `SENDER_EMAIL`)
- **Testing**: Jest + Supertest

## Struktur Repositori

```text
artery/
├── client/                  # Frontend Next.js (workspace: artery_frontend)
│   ├── next.config.js       # Konfigurasi Next.js & image remotePatterns
│   ├── generate-sitemap.mjs # Script postbuild untuk generate public/sitemap.xml
│   └── src/
│       ├── components/      # Auth, layout, messages, pins, profile, settings, ui
│       ├── contexts/        # AuthContexts.jsx
│       ├── hooks/           # Custom React hooks
│       ├── lib/             # API helpers (api/profile.js) & errorHandler
│       ├── pages/           # Halaman Next.js & API route (/api/proxy)
│       ├── services/        # Axios instance (api.js), auth.js, pins.js, dll.
│       ├── styles/          # Global CSS
│       └── utils/           # Helper functions
├── server/                  # Backend Express.js (workspace: artery_backend)
│   ├── app.js               # Entry point Express, middleware, CORS, error handler
│   ├── knexfile.js          # Konfigurasi Knex (development, production, test)
│   ├── middleware/          # Auth middleware (authenticate, optionalAuth)
│   ├── migrations/          # Skema database Knex (0001 - 0009)
│   ├── routes/              # users, pins, tags, messages, notifications, linkedAccounts
│   └── utils/               # supabaseClient.js, dll.
└── package.json             # Root npm workspaces
```

## Instalasi & Menjalankan Lokal

### 1. Install Dependencies
Jalankan dari root repositori:
```bash
npm install
```

### 2. Konfigurasi Environment Variables

#### Backend (`server/.env` atau root `.env`)
`server/app.js` memuat `.env` dari root repositori (`../.env` relatif terhadap `server/`).
```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@host:port/database
JWT_SECRET=your_jwt_secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
FRONTEND_URL=http://localhost:3001
SENDER_EMAIL=noreply@arteryproject.me
SENDGRID_API_KEY=your_sendgrid_api_key
```

#### Frontend (`client/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_BASE_URL=http://localhost:3001
```

### 3. Migrasi Database
```bash
npm --workspace server run migrate
```

### 4. Jalankan Development Server
Jalankan di dua terminal terpisah:
```bash
# Terminal 1 - Backend (default port 3000)
npm run start
# atau mode watch:
npm --workspace server run dev

# Terminal 2 - Frontend (port 3001)
npm run dev
```

### 5. Testing (Backend)
```bash
npm --workspace server test
```

## Deployment

- **Frontend (Vercel)**: Atur **Root Directory** ke `client` dan set `NEXT_PUBLIC_API_URL` ke `<URL_BACKEND>/api/v1`. Script `postbuild` akan otomatis menjalankan `node generate-sitemap.mjs`.
- **Backend (Railway / Node host)**: Jalankan `npm --workspace server start` (atau dari direktori `server/`: `npm start`) dengan seluruh environment variable backend terkonfigurasi.
