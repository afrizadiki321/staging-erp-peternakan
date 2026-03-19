# 🐔 AyamKu ERP - Sistem Manajemen Peternakan

Aplikasi manajemen peternakan ayam petelur berbasis web modern yang dibangun menggunakan **React** dan **Vite**.

![Penyimpanan Data](https://img.shields.io/badge/Data-Supabase-green) ![Frontend](https://img.shields.io/badge/Frontend-React-blue)

## 📋 Fitur Utama
*   **Dashboard**: Ringkasan performa peternakan (Populasi, Produksi Telur, Pendapatan).
*   **Manajemen Ternak**: Pencatatan data kandang, populasi, dan mortalitas.
*   **Inventori**: Stok pakan, obat-obatan, dan telur.
*   **Keuangan**: Pencatatan pemasukan dan pengeluaran.
*   **E-Commerce**: Toko online sederhana untuk penjualan produk.

---

## 🚀 Panduan Instalasi (Dari Awal)

Ikuti langkah-langkah ini untuk menjalankan proyek di komputer Anda.

### 1. Prasyarat
Pastikan Anda sudah menginstal:
*   [Node.js](https://nodejs.org/) (Versi 16 atau terbaru).
*   Git (Opsional, untuk clone repository).

### 2. Instalasi Dependensi
Buka terminal di folder proyek ini, lalu jalankan:

```bash
npm install
```

> **Catatan:** Perintah ini akan mengunduh semua pustaka yang dibutuhkan seperti `react`, `react-dom`, `vite`, `lucide-react`, dan `@supabase/supabase-js`.

### 3. Konfigurasi Database (Supabase)
Agar fitur **Manajemen Ternak** dapat menyimpan data secara permanen, Anda perlu menghubungkan aplikasi ke Supabase.

1.  Buat file baru bernama `.env` di folder utama proyek (sejajar dengan `package.json`).
2.  Salin isi dari `.env.example` ke dalam `.env`.
3.  Ikuti panduan lengkap pembuatan database di file: 👉 **[SUPABASE_SETUP.md](./SUPABASE_SETUP.md)**.
    *   *Panduan ini mencakup cara daftar akun, membuat proyek, dan menyalin API Key.*

### 4. Menjalankan Aplikasi
Setelah database terhubung (atau jika ingin melihat tampilan saja):

```bash
npm run dev
```

Buka browser dan akses: `http://localhost:5173/`

---

## 🛠️ Modifikasi Kode yang Telah Dilakukan

Jika Anda baru mengambil alih proyek ini, berikut adalah perubahan penting yang baru saja diterapkan untuk memperbaiki *blank screen* dan menambahkan database:

1.  **Perbaikan Konfigurasi Vite**:
    *   Menambahkan file `vite.config.js` yang sebelumnya hilang agar React dapat berjalan.
    *   Menginstal plugin `@vitejs/plugin-react`.

2.  **Integrasi Supabase**:
    *   Menginstal `@supabase/supabase-js`.
    *   Membuat file koneksi di `src/lib/supabaseClient.js`.
    *   Mengubah halaman `src/pages/FlockManagement.jsx` untuk mengambil data dari Supabase (bukan lagi data palsu/mock).

---

## 📂 Struktur Proyek

```
peternakan-app/
├── public/                 # Aset statis (favicon, dll)
├── src/
│   ├── components/         # Komponen UI (Sidebar, Header, Layout)
│   ├── data/               # Mock Data (Data sementara untuk fitur yang belum ada DB)
│   ├── lib/                # Konfigurasi Library (Supabase Client)
│   ├── pages/              # Halaman Utama (Dashboard, Manajemen Ternak, dll)
│   ├── App.jsx             # Routing Aplikasi
│   └── main.jsx            # Entry Point React
├── .env                    # Environment Variables (JANGAN DI-UPLOAD KE GITHUB)
├── package.json            # Daftar Dependensi
├── supabase_setup.sql      # Script SQL untuk membuat tabel database
└── vite.config.js          # Konfigurasi Vite Server
```
