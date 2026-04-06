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
import { supabase } from './lib/supabaseClient';

function ProtectedRoute({ user, children }) {
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

function App() {
    // [HIDDEN] E-Commerce cart state
    // const [cart, setCart] = useState([]);
    const [user, setUser] = useState(null);
    const idleTimerRef = useRef(null);
    const autoLogoutMinutesRef = useRef(0);

    const handleLogin = (userData) => {
        setUser(userData);
    };

    const handleLogout = useCallback(() => {
        setUser(null);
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
                    <Route path="ternak" element={<FlockManagement />} />
                    <Route path="produksi" element={<ProduksiKandang />} />
                    <Route path="per-telur" element={<PerTelur />} />
                    <Route path="keuangan-telur" element={<KeuanganTelur />} />
                    <Route path="stock-telur" element={<StockTelur />} />
                    <Route path="penjualan" element={<Sales />} />
                    <Route path="pembelian" element={<Purchases />} />
                    <Route path="pengeluaran" element={<Pengeluaran />} />
                    <Route path="keuangan" element={<Finance />} />
                    <Route path="laporan" element={<Reports />} />
                    <Route path="pengaturan" element={<Settings />} />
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
