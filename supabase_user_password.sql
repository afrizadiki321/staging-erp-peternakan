-- =============================================
-- AyamKu ERP - Menambahkan Password ke Tabel Users
-- Run this in the SQL Editor of your Supabase project
-- =============================================

-- 1. Tambah kolom password ke tabel users
ALTER TABLE users ADD COLUMN IF NOT EXISTS password text DEFAULT 'password123';

-- 2. Set default password untuk semua user yang sudah ada
-- Password default: bagian depan email + "123"
-- Contoh: budi@ayamsejahtera.co.id -> budi123

UPDATE users SET password = CONCAT(SPLIT_PART(email, '@', 1), '123')
WHERE password IS NULL OR password = 'password123';

-- Verifikasi hasilnya
-- SELECT id, name, email, password, role FROM users;
