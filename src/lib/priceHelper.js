// ===== SHARED PRICE & DATA HELPERS =====

export const DEFAULT_PRICES = { putih: 2200, krem: 2000, bs: 1200, fresh: 2500 };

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
// Structure: { "2026-03-23": { putih: 2200, krem: 2000, bs: 1200, fresh: 2500 }, ... }
// Price for a date = most recent price set ON or BEFORE that date.

export function loadDailyPrices() {
    const saved = localStorage.getItem('eggDailyPrices');
    if (saved) return JSON.parse(saved);

    // Migrate from old fixed prices
    const oldPrices = localStorage.getItem('eggPrices');
    if (oldPrices) {
        const p = JSON.parse(oldPrices);
        const initial = { [`${TAHUN_DEFAULT}-01-01`]: p };
        localStorage.setItem('eggDailyPrices', JSON.stringify(initial));
        return initial;
    }

    // Start with default prices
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
 * Calculate revenue for an egg entry using daily prices
 */
export function calculateEntryRevenue(entry, dailyPrices) {
    const p = getPriceForDate(dailyPrices, entry.tanggal);
    return ((parseInt(entry.putih) || 0) * p.putih) +
        ((parseInt(entry.krem) || 0) * p.krem) +
        ((parseInt(entry.bs) || 0) * p.bs) +
        ((parseInt(entry.fresh) || 0) * p.fresh);
}
