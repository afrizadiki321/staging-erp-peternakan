import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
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

function App() {
    const [cart, setCart] = useState([]);

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Layout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="ternak" element={<FlockManagement />} />
                    <Route path="inventori" element={<Inventory />} />
                    <Route path="penjualan" element={<Sales />} />
                    <Route path="pembelian" element={<Purchases />} />
                    <Route path="keuangan" element={<Finance />} />
                    <Route path="laporan" element={<Reports />} />
                    <Route path="pengaturan" element={<Settings />} />
                    <Route path="toko" element={<StoreFront cart={cart} setCart={setCart} />} />
                    <Route path="keranjang" element={<Cart cart={cart} setCart={setCart} />} />
                    <Route path="pesanan-online" element={<OnlineOrders />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
