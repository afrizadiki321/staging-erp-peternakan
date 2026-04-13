import { useState, useEffect } from 'react';
import { Plus, Search, Bird, Edit2, Trash2, X, Eye } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function FlockManagement() {
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [kandangData, setKandangData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchKandang(); }, []);

    async function fetchKandang() {
        try {
            setLoading(true);
            if (!supabase) { setKandangData([]); return; }
            const { data, error } = await supabase
                .from('kandang')
                .select('*')
                .eq('is_active', true)
                .order('id', { ascending: true });
            if (error) throw error;
            setKandangData(data || []);
        } catch (error) {
            console.error('Error fetching kandang:', error.message);
        } finally {
            setLoading(false);
        }
    }

    // Fetch produksi summary for each kandang
    const [produksiSummary, setProduksiSummary] = useState({});
    useEffect(() => {
        if (kandangData.length === 0) return;
        fetchProduksiSummary();
    }, [kandangData]);

    async function fetchProduksiSummary() {
        if (!supabase) return;
        const now = new Date();
        const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        const { data, error } = await supabase
            .from('produksi_harian')
            .select('kandang_id, butir, kg, mati, afkir, tanggal, jumlah_ayam')
            .order('tanggal', { ascending: true });

        if (!error && data) {
            const summary = {};
            data.forEach(row => {
                const kid = row.kandang_id;
                if (!summary[kid]) summary[kid] = { 
                    totalButirBulanIni: 0, 
                    totalMatiBulanIni: 0,
                    totalAfkirBulanIni: 0,
                    countBulanIni: 0, 
                    history: []
                };
                
                summary[kid].history.push(row);

                if (row.tanggal && row.tanggal.startsWith(currentMonthStr)) {
                    summary[kid].totalButirBulanIni += row.butir || 0;
                    summary[kid].totalMatiBulanIni += row.mati || 0;
                    summary[kid].totalAfkirBulanIni += row.afkir || 0;
                    summary[kid].countBulanIni++;
                }
            });
            setProduksiSummary(summary);
        }
    }

    // Modal State
    const [formData, setFormData] = useState({
        nama: '',
        strain: 'Hy-Line Brown',
        status: 'Aktif',
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        try {
            if (!supabase || !formData.nama.trim()) return;

            if (editingId) {
                // Update existing
                const { error } = await supabase.from('kandang').update({
                    nama: formData.nama.trim().toUpperCase(),
                    strain: formData.strain,
                    status: formData.status,
                }).eq('id', editingId);
                if (error) throw error;
            } else {
                // Insert new
                const { error } = await supabase.from('kandang').insert({
                    nama: formData.nama.trim().toUpperCase(),
                    strain: formData.strain,
                    status: formData.status,
                    is_active: true,
                });
                if (error) throw error;
            }

            setShowModal(false);
            setEditingId(null);
            setFormData({ nama: '', strain: 'Hy-Line Brown', status: 'Aktif' });
            fetchKandang();
        } catch (error) {
            console.error('Error saving kandang:', error.message);
            alert('Gagal menyimpan data kandang: ' + error.message);
        }
    };

    const handleEdit = (k) => {
        setEditingId(k.id);
        setFormData({
            nama: k.nama || '',
            strain: k.strain || 'Hy-Line Brown',
            status: k.status || 'Aktif',
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
        if (!supabase) return;
        try {
            const { error } = await supabase.from('kandang').update({ is_active: false }).eq('id', id);
            if (error) throw error;
            fetchKandang();
        } catch (error) {
            console.error('Error deleting kandang:', error.message);
        }
    };

    const filtered = kandangData.filter(f =>
        (f.nama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.strain || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalPopulasi = kandangData.reduce((acc, k) => {
        const history = (produksiSummary[k.id] || {}).history || [];
        let currentPop = parseInt(k.jumlah_awal) || parseInt(k.jumlah) || 0;
        for (const row of history) {
            currentPop -= (row.mati || 0) + (row.afkir || 0);
            // Tidak override jumlah_ayam — murni dari jumlah_awal
        }
        return acc + Math.max(0, currentPop);
    }, 0);
    const activeCount = kandangData.filter(f => f.status === 'Aktif').length;
    const totalMati = Object.values(produksiSummary).reduce((sum, s) => sum + s.totalMatiBulanIni, 0);
    const totalAfkir = Object.values(produksiSummary).reduce((sum, s) => sum + (s.totalAfkirBulanIni || 0), 0);
    const mortalitas = totalPopulasi > 0 ? ((totalMati / totalPopulasi) * 100).toFixed(2) : '0';
    const totalButirMonth = Object.values(produksiSummary).reduce((sum, s) => sum + s.totalButirBulanIni, 0);
    const agvDays = Math.max(1, Object.values(produksiSummary)[0]?.countBulanIni || 1);
    const avgProduksi = totalPopulasi > 0 && Object.keys(produksiSummary).length > 0
        ? ((totalButirMonth / (totalPopulasi * agvDays)) * 100).toFixed(1)
        : '0';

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
                    <button className="btn btn-primary" onClick={() => { setEditingId(null); setFormData({ nama: '', strain: 'Hy-Line Brown', jumlah: '', umur: '', status: 'Aktif' }); setShowModal(true); }}>
                        <Plus size={16} /> Tambah Kandang
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Populasi</div>
                        <div className="stat-value">{totalPopulasi.toLocaleString('id-ID')}</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Kandang Aktif</div>
                        <div className="stat-value">{activeCount}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Rata-rata Produksi</div>
                        <div className="stat-value">{avgProduksi}%</div>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Mortalitas Bulan Ini</div>
                        <div className="stat-value">{mortalitas}%</div>
                    </div>
                </div>
                <div className="stat-card amber" style={{ background: '#fff7ed' }}>
                    <div className="stat-icon amber"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">✂️ Afkir Bulan Ini</div>
                        <div className="stat-value">{totalAfkir.toLocaleString('id-ID')} ekor</div>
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

                {loading ? (
                    <div style={{ padding: 20, textAlign: 'center', color: 'var(--gray-500)' }}>Memuat data...</div>
                ) : filtered.length === 0 ? (
                    <div style={{ padding: 20, textAlign: 'center', color: 'var(--gray-500)' }}>Belum ada data kandang. Silakan tambah baru.</div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Kandang</th><th>Strain</th><th>Jumlah</th><th>Umur</th>
                                <th>Produksi (bln ini)</th><th>Mortalitas</th>
                                <th style={{ background: '#fff7ed', color: '#c2410c' }}>✂️ Afkir</th>
                                <th>Status</th><th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((k) => {
                                const history = (produksiSummary[k.id] || {}).history || [];
                                let currentPop = parseInt(k.jumlah_awal) || parseInt(k.jumlah) || 0;
                                for (const row of history) {
                                    currentPop -= (row.mati || 0) + (row.afkir || 0);
                                }
                                const jumlah = Math.max(0, currentPop);
                                const summary = produksiSummary[k.id] || {};
                                const butir = summary.totalButirBulanIni || 0;
                                const days = summary.countBulanIni || 0;
                                const prodPct = jumlah > 0 && days > 0 ? ((butir / (jumlah * days)) * 100).toFixed(1) : '0';
                                const matiPct = jumlah > 0 ? (((summary.totalMatiBulanIni || 0) / jumlah) * 100).toFixed(2) : '0';
                                const afkirBulanIni = summary.totalAfkirBulanIni || 0;

                                // Hitung umur berdasarkan umur_awal dari Produksi Kandang
                                let displayUmur = '-';
                                if (k.umur_awal && k.tanggal_mulai) {
                                    const start = new Date(k.tanggal_mulai);
                                    const current = new Date();
                                    const diffWeeks = Math.floor((current - start) / (1000 * 60 * 60 * 24 * 7));
                                    displayUmur = `${k.umur_awal + diffWeeks} minggu`;
                                } else if (k.umur) {
                                    displayUmur = k.umur;
                                }

                                return (
                                    <tr key={k.id}>
                                        <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                        <td>{k.strain || '-'}</td>
                                        <td>{jumlah > 0 ? jumlah.toLocaleString('id-ID') : '-'}</td>
                                        <td>{displayUmur}</td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <div style={{ width: 60, height: 6, background: 'var(--gray-200)', borderRadius: 3, overflow: 'hidden' }}>
                                                    <div style={{
                                                        width: `${Math.min(parseFloat(prodPct), 100)}%`, height: '100%',
                                                        background: parseFloat(prodPct) > 80 ? 'var(--primary-500)' : parseFloat(prodPct) > 50 ? 'var(--amber-500)' : 'var(--red-500)',
                                                        borderRadius: 3
                                                    }} />
                                                </div>
                                                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{prodPct}%</span>
                                            </div>
                                        </td>
                                        <td>{matiPct}%</td>
                                        <td style={{ textAlign: 'center', fontWeight: afkirBulanIni > 0 ? 700 : 400, color: afkirBulanIni > 0 ? '#c2410c' : 'var(--gray-400)', background: afkirBulanIni > 0 ? '#fff7ed' : '' }}>
                                            {afkirBulanIni > 0 ? afkirBulanIni.toLocaleString('id-ID') : '-'}
                                        </td>
                                        <td><span className={`badge ${getStatusBadge(k.status || 'Aktif')}`}>{k.status || 'Aktif'}</span></td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(k)}><Edit2 size={14} /></button>
                                                <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => handleDelete(k.id)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => { setShowModal(false); setEditingId(null); }}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editingId ? 'Edit Kandang' : 'Tambah Kandang Baru'}</h3>
                            <button onClick={() => { setShowModal(false); setEditingId(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Nama Kandang</label>
                                <input name="nama" value={formData.nama} onChange={handleInputChange} type="text" placeholder="Contoh: BAPAK 1" />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Strain Ayam</label>
                                    <select name="strain" value={formData.strain} onChange={handleInputChange}>
                                        <option>Hy-Line Brown</option>
                                        <option>Lohmann Brown</option>
                                        <option>ISA Brown</option>
                                        <option>Novogen Brown</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select name="status" value={formData.status} onChange={handleInputChange}>
                                        <option>Pullet</option>
                                        <option>Aktif</option>
                                        <option>Afkir</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingId(null); }}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSubmit}>{editingId ? 'Update' : 'Simpan'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
