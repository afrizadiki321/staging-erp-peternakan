// =============================================
// AyamKu ERP - Security Utilities
// =============================================

// --- Password Hashing (SHA-256 via Web Crypto API) ---
export async function hashPassword(password) {
    const encoder = new TextEncoder();
    const salt = 'AyamKu_ERP_2026_Salt'; // App-level salt
    const data = encoder.encode(salt + password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Check if a string looks like a SHA-256 hash (64 hex chars)
export function isHashed(value) {
    return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

// --- Session Management ---
const SESSION_KEY = 'ayamku_session';
const SESSION_EXPIRY_KEY = 'ayamku_session_expiry';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours

export function saveSession(user) {
    try {
        const expiry = Date.now() + SESSION_DURATION_MS;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
        sessionStorage.setItem(SESSION_EXPIRY_KEY, expiry.toString());
    } catch (e) {
        console.warn('Failed to save session:', e);
    }
}

export function loadSession() {
    try {
        const expiry = sessionStorage.getItem(SESSION_EXPIRY_KEY);
        if (expiry && Date.now() > parseInt(expiry)) {
            clearSession();
            return null;
        }
        const data = sessionStorage.getItem(SESSION_KEY);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        return null;
    }
}

export function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_EXPIRY_KEY);
}

// --- Login Rate Limiting ---
const LOGIN_ATTEMPTS_KEY = 'ayamku_login_attempts';
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export function checkLoginRateLimit() {
    try {
        const data = JSON.parse(localStorage.getItem(LOGIN_ATTEMPTS_KEY) || '{}');
        if (data.lockedUntil && Date.now() < data.lockedUntil) {
            const remainingSec = Math.ceil((data.lockedUntil - Date.now()) / 1000);
            const minutes = Math.floor(remainingSec / 60);
            const seconds = remainingSec % 60;
            return {
                allowed: false,
                message: `Terlalu banyak percobaan. Coba lagi dalam ${minutes}:${seconds.toString().padStart(2, '0')}`
            };
        }
        // Reset if lockout expired
        if (data.lockedUntil && Date.now() >= data.lockedUntil) {
            localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
        }
        return { allowed: true };
    } catch {
        return { allowed: true };
    }
}

export function recordFailedLogin() {
    try {
        const data = JSON.parse(localStorage.getItem(LOGIN_ATTEMPTS_KEY) || '{}');
        const attempts = (data.attempts || 0) + 1;
        if (attempts >= MAX_ATTEMPTS) {
            localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify({
                attempts,
                lockedUntil: Date.now() + LOCKOUT_DURATION_MS
            }));
        } else {
            localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify({ attempts }));
        }
        return MAX_ATTEMPTS - attempts;
    } catch {
        return MAX_ATTEMPTS;
    }
}

export function resetLoginAttempts() {
    localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
}

// --- RBAC (Role-Based Access Control) ---
// Define which routes each role can access
const ROLE_PERMISSIONS = {
    'Administrator': '*', // All access
    'Pemilik': '*', // All access
    'Manajer': [
        '/', '/ternak', '/kesehatan-ayam', '/produksi', '/per-telur', '/keuangan-telur', '/stock-telur',
        '/penjualan', '/afkir-ayam', '/pembelian', '/pengeluaran', '/keuangan', '/laporan', '/pengaturan'
    ],
    'Supervisor': [
        '/', '/ternak', '/kesehatan-ayam', '/produksi', '/per-telur', '/keuangan-telur', '/stock-telur',
        '/penjualan', '/afkir-ayam', '/pembelian', '/pengeluaran', '/keuangan', '/laporan'
    ],
    'Operator': [
        '/', '/ternak', '/kesehatan-ayam', '/produksi', '/per-telur', '/stock-telur',
        '/penjualan', '/afkir-ayam', '/pembelian'
    ],
    'Kasir': [
        '/', '/penjualan', '/afkir-ayam', '/pembelian', '/keuangan-telur', '/stock-telur', '/keuangan'
    ],
    'Petugas Kandang': [
        '/', '/ternak', '/kesehatan-ayam', '/produksi', '/per-telur', '/stock-telur'
    ]
};

export function canAccessRoute(role, path) {
    if (!role) return false;
    const permissions = ROLE_PERMISSIONS[role];
    if (!permissions) return false;
    if (permissions === '*') return true;
    return permissions.includes(path);
}

export function getAccessibleRoutes(role) {
    if (!role) return [];
    const permissions = ROLE_PERMISSIONS[role];
    if (permissions === '*') return '*';
    return permissions || [];
}

export { ROLE_PERMISSIONS };
