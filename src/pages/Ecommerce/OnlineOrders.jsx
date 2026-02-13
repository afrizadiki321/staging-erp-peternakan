import { useState } from 'react';
import { Search, Eye, Package, Truck, CheckCircle, XCircle, ShoppingCart, DollarSign } from 'lucide-react';
import { ecommerceOrders, formatCurrency } from '../../data/mockData';

export default function OnlineOrders() {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const filtered = ecommerceOrders.filter(o => {
        const matchSearch = o.pelanggan.toLowerCase().includes(searchTerm.toLowerCase()) || o.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const getStatusBadge = (status) => {
        const map = {
            'Diproses': 'badge-amber', 'Dikirim': 'badge-blue',
            'Selesai': 'badge-green', 'Dibatalkan': 'badge-red'
        };
        return map[status] || 'badge-gray';
    };

    const getStatusIcon = (status) => {
        const map = {
            'Diproses': <Package size={13} />, 'Dikirim': <Truck size={13} />,
            'Selesai': <CheckCircle size={13} />, 'Dibatalkan': <XCircle size={13} />
        };
        return map[status];
    };

    const totalPesanan = ecommerceOrders.length;
    const totalPendapatan = ecommerceOrders.filter(o => o.status !== 'Dibatalkan').reduce((a, b) => a + b.total, 0);
    const pesananAktif = ecommerceOrders.filter(o => o.status === 'Diproses' || o.status === 'Dikirim').length;

    return (
        <div>
            <div className="page-header">
                <h2>📦 Pesanan Online</h2>
                <p>Kelola pesanan dari toko online.</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><ShoppingCart size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pesanan</div>
                        <div className="stat-value">{totalPesanan}</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pendapatan</div>
                        <div className="stat-value">{formatCurrency(totalPendapatan)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Package size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pesanan Aktif</div>
                        <div className="stat-value">{pesananAktif}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Daftar Pesanan</h3>
                    <div className="filter-bar" style={{ marginBottom: 0 }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                            <input type="text" placeholder="Cari..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 180 }} />
                        </div>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 140 }}>
                            <option value="all">Semua Status</option>
                            <option value="Diproses">Diproses</option>
                            <option value="Dikirim">Dikirim</option>
                            <option value="Selesai">Selesai</option>
                            <option value="Dibatalkan">Dibatalkan</option>
                        </select>
                    </div>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>No. Pesanan</th>
                            <th>Tanggal</th>
                            <th>Pelanggan</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Alamat</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(order => (
                            <tr key={order.id}>
                                <td style={{ fontWeight: 600 }}>{order.id}</td>
                                <td>{order.tanggal}</td>
                                <td>{order.pelanggan}</td>
                                <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{order.items}</td>
                                <td style={{ fontWeight: 700 }}>{formatCurrency(order.total)}</td>
                                <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {order.alamat}
                                </td>
                                <td>
                                    <span className={`badge ${getStatusBadge(order.status)}`}>
                                        {getStatusIcon(order.status)} {order.status}
                                    </span>
                                </td>
                                <td>
                                    <button className="btn btn-sm btn-secondary"><Eye size={14} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
