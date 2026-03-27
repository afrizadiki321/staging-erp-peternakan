-- =============================================
-- AyamKu ERP - Migration: Production Tables
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Change egg_entries columns from integer to numeric for KG storage
ALTER TABLE egg_entries ALTER COLUMN putih TYPE numeric(10,2) USING putih::numeric;
ALTER TABLE egg_entries ALTER COLUMN krem TYPE numeric(10,2) USING krem::numeric;
ALTER TABLE egg_entries ALTER COLUMN bs TYPE numeric(10,2) USING bs::numeric;
ALTER TABLE egg_entries ALTER COLUMN fresh TYPE numeric(10,2) USING fresh::numeric;

-- 2. Drop the unique constraint on produksi_harian (allows multiple entries per day)
ALTER TABLE produksi_harian DROP CONSTRAINT IF EXISTS produksi_harian_kandang_id_tanggal_key;

-- 3. Fix RLS policies to allow anon/public access (since app uses hardcoded login, not Supabase Auth)
-- Drop old policies that require auth.uid()
DROP POLICY IF EXISTS "Users can manage own kandang" ON kandang;
DROP POLICY IF EXISTS "Users can manage own produksi" ON produksi_harian;
DROP POLICY IF EXISTS "Users can manage own egg entries" ON egg_entries;
DROP POLICY IF EXISTS "Users can manage own harga" ON harga_telur;
DROP POLICY IF EXISTS "Users can manage own flocks" ON flocks;

-- Create new public access policies
CREATE POLICY "Allow public access to kandang" ON kandang FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to produksi_harian" ON produksi_harian FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to egg_entries" ON egg_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to harga_telur" ON harga_telur FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to flocks" ON flocks FOR ALL USING (true) WITH CHECK (true);
