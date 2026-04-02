-- ===== MIGRASI: Tambah kandang_id ke finance_ransum =====
-- Jalankan SQL ini di Supabase SQL Editor

-- 1. Tambah kolom kandang_id
ALTER TABLE finance_ransum ADD COLUMN IF NOT EXISTS kandang_id BIGINT REFERENCES kandang(id);

-- 2. Index untuk query per-kandang per-tanggal
CREATE INDEX IF NOT EXISTS idx_finance_ransum_kandang_tanggal ON finance_ransum(kandang_id, tanggal);

-- 3. Hapus data lama yang tidak punya kandang_id (opsional, uncomment jika mau bersihkan)
-- DELETE FROM finance_ransum WHERE kandang_id IS NULL;
