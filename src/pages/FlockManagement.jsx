import { useState } from 'react';
import { Plus, Search, Bird, Edit2, Trash2, X, Eye } from 'lucide-react';
import { flocks } from '../data/mockData';

export default function FlockManagement() {
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const filtered = flocks.filter(f =>
        f.kandang.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.strain.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusBadge = (status) => {
        const map = { 'Aktif': 'badge-green', 'Pullet': 'badge-blue', 'Afkir': 'badge-red' };
        return map[status] || 'badge-gray';
    };

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Manajemen Ternak</h2>
                        <p>Kelola data kandang dan populasi ayam petelur.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={16} /> Tambah Kandang
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Populasi</div>
                        <div className="stat-value">12.500</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Kandang Aktif</div>
                        <div className="stat-value">5</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Rata-rata Produksi</div>
                        <div className="stat-value">73%</div>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Mortalitas Rata-rata</div>
                        <div className="stat-value">1.04%</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Data Kandang</h3>
                    <div style={{ position: 'relative' }}>
                        <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                        <input
                            type="text"
                            placeholder="Cari kandang..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ paddingLeft: 32, width: 220 }}
                        />
                    </div>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Kandang</th>
                            <th>Strain</th>
                            <th>Jumlah</th>
                            <th>Umur</th>
                            <th>Produksi</th>
                            <th>Mortalitas</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((flock) => (
                            <tr key={flock.id}>
                                <td style={{ fontWeight: 600 }}>{flock.kandang}</td>
                                <td>{flock.strain}</td>
                                <td>{flock.jumlah.toLocaleString('id-ID')}</td>
                                <td>{flock.umur}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{
                                            width: 60, height: 6, background: 'var(--gray-200)',
                                            borderRadius: 3, overflow: 'hidden'
                                        }}>
                                            <div style={{
                                                width: flock.produksi, height: '100%',
                                                background: parseInt(flock.produksi) > 80 ? 'var(--primary-500)' : parseInt(flock.produksi) > 50 ? 'var(--amber-500)' : 'var(--red-500)',
                                                borderRadius: 3
                                            }} />
                                        </div>
                                        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{flock.produksi}</span>
                                    </div>
                                </td>
                                <td>{flock.mortalitas}</td>
                                <td><span className={`badge ${getStatusBadge(flock.status)}`}>{flock.status}</span></td>
                                <td>
                                    <div style={{ display: 'flex', gap: 4 }}>
                                        <button className="btn btn-sm btn-secondary"><Eye size={14} /></button>
                                        <button className="btn btn-sm btn-secondary"><Edit2 size={14} /></button>
                                        <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }}><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Tambah Kandang Baru</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Nama Kandang</label>
                                <input type="text" placeholder="Contoh: Kandang D1" />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Strain Ayam</label>
                                    <select>
                                        <option>Hy-Line Brown</option>
                                        <option>Lohmann Brown</option>
                                        <option>ISA Brown</option>
                                        <option>Novogen Brown</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Jumlah Ekor</label>
                                    <input type="number" placeholder="0" />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Umur (minggu)</label>
                                    <input type="number" placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select>
                                        <option>Pullet</option>
                                        <option>Aktif</option>
                                        <option>Afkir</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Catatan</label>
                                <textarea rows={3} placeholder="Catatan tambahan..."></textarea>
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
