-- =============================================
-- AyamKu ERP - Menambahkan Password ke Tabel Users
-- Run this in the SQL Editor of your Supabase project
-- =============================================

-- 1. Tambah kolom password ke tabel users
ALTER TABLE users ADD COLUMN IF NOT EXISTS password text DEFAULT '123;';

-- 2. Set password untuk Dicky (superuser/admin)
UPDATE users SET password = 'PeternakanSejahtera321;'
WHERE email ILIKE 'dicky@ayamsejahtera.com';

-- 3. Set default password untuk user lain (nama depan + 123)
-- Contoh: budi@ayamsejahtera.com -> budi123
UPDATE users SET password = CONCAT(SPLIT_PART(email, '@', 1), '123')
WHERE email NOT ILIKE 'dicky@ayamsejahtera.com'
  AND (password IS NULL OR password = '123;');

-- Verifikasi hasilnya
-- SELECT id, name, email, password, role FROM users;
