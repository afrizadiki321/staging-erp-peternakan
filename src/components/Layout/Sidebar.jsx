import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Bird, Package, ShoppingCart, Receipt,
    DollarSign, BarChart3, Settings, Store, ClipboardList, Egg
} from 'lucide-react';

const navSections = [
    {
        title: 'Menu Utama',
        links: [
            { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
            { to: '/ternak', icon: Bird, label: 'Manajemen Ternak' },
            { to: '/inventori', icon: Package, label: 'Inventori', badge: 3 },
        ]
    },
    {
        title: 'Transaksi',
        links: [
            { to: '/penjualan', icon: Receipt, label: 'Penjualan' },
            { to: '/pembelian', icon: ClipboardList, label: 'Pembelian' },
            { to: '/keuangan', icon: DollarSign, label: 'Keuangan' },
        ]
    },
    {
        title: 'E-Commerce',
        links: [
            { to: '/toko', icon: Store, label: 'Toko Online', badge: 2 },
            { to: '/pesanan-online', icon: ShoppingCart, label: 'Pesanan Online' },
        ]
    },
    {
        title: 'Lainnya',
        links: [
            { to: '/laporan', icon: BarChart3, label: 'Laporan' },
            { to: '/pengaturan', icon: Settings, label: 'Pengaturan' },
        ]
    }
];

export default function Sidebar() {
    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div className="logo-icon">
                    <Egg size={20} />
                </div>
                <div className="logo-text">
                    <h1>AyamKu ERP</h1>
                    <span>Farm Management System</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navSections.map((section) => (
                    <div className="sidebar-section" key={section.title}>
                        <div className="sidebar-section-title">{section.title}</div>
                        {section.links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                            >
                                <span className="link-icon"><link.icon size={19} /></span>
                                <span>{link.label}</span>
                                {link.badge && <span className="badge">{link.badge}</span>}
                            </NavLink>
                        ))}
                    </div>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="user-avatar">AP</div>
                    <div className="user-info">
                        <div className="user-name">Ahmad Peternak</div>
                        <div className="user-role">Administrator</div>
                    </div>
                </div>
            </div>
        </aside>
    );
}
