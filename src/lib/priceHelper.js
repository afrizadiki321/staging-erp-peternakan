// ===== SHARED PRICE & DATA HELPERS =====
import { supabase } from './supabaseClient';

// Harga per KG (bukan per butir)
export const DEFAULT_PRICES = { putih: 22000, krem: 20000, bs: 12000, fresh: 25000, rusak: 5000 };

export const TELUR_TYPES = [
    { key: 'putih', label: 'Telur Kantong', emoji: '⚪', color: '#e5e7eb', colorDark: '#6b7280' },
    { key: 'krem', label: 'Telur Krem', emoji: '🥚', color: '#fde68a', colorDark: '#d97706' },
    { key: 'bs', label: 'Telur BS', emoji: '🔴', color: '#fecaca', colorDark: '#ef4444' },
    { key: 'fresh', label: 'Telur Fresh', emoji: '🟢', color: '#bbf7d0', colorDark: '#16a34a' },
    { key: 'rusak', label: 'Telur Rusak', emoji: '🟤', color: '#f5eacb', colorDark: '#8b5cf6' },
];

export const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const TAHUN_DEFAULT = new Date().getFullYear();

// ===== DAILY PRICES (Supabase: harga_telur table) =====

export async function loadDailyPricesAsync() {
    if (!supabase) return { [`${TAHUN_DEFAULT}-01-01`]: { ...DEFAULT_PRICES } };

    const { data, error } = await supabase.from('harga_telur').select('*').order('tanggal');
    if (error || !data || data.length === 0) {
        // Seed default price
        await supabase.from('harga_telur').insert({
            tanggal: `${TAHUN_DEFAULT}-01-01`,
            putih: DEFAULT_PRICES.putih,
            krem: DEFAULT_PRICES.krem,
            bs: DEFAULT_PRICES.bs,
            fresh: DEFAULT_PRICES.fresh,
            rusak: DEFAULT_PRICES.rusak,
        });
        return { [`${TAHUN_DEFAULT}-01-01`]: { ...DEFAULT_PRICES } };
    }

    const prices = {};
    data.forEach(row => {
        prices[row.tanggal] = {
            putih: row.putih || 0,
            krem: row.krem || 0,
            bs: row.bs || 0,
            fresh: row.fresh || 0,
            rusak: row.rusak || 0,
        };
    });
    return prices;
}

export async function saveDailyPriceAsync(dateStr, priceObj) {
    if (!supabase) return;
    await supabase.from('harga_telur').upsert({
        tanggal: dateStr,
        putih: parseInt(priceObj.putih) || 0,
        krem: parseInt(priceObj.krem) || 0,
        bs: parseInt(priceObj.bs) || 0,
        fresh: parseInt(priceObj.fresh) || 0,
        rusak: parseInt(priceObj.rusak) || 0,
    }, { onConflict: 'tanggal' });
}

export async function deleteDailyPriceAsync(dateStr) {
    if (!supabase) return;
    await supabase.from('harga_telur').delete().eq('tanggal', dateStr);
}

// Synchronous versions for backward compatibility (still used in PerTelur/KeuanganTelur for calculations)
export function loadDailyPrices() {
    // This is now a fallback - components should use async version
    return { [`${TAHUN_DEFAULT}-01-01`]: { ...DEFAULT_PRICES } };
}

export function saveDailyPrices(prices) {
    // No-op, use async version
}

/**
 * Get the effective price for a given date.
 */
export function getPriceForDate(dailyPrices, dateStr) {
    if (dailyPrices[dateStr]) return { ...dailyPrices[dateStr] };

    const sortedDates = Object.keys(dailyPrices).sort();
    let lastPrice = null;
    for (const d of sortedDates) {
        if (d <= dateStr) lastPrice = d;
        else break;
    }
    return lastPrice ? { ...dailyPrices[lastPrice] } : { ...DEFAULT_PRICES };
}

export function getSortedPriceEntries(dailyPrices) {
    return Object.keys(dailyPrices)
        .sort((a, b) => b.localeCompare(a))
        .map(date => ({ date, ...dailyPrices[date] }));
}

// ===== SHARED DATA LOADERS (Supabase) =====

export async function loadKandangListAsync() {
    if (!supabase) return [];
    const { data, error } = await supabase.from('kandang').select('*').eq('is_active', true).order('id');
    if (error || !data || data.length === 0) return [];
    return data;
}

export async function loadEggEntriesAsync(kandangList) {
    if (!supabase || !kandangList || kandangList.length === 0) return {};

    const { data, error } = await supabase.from('produksi_harian').select('*').order('tanggal');
    if (error || !data) return {};

    // Group by kandang_id and month
    const entries = {};
    data.forEach(row => {
        const kId = row.kandang_id;
        const d = new Date(row.tanggal);
        const m = d.getMonth();
        if (!entries[kId]) entries[kId] = {};
        if (!entries[kId][m]) entries[kId][m] = [];
        entries[kId][m].push({
            id: row.id,
            tanggal: row.tanggal,
            putih: parseFloat(row.kg_putih) || 0,
            krem: parseFloat(row.kg_krem) || 0,
            bs: parseFloat(row.kg_bs) || 0,
            fresh: parseFloat(row.kg_fresh) || 0,
        });
    });
    return entries;
}

export async function loadProduksiDataAsync(kandangList) {
    if (!supabase || !kandangList || kandangList.length === 0) return {};

    const { data, error } = await supabase.from('produksi_harian').select('*').order('tanggal');
    if (error || !data) return {};

    // Group by kandang_id and month
    const produksi = {};
    data.forEach(row => {
        const kId = row.kandang_id;
        const d = new Date(row.tanggal);
        const m = d.getMonth();
        if (!produksi[kId]) produksi[kId] = {};
        if (!produksi[kId][m]) produksi[kId][m] = [];
        produksi[kId][m].push({
            id: row.id,
            butir: row.butir || 0,
            kg: parseFloat(row.kg) || 0,
            kg_putih: parseFloat(row.kg_putih) || 0,
            kg_krem: parseFloat(row.kg_krem) || 0,
            kg_bs: parseFloat(row.kg_bs) || 0,
            kg_fresh: parseFloat(row.kg_fresh) || 0,
            mati: row.mati || 0,
            tanggal: row.tanggal,
        });
    });
    return produksi;
}

// Synchronous fallbacks
export function loadKandangList() { return []; }
export function loadEggEntries() { return {}; }
export function loadProduksiData() { return {}; }

// ===== DATE HELPERS =====

export function getTodayStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function formatDateDisplay(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/**
 * Calculate revenue for an egg entry using daily prices.
 * Entry values are in KG, prices are in Rp/KG.
 */
export function calculateEntryRevenue(entry, dailyPrices) {
    const p = getPriceForDate(dailyPrices, entry.tanggal);
    return ((parseFloat(entry.putih) || 0) * p.putih) +
        ((parseFloat(entry.krem) || 0) * p.krem) +
        ((parseFloat(entry.bs) || 0) * p.bs) +
        ((parseFloat(entry.fresh) || 0) * p.fresh);
}

export function formatKg(value) {
    const num = parseFloat(value) || 0;
    return num.toFixed(1);
}
