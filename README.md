<div align="center">
  <img src="public/assets/logo-gdgoc.png" alt="GDGoC Universitas Hasanuddin Logo" width="110" />

  <h1>GDGoC Universitas Hasanuddin — Creative Media Gallery</h1>

  <p>
    <strong>Portal Galeri Foto &amp; Arsip Dokumentasi Event Google Developer Groups on Campus Universitas Hasanuddin</strong><br />
    Jelajahi, cari, pratinjau, dan unduh ribuan foto &amp; video dokumentasi event langsung di dalam web tanpa perlu berpindah ke Google Drive — lengkap dengan proteksi password per subfolder, tombol Back native HP, dan Studio Admin Creative Media.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000000" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=ffffff" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=ffffff" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=ffffff" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%26_Edge_Functions-3ECF8E?style=for-the-badge&logo=supabase&logoColor=ffffff" alt="Supabase" />
  </p>

  <br />

  <img src="docs/screenshots/hero-mockup.jpg" alt="GDGoC Universitas Hasanuddin Creative Media Gallery Multi-Device Mockup" width="100%" />
</div>

---

## Tangkapan Layar Aplikasi

### Tampilan Desktop

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Beranda &amp; Sorotan Event Terbaru</strong><br /><br />
      <img src="docs/screenshots/desktop-hero.png" alt="Beranda dan Sorotan Event GDGoC UnHas" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Direktori Album &amp; Filter Kategori</strong><br /><br />
      <img src="docs/screenshots/desktop-gallery.png" alt="Direktori Album Dokumentasi GDGoC UnHas" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Galeri Subfolder In-Web &amp; Indikator Kunci Sandi</strong><br /><br />
      <img src="docs/screenshots/desktop-subfolder-grid.png" alt="Galeri Foto Subfolder In-Web" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Fullscreen Lightbox &amp; Direct Download Asli</strong><br /><br />
      <img src="docs/screenshots/desktop-lightbox.png" alt="Fullscreen Lightbox dan Unduh Langsung" width="100%" />
    </td>
  </tr>
</table>

### Tampilan Mobile-First

<div align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Tampilan Mobile-First GDGoC UnHas Creative Media Gallery" width="300" />
  <p><em>Dirancang mobile-first dengan dukungan tombol Back native HP (Lightbox → Grid Foto → Pilih Subfolder → Home) tanpa keluar dari web.</em></p>
</div>

---

## Fitur Utama

### Galeri Publik (Mobile-First Light Theme)
- **100% Tetap di Dalam Web (Tanpa Redirect ke Google Drive)**: Pengunjung dapat melihat grid foto responsif, mencari nama file, memperbesar foto di **Fullscreen Lightbox** (navigasi panah/keyboard), memutar video lewat **Inline Video Player**, serta **mengunduh file resolusi asli langsung** lewat Supabase Edge Function proxy (`download-media`).
- **Wajib Pilih Subfolder**: Setiap album event memisahkan dokumentasi ke dalam subfolder (mis. `Member_Photo`, `CoreTeam_Photo`, `Photo (Edited)`, `Photo (Ori)`, `Video`) tanpa mengekspos folder induk Google Drive.
- **Proteksi Password per Subfolder**: Subfolder internal tertentu dapat dikunci dengan password yang diverifikasi langsung di server PostgreSQL.
- **Navigasi Tombol Back Native HP**: Tersinkronisasi dengan `window.history` (`pushState` / `popstate`), sehingga menekan tombol Back atau *swipe back* di HP kembali ke tampilan sebelumnya di dalam web, bukan langsung menutup aplikasi.
- **Identitas Visual Resmi GDGoC UnHas**: Tema light hangat (`#FFFDF7` & `#FFF4D5`), palet warna resmi Google/GDGoC (`#0061FF`, `#EA4335`, `#FBBC05`, `#109D58`), tombol pill glossy, serta elemen 3D star, puzzle, wave, dan chevron.

### Studio Creative Media (Admin Panel)
- **Kelola Album & Subfolder**: Tambah, edit, hapus (*soft delete*), pin sorotan utama (*Featured*), serta ubah status **Publik / Draft**.
- **Atur Password per Subfolder**: Aktifkan, ubah, atau lepas password pada masing-masing subfolder kapan saja.
- **Smart Google Drive Parser & Supabase Storage**: Mendukung link foto Google Drive (otomatis dikonversi menjadi gambar tampil) maupun upload foto cover langsung ke **Supabase Storage (`event-media`)**.

---

## Arsitektur Keamanan

Seluruh autentikasi, proteksi subfolder, dan unduhan media diverifikasi di sisi server menggunakan **Supabase PostgreSQL `SECURITY DEFINER` RPCs** & **Edge Function**:

| Lapisan | Implementasi |
| :--- | :--- |
| **Autentikasi Admin** | Password di-hash menggunakan `pgcrypto` (`bcrypt`) di PostgreSQL — tidak ada kredensial yang disimpan di kode frontend. |
| **Manajemen Sesi** | Login menerbitkan session token acak 64-karakter (`cm_admin_sessions`, berlaku 7 hari) dan otomatis di-revoke saat logout. |
| **Proteksi Subfolder** | `cm_get_public_albums()` hanya mengirim flag `isLocked: true/false` — **0 password** dan **0 URL folder Drive** dikirim ke browser publik. |
| **Gated Media Fetch** | `cm_get_subfolder_media()` memverifikasi password subfolder (atau token admin valid) di server sebelum mengembalikan daftar file foto/video. |
| **Direct Download Proxy** | Edge Function `download-media` memverifikasi izin subfolder di server sebelum melakukan *streaming* file asli (`Content-Disposition: attachment`) langsung ke perangkat pengguna. |
| **Environment Secrets** | Kredensial Supabase disimpan di `.env` lokal (di-ignore Git); hanya template `.env.example` yang diunggah ke repositori. |

---

## Struktur Proyek

```text
├── docs/
│   └── screenshots/             # Hero mockup & tangkapan layar aplikasi
├── public/
│   └── assets/                  # Logo GDGoC UnHas & elemen visual 3D resmi
├── src/
│   ├── components/
│   │   ├── CreativeMediaApp.tsx # Galeri Publik, Studio Media & sinkronisasi History Back
│   │   ├── AlbumDetailModal.tsx # Picker Subfolder, Password Gate, Grid In-Web & Lightbox
│   │   ├── AlbumEditorModal.tsx # Form Tambah/Edit Album, Subfolder & Password
│   │   ├── AdminLoginModal.tsx  # Login Admin Creative Media
│   │   └── DriveImage.tsx       # Smart Google Drive image loader dengan fallback
│   ├── context/
│   │   └── GalleryContext.tsx   # State global & sinkronisasi RPC Supabase
│   ├── lib/
│   │   ├── supabase.ts          # Inisialisasi client Supabase & upload Storage
│   │   └── db.ts                # Wrapper RPC aman & direct Edge Function download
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
Vite berjalan dengan `--host` sehingga langsung dapat dibuka di laptop (`http://localhost:5173`) maupun dari browser HP pada Wi-Fi/hotspot yang sama lewat alamat `Network:` di terminal.

### 4. Build Produksi
```bash
npm run build
```

---

<div align="center">
  <p>Dibuat untuk <strong>Creative Media — Google Developer Groups on Campus Universitas Hasanuddin</strong></p>
</div>
