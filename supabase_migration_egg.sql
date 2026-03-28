-- =============================================
-- AyamKu ERP - Migration: Production Tables
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Add new columns to kandang table (for Manajemen Ternak)
ALTER TABLE kandang ADD COLUMN IF NOT EXISTS strain text DEFAULT 'Hy-Line Brown';
ALTER TABLE kandang ADD COLUMN IF NOT EXISTS jumlah integer DEFAULT 0;
ALTER TABLE kandang ADD COLUMN IF NOT EXISTS umur text DEFAULT '';
ALTER TABLE kandang ADD COLUMN IF NOT EXISTS status text DEFAULT 'Aktif';

-- 2. Change egg_entries columns from integer to numeric for KG storage
ALTER TABLE egg_entries ALTER COLUMN putih TYPE numeric(10,2) USING putih::numeric;
ALTER TABLE egg_entries ALTER COLUMN krem TYPE numeric(10,2) USING krem::numeric;
ALTER TABLE egg_entries ALTER COLUMN bs TYPE numeric(10,2) USING bs::numeric;
ALTER TABLE egg_entries ALTER COLUMN fresh TYPE numeric(10,2) USING fresh::numeric;

-- 3. Drop the unique constraint on produksi_harian (allows multiple entries per day)
ALTER TABLE produksi_harian DROP CONSTRAINT IF EXISTS produksi_harian_kandang_id_tanggal_key;

-- 4. Fix RLS policies to allow anon/public access (app uses hardcoded login, not Supabase Auth)
DROP POLICY IF EXISTS "Users can manage own kandang" ON kandang;
DROP POLICY IF EXISTS "Users can manage own produksi" ON produksi_harian;
DROP POLICY IF EXISTS "Users can manage own egg entries" ON egg_entries;
DROP POLICY IF EXISTS "Users can manage own harga" ON harga_telur;
DROP POLICY IF EXISTS "Users can manage own flocks" ON flocks;

-- Also drop any previously created public policies (idempotent)
DROP POLICY IF EXISTS "Allow public access to kandang" ON kandang;
DROP POLICY IF EXISTS "Allow public access to produksi_harian" ON produksi_harian;
DROP POLICY IF EXISTS "Allow public access to egg_entries" ON egg_entries;
DROP POLICY IF EXISTS "Allow public access to harga_telur" ON harga_telur;
DROP POLICY IF EXISTS "Allow public access to flocks" ON flocks;

-- Create new public access policies
CREATE POLICY "Allow public access to kandang" ON kandang FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to produksi_harian" ON produksi_harian FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to egg_entries" ON egg_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to harga_telur" ON harga_telur FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to flocks" ON flocks FOR ALL USING (true) WITH CHECK (true);

-- 5. Update existing kandang with default jumlah if empty
UPDATE kandang SET jumlah = 1660, strain = 'Hy-Line Brown', status = 'Aktif' WHERE jumlah IS NULL OR jumlah = 0;
