import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import FlockManagement from './pages/FlockManagement';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Finance from './pages/Finance';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import StoreFront from './pages/Ecommerce/StoreFront';
import Cart from './pages/Ecommerce/Cart';
import OnlineOrders from './pages/Ecommerce/OnlineOrders';
import Login from './pages/Login';
import GuestStoreFront from './pages/Guest/GuestStoreFront';
import ProduksiKandang from './pages/ProduksiKandang';
import PerTelur from './pages/PerTelur';
import KeuanganTelur from './pages/KeuanganTelur';

function ProtectedRoute({ user, children }) {
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

function App() {
    const [cart, setCart] = useState([]);
    const [user, setUser] = useState(null);

    const handleLogin = (userData) => {
        setUser(userData);
    };

    const handleLogout = () => {
        setUser(null);
    };

    return (
        <BrowserRouter>
            <Routes>
                {/* Public routes */}
                <Route path="/login" element={
                    user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
                } />
                <Route path="/shop" element={<GuestStoreFront />} />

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
                    <Route path="inventori" element={<Inventory />} />
                    <Route path="penjualan" element={<Sales />} />
                    <Route path="pembelian" element={<Purchases />} />
                    <Route path="keuangan" element={<Finance />} />
                    <Route path="laporan" element={<Reports />} />
                    <Route path="pengaturan" element={<Settings />} />
                    {/* <Route path="toko" element={<StoreFront cart={cart} setCart={setCart} />} />
                    <Route path="keranjang" element={<Cart cart={cart} setCart={setCart} />} />
                    <Route path="pesanan-online" element={<OnlineOrders />} /> */}
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
