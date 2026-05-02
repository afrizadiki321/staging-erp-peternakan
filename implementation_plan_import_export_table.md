# Rencana Implementasi: Fitur Import "Merge" (Gabungkan Data)

Fitur import saat ini menghapus seluruh data di tabel sebelum memasukkan data dari backup (`Replace`). Hal ini berbahaya jika pengguna hanya ingin mengembalikan data lama tanpa kehilangan data bulan-bulan terbaru.

Untuk mengatasi hal ini, saya akan menambahkan algoritma cerdas yang memungkinkan pengguna memilih metode import, serta sistem otomatis yang mencegah data ganda (duplikat).

## Perubahan yang Diusulkan

### 1. Penambahan Opsi Metode Import di UI
Di halaman **Pengaturan (Settings.jsx)** pada bagian modal Import Backup, saya akan menambahkan dua pilihan (Radio Button / Dropdown):
- **Timpa Semua (Replace):** Mode saat ini. Menghapus semua data lama dan menggantinya dengan data dari file backup. (Ideal untuk pindah server / reset).
- **Gabungkan Data (Merge) [BARU]:** Mode aman. Data saat ini tidak akan dihapus. Data dari backup akan disuntikkan/ditambahkan.

### 2. Algoritma Pencegahan Duplikasi (Deduplikasi)
Jika pengguna memilih mode **Merge**, algoritma berikut akan dijalankan untuk setiap tabel:
1. Mengambil (fetch) seluruh data yang ada di tabel saat ini.
2. Membuang kolom `id` dan `created_at` dari data existing maupun data backup, karena id bisa berbeda tapi isinya sama.
3. Membuat **Sidik Jari (Hash/Stringify)** dari setiap baris data existing.
4. Mengecek setiap baris data dari file backup. Jika "Sidik Jari" data backup sudah ada di database, maka data tersebut akan **diabaikan (di-skip)**.
5. Hanya memasukkan (insert) data dari backup yang **benar-benar baru / belum ada** di database.

### 3. Pembaruan Log & Notifikasi
- Laporan hasil import akan lebih detail. Misalnya: *"Berhasil mengimpor 50 data baru. 200 data diabaikan karena sudah ada (duplikat)."*
- Mencatat aksi dengan jelas di `backup_logs` dan `security_logs`.

## File yang Dimodifikasi
#### [MODIFY] `src/pages/Settings.jsx`
- Menambahkan state `importMode` ('merge' atau 'replace').
- Memodifikasi UI Modal Import.
- Memodifikasi fungsi `importData()` untuk mengimplementasikan algoritma deduplikasi.

