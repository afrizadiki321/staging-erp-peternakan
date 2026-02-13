import { Search, Bell, Calendar } from 'lucide-react';

export default function Header() {
    const today = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    return (
        <header className="header">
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

                <button className="header-btn" style={{ display: 'none' }}>
                </button>
            </div>
        </header>
    );
}
