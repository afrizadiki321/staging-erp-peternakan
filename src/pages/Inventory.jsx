import { useState } from 'react';
import { Package, AlertTriangle, Search, Plus, X } from 'lucide-react';
import { inventoryFeed, inventoryMedicine, inventoryEggs, formatCurrency, formatNumber } from '../data/mockData';

export default function Inventory() {
    const [activeTab, setActiveTab] = useState('pakan');
    const [showModal, setShowModal] = useState(false);

    const tabs = [
        { key: 'pakan', label: '🌾 Pakan', count: inventoryFeed.length },
        { key: 'obat', label: '💊 Obat & Vaksin', count: inventoryMedicine.length },
        { key: 'telur', label: '🥚 Stok Telur', count: inventoryEggs.length },
    ];

    const renderFeed = () => (
        <table className="data-table">
            <thead>
                <tr>
                    <th>Kode</th>
                    <th>Nama Pakan</th>
                    <th>Stok</th>
                    <th>Min. Stok</th>
                    <th>Harga/kg</th>
                    <th>Supplier</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                {inventoryFeed.map(item => (
                    <tr key={item.id}>
                        <td><span className="badge badge-gray">{item.kode}</span></td>
                        <td style={{ fontWeight: 600 }}>{item.nama}</td>
                        <td>{formatNumber(item.stok)} {item.satuan}</td>
                        <td>{formatNumber(item.minStok)} {item.satuan}</td>
                        <td>{formatCurrency(item.harga)}</td>
                        <td>{item.supplier}</td>
                        <td>
                            {item.stok <= item.minStok ? (
                                <span className="badge badge-red"><AlertTriangle size={11} /> Stok Rendah</span>
                            ) : (
                                <span className="badge badge-green">Aman</span>
                            )}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const renderMedicine = () => (
        <table className="data-table">
            <thead>
                <tr>
                    <th>Kode</th>
                    <th>Nama Obat</th>
                    <th>Stok</th>
                    <th>Min. Stok</th>
                    <th>Harga</th>
                    <th>Kadaluarsa</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                {inventoryMedicine.map(item => (
                    <tr key={item.id}>
                        <td><span className="badge badge-gray">{item.kode}</span></td>
                        <td style={{ fontWeight: 600 }}>{item.nama}</td>
                        <td>{formatNumber(item.stok)} {item.satuan}</td>
                        <td>{formatNumber(item.minStok)} {item.satuan}</td>
                        <td>{formatCurrency(item.harga)}</td>
                        <td>{item.kadaluarsa}</td>
                        <td>
                            {item.stok <= item.minStok ? (
                                <span className="badge badge-red"><AlertTriangle size={11} /> Stok Rendah</span>
                            ) : (
                                <span className="badge badge-green">Aman</span>
                            )}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const renderEggs = () => (
        <table className="data-table">
            <thead>
                <tr>
                    <th>Kode</th>
                    <th>Grade</th>
                    <th>Stok</th>
                    <th>Harga Jual / butir</th>
                    <th>Nilai Stok</th>
                </tr>
            </thead>
            <tbody>
                {inventoryEggs.map(item => (
                    <tr key={item.id}>
                        <td><span className="badge badge-gray">{item.kode}</span></td>
                        <td style={{ fontWeight: 600 }}>{item.grade}</td>
                        <td>{formatNumber(item.stok)} {item.satuan}</td>
                        <td>{formatCurrency(item.hargaJual)}</td>
                        <td style={{ fontWeight: 600 }}>{formatCurrency(item.stok * item.hargaJual)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const totalStokPakan = inventoryFeed.reduce((a, b) => a + b.stok, 0);
    const lowStockCount = inventoryFeed.filter(i => i.stok <= i.minStok).length + inventoryMedicine.filter(i => i.stok <= i.minStok).length;
    const totalNilaiTelur = inventoryEggs.reduce((a, b) => a + (b.stok * b.hargaJual), 0);

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Inventori</h2>
                        <p>Kelola stok pakan, obat, dan telur.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={16} /> Tambah Stok
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><Package size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Stok Pakan</div>
                        <div className="stat-value">{formatNumber(totalStokPakan)} kg</div>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><AlertTriangle size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Stok Rendah</div>
                        <div className="stat-value">{lowStockCount} Item</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Package size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Nilai Stok Telur</div>
                        <div className="stat-value">{formatCurrency(totalNilaiTelur)}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--gray-100)' }}>
                    <div className="tabs" style={{ marginBottom: 0 }}>
                        {tabs.map(tab => (
                            <button key={tab.key}
                                className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.key)}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>
                </div>
                {activeTab === 'pakan' && renderFeed()}
                {activeTab === 'obat' && renderMedicine()}
                {activeTab === 'telur' && renderEggs()}
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Tambah Stok</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Kategori</label>
                                <select>
                                    <option>Pakan</option>
                                    <option>Obat & Vaksin</option>
                                    <option>Telur</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Nama Item</label>
                                <input type="text" placeholder="Nama item..." />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Jumlah</label>
                                    <input type="number" placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Harga Satuan</label>
                                    <input type="number" placeholder="0" />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Supplier</label>
                                <input type="text" placeholder="Nama supplier..." />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={() => setShowModal(false)}>Simpan</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
