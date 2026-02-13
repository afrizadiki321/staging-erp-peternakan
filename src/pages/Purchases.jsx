import { useState } from 'react';
import { Plus, Search, Eye, FileText, ClipboardList, DollarSign, Truck, ArrowDownRight } from 'lucide-react';
import { purchaseOrders, formatCurrency } from '../data/mockData';

export default function Purchases() {
    const [searchTerm, setSearchTerm] = useState('');

    const filtered = purchaseOrders.filter(o =>
        o.supplier.toLowerCase().includes(searchTerm.toLowerCase()) || o.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalPembelian = purchaseOrders.reduce((a, b) => a + b.total, 0);
    const diterima = purchaseOrders.filter(o => o.status === 'Diterima').reduce((a, b) => a + b.total, 0);

    const getStatusBadge = (status) => {
        const map = { 'Diterima': 'badge-green', 'Pending': 'badge-amber', 'Dikirim': 'badge-blue' };
        return map[status] || 'badge-gray';
    };

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Pembelian</h2>
                        <p>Kelola pembelian pakan, obat, dan kebutuhan peternakan.</p>
                    </div>
                    <button className="btn btn-primary"><Plus size={16} /> Buat Pembelian</button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card blue">
                    <div className="stat-icon blue"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pembelian</div>
                        <div className="stat-value">{formatCurrency(totalPembelian)}</div>
                        <span className="stat-change down"><ArrowDownRight size={13} /> +8.5%</span>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green"><ClipboardList size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Sudah Diterima</div>
                        <div className="stat-value">{formatCurrency(diterima)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Truck size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Dalam Pengiriman</div>
                        <div className="stat-value">{purchaseOrders.filter(o => o.status === 'Dikirim').length}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Daftar Pembelian</h3>
                    <div style={{ position: 'relative' }}>
                        <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                        <input type="text" placeholder="Cari..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 220 }} />
                    </div>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>No. PO</th>
                            <th>Tanggal</th>
                            <th>Supplier</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(order => (
                            <tr key={order.id}>
                                <td style={{ fontWeight: 600 }}>{order.id}</td>
                                <td>{order.tanggal}</td>
                                <td>{order.supplier}</td>
                                <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{order.items}</td>
                                <td style={{ fontWeight: 700 }}>{formatCurrency(order.total)}</td>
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
