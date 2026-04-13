import { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import FlockManagement from './pages/FlockManagement';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Finance from './pages/Finance';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
// [HIDDEN] E-Commerce imports
// import StoreFront from './pages/Ecommerce/StoreFront';
// import Cart from './pages/Ecommerce/Cart';
// import OnlineOrders from './pages/Ecommerce/OnlineOrders';
import Login from './pages/Login';
// [HIDDEN] E-Commerce guest
// import GuestStoreFront from './pages/Guest/GuestStoreFront';
import ProduksiKandang from './pages/ProduksiKandang';
import PerTelur from './pages/PerTelur';
import KeuanganTelur from './pages/KeuanganTelur';
import Pengeluaran from './pages/Pengeluaran';
import StockTelur from './pages/StockTelur';
import KesehatanAyam from './pages/KesehatanAyam';
import AfkirAyam from './pages/AfkirAyam';
import { supabase } from './lib/supabaseClient';
import { saveSession, loadSession, clearSession, canAccessRoute } from './lib/security';

function ProtectedRoute({ user, children }) {
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

// RBAC Route Guard - redirects to dashboard if user doesn't have access
function RBACRoute({ user, path, children }) {
    if (!user) return <Navigate to="/login" replace />;
    if (!canAccessRoute(user.role, path)) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '60vh', gap: 16, textAlign: 'center', padding: 24
            }}>
                <div style={{ fontSize: 48 }}>🔒</div>
                <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>Akses Ditolak</h2>
                <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 400 }}>
                    Role <strong>{user.role}</strong> tidak memiliki akses ke halaman ini.
                    Hubungi Administrator untuk mendapatkan akses.
                </p>
            </div>
        );
    }
    return children;
}

function App() {
    // [HIDDEN] E-Commerce cart state
    // const [cart, setCart] = useState([]);
    const [user, setUser] = useState(() => loadSession()); // Restore session on mount
    const idleTimerRef = useRef(null);
    const autoLogoutMinutesRef = useRef(0);

    const handleLogin = (userData) => {
        setUser(userData);
        saveSession(userData); // Persist session
    };

    const handleLogout = useCallback(() => {
        setUser(null);
        clearSession(); // Clear persisted session
        if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
            idleTimerRef.current = null;
        }
    }, []);

    // Reset idle timer on user activity
    const resetIdleTimer = useCallback(() => {
        if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
        }
        const minutes = autoLogoutMinutesRef.current;
        if (minutes > 0) {
            idleTimerRef.current = setTimeout(() => {
                handleLogout();
            }, minutes * 60 * 1000);
        }
    }, [handleLogout]);

    // Load auto-logout setting from Supabase & set up activity listeners
    useEffect(() => {
        if (!user) return;

        // Fetch auto_logout_minutes from Supabase
        const loadAutoLogoutSetting = async () => {
            if (!supabase) return;
            try {
                const { data } = await supabase
                    .from('app_settings')
                    .select('value')
                    .eq('key', 'auto_logout_minutes')
                    .single();
                if (data && data.value) {
                    autoLogoutMinutesRef.current = parseInt(data.value) || 0;
                    resetIdleTimer();
                }
            } catch {
                // Table might not exist yet
            }
        };

        loadAutoLogoutSetting();

        // Re-check setting every 30 seconds (in case user changes it in Settings)
        const settingInterval = setInterval(loadAutoLogoutSetting, 30000);

        // Activity events that reset the idle timer
        const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
        const onActivity = () => resetIdleTimer();

        activityEvents.forEach(event => {
            window.addEventListener(event, onActivity, { passive: true });
        });

        return () => {
            activityEvents.forEach(event => {
                window.removeEventListener(event, onActivity);
            });
            clearInterval(settingInterval);
            if (idleTimerRef.current) {
                clearTimeout(idleTimerRef.current);
            }
        };
    }, [user, resetIdleTimer]);


    return (
        <BrowserRouter>
            <Routes>
                {/* Public routes */}
                <Route path="/login" element={
                    user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
                } />
                {/* [HIDDEN] E-Commerce guest route */}
                {/* <Route path="/shop" element={<GuestStoreFront />} /> */}

                {/* Protected admin routes */}
                <Route path="/" element={
                    <ProtectedRoute user={user}>
                        <Layout user={user} onLogout={handleLogout} />
                    </ProtectedRoute>
                }>
                    <Route index element={<Dashboard />} />
                    <Route path="ternak" element={<RBACRoute user={user} path="/ternak"><FlockManagement /></RBACRoute>} />
                    <Route path="kesehatan-ayam" element={<RBACRoute user={user} path="/kesehatan-ayam"><KesehatanAyam /></RBACRoute>} />
                    <Route path="produksi" element={<RBACRoute user={user} path="/produksi"><ProduksiKandang /></RBACRoute>} />
                    <Route path="per-telur" element={<RBACRoute user={user} path="/per-telur"><PerTelur /></RBACRoute>} />
                    <Route path="keuangan-telur" element={<RBACRoute user={user} path="/keuangan-telur"><KeuanganTelur /></RBACRoute>} />
                    <Route path="stock-telur" element={<RBACRoute user={user} path="/stock-telur"><StockTelur /></RBACRoute>} />
                    <Route path="penjualan" element={<RBACRoute user={user} path="/penjualan"><Sales /></RBACRoute>} />
                    <Route path="afkir-ayam" element={<RBACRoute user={user} path="/afkir-ayam"><AfkirAyam /></RBACRoute>} />
                    <Route path="pembelian" element={<RBACRoute user={user} path="/pembelian"><Purchases /></RBACRoute>} />
                    <Route path="pengeluaran" element={<RBACRoute user={user} path="/pengeluaran"><Pengeluaran /></RBACRoute>} />
                    <Route path="keuangan" element={<RBACRoute user={user} path="/keuangan"><Finance /></RBACRoute>} />
                    <Route path="laporan" element={<RBACRoute user={user} path="/laporan"><Reports /></RBACRoute>} />
                    <Route path="pengaturan" element={<RBACRoute user={user} path="/pengaturan"><Settings /></RBACRoute>} />
                    {/* [HIDDEN] E-Commerce routes */}
                    {/* <Route path="toko" element={<StoreFront cart={cart} setCart={setCart} />} /> */}
                    {/* <Route path="keranjang" element={<Cart cart={cart} setCart={setCart} />} /> */}
                    {/* <Route path="pesanan-online" element={<OnlineOrders />} /> */}
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
