// ===== SHARED PRICE & DATA HELPERS =====

// Harga per KG (bukan per butir)
export const DEFAULT_PRICES = { putih: 22000, krem: 20000, bs: 12000, fresh: 25000 };

export const TELUR_TYPES = [
    { key: 'putih', label: 'Telur Putih', emoji: '⚪', color: '#e5e7eb', colorDark: '#6b7280' },
    { key: 'krem', label: 'Telur Krem', emoji: '🥚', color: '#fde68a', colorDark: '#d97706' },
    { key: 'bs', label: 'Telur BS', emoji: '🔴', color: '#fecaca', colorDark: '#ef4444' },
    { key: 'fresh', label: 'Telur Fresh', emoji: '🟢', color: '#bbf7d0', colorDark: '#16a34a' },
];

export const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const TAHUN_DEFAULT = 2026;

// ===== DAILY PRICES =====
// Structure: { "2026-03-23": { putih: 22000, krem: 20000, bs: 12000, fresh: 25000 }, ... }
// Price for a date = most recent price set ON or BEFORE that date.
// Harga dalam satuan Rupiah per KG

export function loadDailyPrices() {
    const saved = localStorage.getItem('eggDailyPrices');
    if (saved) return JSON.parse(saved);

    // Migrate from old fixed prices (convert from per-butir to per-KG if values seem like per-butir)
    const oldPrices = localStorage.getItem('eggPrices');
    if (oldPrices) {
        const p = JSON.parse(oldPrices);
        // Heuristic: if prices < 10000, they were per-butir, multiply by ~10 for per-KG
        const isPerButir = Object.values(p).some(v => v < 10000);
        const converted = isPerButir ? {
            putih: (p.putih || 2200) * 10,
            krem: (p.krem || 2000) * 10,
            bs: (p.bs || 1200) * 10,
            fresh: (p.fresh || 2500) * 10,
        } : p;
        const initial = { [`${TAHUN_DEFAULT}-01-01`]: converted };
        localStorage.setItem('eggDailyPrices', JSON.stringify(initial));
        return initial;
    }

    // Start with default prices (per KG)
    const initial = { [`${TAHUN_DEFAULT}-01-01`]: { ...DEFAULT_PRICES } };
    localStorage.setItem('eggDailyPrices', JSON.stringify(initial));
    return initial;
}

export function saveDailyPrices(prices) {
    localStorage.setItem('eggDailyPrices', JSON.stringify(prices));
}

/**
 * Get the effective price for a given date.
 * Finds the most recent price entry on or before the given date.
 * Falls back to DEFAULT_PRICES if no price is found.
 * Returns prices in Rp/KG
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

/**
 * Get sorted price entries as an array [{ date, prices }]
 */
export function getSortedPriceEntries(dailyPrices) {
    return Object.keys(dailyPrices)
        .sort((a, b) => b.localeCompare(a)) // newest first
        .map(date => ({
            date,
            ...dailyPrices[date],
        }));
}

// ===== SHARED DATA LOADERS =====

export function loadKandangList() {
    const saved = localStorage.getItem('kandangList');
    if (saved) return JSON.parse(saved);
    const names = ['BAPAK 1', 'BAPAK 2', 'BAPAK 3', 'ZYDAN 1', 'ZYDAN 2', 'ADIBA', 'AQILLA', 'KANDANG 8', 'KANDANG 9', 'KANDANG 10', 'KANDANG 11', 'KANDANG 12'];
    return names.map((n, i) => ({ id: i + 1, nama: n }));
}

export function loadEggEntries() {
    const saved = localStorage.getItem('eggEntries');
    if (saved) return JSON.parse(saved);
    return {};
}

export function loadProduksiData() {
    const saved = localStorage.getItem('produksiData');
    if (saved) return JSON.parse(saved);
    return {};
}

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
 * Revenue = sum of (kg_per_type * price_per_kg)
 */
export function calculateEntryRevenue(entry, dailyPrices) {
    const p = getPriceForDate(dailyPrices, entry.tanggal);
    return ((parseFloat(entry.putih) || 0) * p.putih) +
        ((parseFloat(entry.krem) || 0) * p.krem) +
        ((parseFloat(entry.bs) || 0) * p.bs) +
        ((parseFloat(entry.fresh) || 0) * p.fresh);
}

/**
 * Format KG value for display
 */
export function formatKg(value) {
    const num = parseFloat(value) || 0;
    return num.toFixed(1);
}
