# 🚀 Panduan Lengkap Integrasi Supabase

Dokumen ini menjelaskan langkah-langkah menghubungkan aplikasi **AyamKu ERP** dengan database **Supabase** agar data tersimpan secara permanen (cloud).

---

## 1. Buat Akun & Proyek Supabase

1.  Buka [https://supabase.com/](https://supabase.com/) dan klik **"Start your project"**.
2.  Login menggunakan akun GitHub atau email Anda.
3.  Klik tombol hijau **"New Project"**.
4.  Pilih **Organization** (jika diminta, buat baru saja).
5.  Isi formulir pembuatan proyek:
    *   **Name:** `PeternakanApp` (atau nama lain terserah Anda).
    *   **Database Password:** Buat password yang kuat (simpan ini, tapi kita jarang pakai manual).
    *   **Region:** Pilih yang terdekat, misalnya **Singapore (Southeast Asia)**.
    *   **Pricing Plan:** Pilih **Free** ($0/month).
6.  Klik **"Create new project"**. Tunggu beberapa menit hingga proses setup selesai (status berubah jadi hijau/aktif).

---

## 2. Dapatkan Kunci API (Credentials)

Setelah proyek aktif:
1.  Di dashboard proyek Anda, lihat menu di sebelah kiri.
2.  Klik **Settings** (ikon gerigi ⚙️) -> lalu pilih **API**.
3.  Di bagian **Project URL**, salin URL yang ada.
4.  Di bagian **Project API keys**, cari yang labelnya `anon` / `public`. Salin kuncinya.

> **PENTING:** Jangan bagikan kunci `service_role` / `secret` Anda ke siapa pun atau menaruhnya di kode frontend!

---

## 3. Hubungkan ke Aplikasi React

1.  Kembali ke VS Code (Project lokal Anda).
2.  Buat file baru di folder paling luar (sejajar dengan `package.json`) bernama `.env`.
3.  Isi file `.env` tersebut dengan data yang Anda salin tadi:

```env
VITE_SUPABASE_URL=https://proyek-anda.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

*Pastikan tidak ada spasi di sekitar tanda sama dengan (=).*

---

## 4. Buat Tabel Database

Ada **3 file SQL** yang harus dijalankan secara berurutan:

1.  Kembali ke dashboard Supabase di browser.
2.  Klik menu **SQL Editor** (ikon terminal `>_` di menu kiri).
3.  Klik **"New Query"**.

### Script 1: Tabel Utama (Ternak & Produksi)
4.  Buka file `supabase_setup.sql` → **Copy semua isinya** → **Paste** ke SQL Editor → **Run**.

### Script 2: Tabel Keuangan
5.  Klik **"New Query"** lagi.
6.  Buka file `supabase_finance.sql` → **Copy semua isinya** → **Paste** → **Run**.

### Script 3: Tabel Inventori, Pembelian & Penjualan
7.  Klik **"New Query"** lagi.
8.  Buka file `supabase_inventory_sales.sql` → **Copy semua isinya** → **Paste** → **Run**.

> **PENTING:** Script ke-3 berisi trigger database yang otomatis menambah/mengurangi stok inventori saat ada transaksi pembelian atau penjualan.

*Jika berhasil, akan muncul pesan "Success" untuk masing-masing query.*

---

## 5. Verifikasi & Jalankan

1.  Di terminal VS Code, matikan server jika sedang jalan (`Ctrl + C`).
2.  Jalankan ulang server:
    ```bash
    npm run dev
    ```
3.  Buka aplikasi di browser (`http://localhost:5173/`).
4.  Masuk ke menu **Manajemen Ternak**.
5.  Anda seharusnya melihat data kandang yang berasal dari database Supabase (bukan mock data lagi).
6.  **Coba Tambah Data:** Klik "Tambah Kandang", isi form, dan simpan. Refresh halaman untuk memastikan data tersimpan.

---

## Catatan Tambahan (Troubleshooting)

*   **Data Kosong?** Pastikan Anda sudah menjalankan script SQL di langkah 4.
*   **Error 404/Network Error?** Periksa kembali file `.env` Anda, pastikan URL dan Key sudah benar dan tidak tertukar.
*   **Supabase Client:** Kode penghubung ada di `src/lib/supabaseClient.js`. Jangan ubah file ini kecuali Anda tahu apa yang Anda lakukan.
