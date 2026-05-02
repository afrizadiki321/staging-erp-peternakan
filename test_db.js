import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const urlMatch = env.match(/VITE_SUPABASE_URL=(.*)/);
const keyMatch = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/);

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function check() {
  const { data: kandangs } = await supabase.from('kandang').select('id, nama').limit(1);
  if (!kandangs || kandangs.length === 0) return console.log("no kandang");
  const kid = kandangs[0].id;
  const { data, error } = await supabase.from('kandang').update({
     jumlah_awal: 1385,
     umur_awal: 72,
     tanggal_mulai: '2026-05-01'
  }).eq('id', kid).select();
  console.log("Update Error:", error);
  console.log("Update Data:", data);
}
check();
