import { useState } from 'react';
import { Plus, Search, Eye, FileText, Receipt, DollarSign, TrendingUp, ArrowUpRight } from 'lucide-react';
import { salesOrders, formatCurrency } from '../data/mockData';

export default function Sales() {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const filtered = salesOrders.filter(o => {
        const matchSearch = o.pelanggan.toLowerCase().includes(searchTerm.toLowerCase()) || o.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const totalPenjualan = salesOrders.reduce((a, b) => a + b.total, 0);
    const lunas = salesOrders.filter(o => o.status === 'Lunas').reduce((a, b) => a + b.total, 0);
    const pending = salesOrders.filter(o => o.status === 'Pending').reduce((a, b) => a + b.total, 0);

    const getStatusBadge = (status) => {
        const map = { 'Lunas': 'badge-green', 'Pending': 'badge-amber', 'Dikirim': 'badge-blue', 'Batal': 'badge-red' };
        return map[status] || 'badge-gray';
    };

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Penjualan</h2>
                        <p>Kelola penjualan telur dan produk peternakan.</p>
                    </div>
                    <button className="btn btn-primary"><Plus size={16} /> Buat Penjualan</button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Penjualan</div>
                        <div className="stat-value">{formatCurrency(totalPenjualan)}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> +12.8%</span>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Receipt size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Sudah Lunas</div>
                        <div className="stat-value">{formatCurrency(lunas)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Belum Dibayar</div>
                        <div className="stat-value">{formatCurrency(pending)}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Daftar Penjualan</h3>
                    <div className="filter-bar" style={{ marginBottom: 0 }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                            <input type="text" placeholder="Cari..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 180 }} />
                        </div>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 140 }}>
                            <option value="all">Semua Status</option>
                            <option value="Lunas">Lunas</option>
                            <option value="Pending">Pending</option>
                            <option value="Dikirim">Dikirim</option>
                        </select>
                    </div>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>No. Invoice</th>
                            <th>Tanggal</th>
                            <th>Pelanggan</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Metode</th>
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
                                <td><span className="badge badge-gray">{order.metode}</span></td>
                                <td><span className={`badge ${getStatusBadge(order.status)}`}>{order.status}</span></td>
                                <td>
                                    <div style={{ display: 'flex', gap: 4 }}>
                                        <button className="btn btn-sm btn-secondary"><Eye size={14} /></button>
                                        <button className="btn btn-sm btn-secondary"><FileText size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
