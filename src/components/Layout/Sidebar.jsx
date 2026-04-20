import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, Bird, Package, ShoppingCart, Receipt,
    DollarSign, BarChart3, Settings, Store, ClipboardList, Egg, LogOut,
    Factory, Grid3X3, Wallet, X, TrendingDown, HeartPulse, Scissors
} from 'lucide-react';
import { canAccessRoute } from '../../lib/security';

const navSections = [
    {
        title: 'Menu Utama',
        links: [
            { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
            { to: '/ternak', icon: Bird, label: 'Manajemen Ternak' },
            { to: '/kesehatan-ayam', icon: HeartPulse, label: 'Kesehatan Ayam' },
        ]
    },
    {
        title: 'Produksi Telur',
        links: [
            { to: '/produksi', icon: Factory, label: 'Produksi Kandang' },
            { to: '/per-telur', icon: Egg, label: 'Kategori Telur' },
            { to: '/keuangan-telur', icon: Wallet, label: 'Keuangan Telur' },
            { to: '/stock-telur', icon: Package, label: 'Stock Telur' },
        ]
    },
    {
        title: 'Transaksi',
        links: [
            { to: '/penjualan', icon: Receipt, label: 'Penjualan' },
            { to: '/afkir-ayam', icon: Scissors, label: 'Afkir Ayam' },
            { to: '/pembelian', icon: ClipboardList, label: 'Pembelian' },
            { to: '/pengeluaran', icon: TrendingDown, label: 'Pengeluaran' },
            { to: '/keuangan', icon: DollarSign, label: 'Keuangan' },
        ]
    },
    // {
    //     title: 'E-Commerce',
    //     links: [
    //         { to: '/toko', icon: Store, label: 'Toko Online', badge: 2 },
    //         { to: '/pesanan-online', icon: ShoppingCart, label: 'Pesanan Online' },
    //     ]
    // },
    {
        title: 'Lainnya',
        links: [
            { to: '/laporan', icon: BarChart3, label: 'Laporan' },
            { to: '/pengaturan', icon: Settings, label: 'Pengaturan' },
        ]
    }
];

export default function Sidebar({ user, onLogout, isOpen, onClose }) {
    const navigate = useNavigate();
    const userRole = user?.role || '';

    const handleLogout = () => {
        onLogout();
        navigate('/login');
    };

    const initials = user?.name
        ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
        : 'AP';

    // Filter sections based on RBAC
    const filteredSections = navSections
        .map(section => ({
            ...section,
            links: section.links.filter(link => canAccessRoute(userRole, link.to))
        }))
        .filter(section => section.links.length > 0);

    return (
        <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
            <div className="sidebar-logo">
                <div className="logo-icon">
                    <Egg size={18} />
                </div>
                <div className="logo-text">
                    <h1>AyamKu ERP</h1>
                    <span>Farm Management System</span>
                </div>
                <button className="sidebar-close-btn" onClick={onClose}>
                    <X size={20} />
                </button>
            </div>

            <nav className="sidebar-nav">
                {filteredSections.map((section) => (
                    <div className="sidebar-section" key={section.title}>
                        <div className="sidebar-section-title">{section.title}</div>
                        {section.links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                            >
                                <span className="link-icon"><link.icon size={18} /></span>
                                <span>{link.label}</span>
                                {link.badge && <span className="badge">{link.badge}</span>}
                            </NavLink>
                        ))}
                    </div>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="user-avatar">{initials}</div>
                    <div className="user-info">
                        <div className="user-name">{user?.name || 'Dicky Peternak'}</div>
                        <div className="user-role">{user?.role || 'Administrator'}</div>
                    </div>
                </div>
                <button className="sidebar-logout-btn" onClick={handleLogout}>
                    <LogOut size={16} />
                    <span>Keluar</span>
                </button>
                <div style={{ textAlign: 'center', fontSize: '0.68rem', color: 'var(--gray-400)', paddingTop: 10, borderTop: '1px solid var(--gray-100)', marginTop: 10 }}>
                    © {new Date().getFullYear()} <a href="https://dickyafriza.github.io/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }} onMouseOver={e => e.target.style.textDecoration = 'underline'} onMouseOut={e => e.target.style.textDecoration = 'none'}>Muhammad Dicky Afriza</a>. All rights reserved.
                </div>
            </div>
        </aside>
    );
}
