-- =============================================
-- AyamKu ERP - Migrasi Email Domain ke .com
-- dan Update Password Dicky
-- Run this in the SQL Editor of your Supabase project
-- =============================================

-- 1. Update semua email dari .my.id ke .com
UPDATE users SET email = REPLACE(email, '@ayamsejahtera.my.id', '@ayamsejahtera.com')
WHERE email LIKE '%@ayamsejahtera.my.id';

-- 2. Update semua email dari .co.id ke .com
UPDATE users SET email = REPLACE(email, '@ayamsejahtera.co.id', '@ayamsejahtera.com')
WHERE email LIKE '%@ayamsejahtera.co.id';

-- 3. Set password Dicky ke PeternakanSejahtera321;
UPDATE users SET password = 'PeternakanSejahtera321;'
WHERE email ILIKE 'dicky@ayamsejahtera.com';

-- 4. Update farm_email di app_settings
UPDATE app_settings SET value = 'info@ayamsejahtera.com'
WHERE key = 'farm_email' AND value LIKE '%ayamsejahtera.my.id%';

-- Verifikasi
-- SELECT id, name, email, password, role FROM users;
