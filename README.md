<div align="center">
  <img src="public/assets/logo-gdgoc.png" alt="GDGoC Universitas Hasanuddin Logo" width="110" />

  <h1>GDGoC Universitas Hasanuddin — Creative Media Gallery</h1>

  <p>
    <strong>Portal Galeri Foto &amp; Arsip Dokumentasi Event Google Developer Groups on Campus Universitas Hasanuddin</strong><br />
    Jelajahi, cari, pratinjau, dan unduh ribuan foto &amp; video dokumentasi event langsung di dalam web tanpa perlu berpindah ke Google Drive — lengkap dengan kunci password per subfolder dan Studio Admin Creative Media.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000000" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=ffffff" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=ffffff" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=ffffff" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=ffffff" alt="Supabase" />
  </p>
</div>

---

## Fitur Utama

### Galeri Publik (Mobile-First Light Theme)
- **Tampilan In-Web Penuh (Tanpa Redirect ke Google Drive)**: Pengunjung dapat melihat, mencari nama file, memperbesar foto di **Fullscreen Lightbox** (navigasi panah/keyboard + tombol **Unduh Asli**), serta memutar video langsung lewat **Inline Video Player**.
- **Wajib Pilih Subfolder**: Setiap album event memisahkan dokumentasi ke dalam subfolder (seperti `Member_Photo`, `CoreTeam_Photo`, `Photo (Edited)`, `Photo (Ori)`, dan `Video`) tanpa mengekspos folder induk Google Drive.
- **Proteksi Password per Subfolder**: Subfolder tertentu (mis. dokumentasi internal Core Team) dapat dikunci dengan password yang diverifikasi langsung di server PostgreSQL.
- **Pencarian, Filter Kategori & Sorotan Event**: Cari berdasarkan nama event, lokasi, atau kategori (`Tech Talk`, `Study Jam`, `Info Session`, `Workshop`, `Hackathon`, `Community`).
- **Identitas Visual Resmi GDGoC UnHas**: Dibangun dengan tema light hangat (`#FFFDF7` & `#FFF4D5`), palet warna resmi Google/GDGoC (`#0061FF`, `#EA4335`, `#FBBC05`, `#109D58`), serta elemen 3D star, puzzle, wave, dan chevron.

### Studio Creative Media (Admin Panel)
- **Kelola Album & Subfolder**: Tambah, edit, hapus (*soft delete*), pin sorotan utama (*Featured*), serta atur status **Publik / Draft**.
- **Atur Password per Subfolder**: Aktifkan atau ubah password pada masing-masing subfolder kapan saja.
- **Smart Google Drive Parser & Storage Upload**: Mendukung link foto Google Drive (otomatis dikonversi menjadi gambar tampil) maupun upload foto cover langsung ke **Supabase Storage (`event-media`)**.

---

## Arsitektur Keamanan

Seluruh operasi sensitif ditangani di sisi server menggunakan **Supabase PostgreSQL `SECURITY DEFINER` RPCs**:

| Lapisan | Implementasi |
| :--- | :--- |
| **Autentikasi Admin** | Password di-hash menggunakan `pgcrypto` (`bcrypt`) di PostgreSQL — tidak ada password yang disimpan di kode frontend. |
| **Manajemen Sesi** | Login menerbitkan session token acak 64-karakter (`cm_admin_sessions`, berlaku 7 hari) dan otomatis di-revoke saat logout. |
| **Proteksi Subfolder** | `cm_get_public_albums()` hanya mengirim flag `isLocked: true/false` — **0 password** dan **0 URL folder Drive** dikirim ke browser publik. |
| **Gated Media Fetch** | `cm_get_subfolder_media()` memverifikasi password subfolder (atau token admin valid) di server sebelum mengembalikan daftar file foto/video. |
| **Environment Secrets** | Kredensial Supabase disimpan di `.env` lokal (di-ignore oleh Git) dan hanya template `.env.example` yang diunggah ke repositori. |

---

## Struktur Proyek

```text
├── public/
│   └── assets/                  # Logo GDGoC UnHas & elemen visual 3D resmi
├── src/
│   ├── components/
│   │   ├── CreativeMediaApp.tsx # Halaman utama Galeri Publik & Studio Media
│   │   ├── AlbumDetailModal.tsx # Picker Subfolder, Password Gate, Grid In-Web & Lightbox
│   │   ├── AlbumEditorModal.tsx # Form Tambah/Edit Album, Subfolder & Password
│   │   ├── AdminLoginModal.tsx  # Login Admin Creative Media
│   │   └── DriveImage.tsx       # Smart Google Drive image loader dengan fallback
│   ├── context/
│   │   └── GalleryContext.tsx   # State global & sinkronisasi RPC Supabase
│   ├── lib/
│   │   ├── supabase.ts          # Inisialisasi client Supabase & upload Storage
│   │   └── db.ts                # Wrapper RPC aman Supabase
│   └── utils/
│       ├── gdrive.ts            # Parser ID file/folder Google Drive & helper URL
│       └── eventCovers.ts       # Fallback cover editorial GDGoC UnHas
├── .env.example                 # Template environment variable
├── index.html
└── vite.config.ts               # Konfigurasi Vite (--host aktif untuk akses LAN/HP)
```

---

## Menjalankan Secara Lokal

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Dalvyn26/gdgocmediaweb.git
cd gdgocmediaweb
npm install
```

### 2. Konfigurasi Environment Variable
Salin `.env.example` menjadi `.env` lalu isi URL dan Publishable/Anon Key proyek Supabase Anda:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

### 3. Jalankan Development Server (Bisa Diakses dari HP)
```bash
npm run dev
```
Vite otomatis berjalan dengan `--host` sehingga Anda bisa membukanya di laptop (`http://localhost:5173`) maupun langsung dari browser HP pada Wi-Fi/hotspot yang sama melalui alamat `Network:` yang muncul di terminal.

### 4. Build Produksi
```bash
npm run build
```

---

<div align="center">
  <p>Dibuat untuk <strong>Creative Media — Google Developer Groups on Campus Universitas Hasanuddin</strong></p>
</div>
