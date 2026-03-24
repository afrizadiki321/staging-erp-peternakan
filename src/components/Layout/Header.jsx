import { Search, Bell, Calendar, Menu } from 'lucide-react';

export default function Header({ onMenuToggle }) {
    const today = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    return (
        <header className="header">
            <button className="header-menu-btn" onClick={onMenuToggle}>
                <Menu size={22} />
            </button>

            <div className="header-search">
                <Search className="search-icon" size={16} />
                <input type="text" placeholder="Cari transaksi, produk, atau pelanggan..." />
            </div>

            <div className="header-actions">
                <div className="header-date">
                    <Calendar size={15} />
                    <span>{today}</span>
                </div>

                <button className="header-btn">
                    <Bell size={20} />
                    <span className="notif-dot"></span>
                </button>
            </div>
        </header>
    );
}
