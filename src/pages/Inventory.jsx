import { useState, useEffect, useCallback } from 'react';
import { Package, AlertTriangle, Search, Plus, X, Edit2, Trash2, Save, Loader } from 'lucide-react';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

export default function Inventory() {
    const [activeTab, setActiveTab] = useState('pakan');
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        kode: '', nama: '', kategori: 'pakan', stok: '',
        satuan: 'kg', harga_pokok: '', harga_jual: '',
        min_stok: '', supplier: '', kadaluarsa: '', keterangan: ''
    });

    const fetchItems = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('inventory_items')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) throw error;
            setItems(data || []);
        } catch (err) {
            console.error('Error fetching inventory:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    const filtered = items.filter(i => {
        const matchTab = i.kategori === activeTab;
        const matchSearch = searchTerm === '' ||
            (i.nama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (i.kode || '').toLowerCase().includes(searchTerm.toLowerCase());
        return matchTab && matchSearch;
    });

    const openAdd = () => {
        setEditingItem(null);
        setForm({
            kode: '', nama: '', kategori: activeTab, stok: '0',
            satuan: activeTab === 'obat' ? 'dosis' : activeTab === 'telur' ? 'kg' : 'kg',
            harga_pokok: '', harga_jual: '', min_stok: '',
            supplier: '', kadaluarsa: '', keterangan: ''
        });
        setShowModal(true);
    };

    const openEdit = (item) => {
        setEditingItem(item);
        setForm({
            kode: item.kode || '',
            nama: item.nama || '',
            kategori: item.kategori || 'pakan',
            stok: String(item.stok || 0),
            satuan: item.satuan || 'kg',
            harga_pokok: String(item.harga_pokok || 0),
            harga_jual: String(item.harga_jual || 0),
            min_stok: String(item.min_stok || 0),
            supplier: item.supplier || '',
            kadaluarsa: item.kadaluarsa || '',
            keterangan: item.keterangan || ''
        });
        setShowModal(true);
    };

    const handleSave = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!form.kode || !form.nama) return alert('Kode dan Nama wajib diisi.');
        setSaving(true);
        try {
            const payload = {
                kode: form.kode,
                nama: form.nama,
                kategori: form.kategori,
                stok: parseFloat(form.stok) || 0,
                satuan: form.satuan,
                harga_pokok: parseInt(form.harga_pokok) || 0,
                harga_jual: parseInt(form.harga_jual) || 0,
                min_stok: parseFloat(form.min_stok) || 0,
                supplier: form.supplier || null,
                kadaluarsa: form.kadaluarsa || null,
                keterangan: form.keterangan || null
            };
            if (editingItem) {
                const { error } = await supabase.from('inventory_items').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('inventory_items').insert([payload]);
                if (error) throw error;
            }
            setShowModal(false);
            await fetchItems();
        } catch (err) {
            alert('Gagal menyimpan: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Hapus item inventori ini?')) return;
        try {
            const { error } = await supabase.from('inventory_items').delete().eq('id', id);
            if (error) throw error;
            await fetchItems();
        } catch (err) {
            alert('Gagal menghapus: ' + err.message);
        }
    };

    const pakanItems = items.filter(i => i.kategori === 'pakan');
    const obatItems = items.filter(i => i.kategori === 'obat');
    const telurItems = items.filter(i => i.kategori === 'telur');

    const tabs = [
        { key: 'pakan', label: '🌾 Pakan', count: pakanItems.length },
        { key: 'obat', label: '💊 Obat & Vaksin', count: obatItems.length },
        { key: 'telur', label: '🥚 Stok Telur', count: telurItems.length },
    ];

    const totalStokPakan = pakanItems.reduce((a, b) => a + (parseFloat(b.stok) || 0), 0);
    const lowStockCount = items.filter(i => parseFloat(i.stok) <= parseFloat(i.min_stok) && parseFloat(i.min_stok) > 0).length;
    const totalNilaiTelur = telurItems.reduce((a, b) => a + ((parseFloat(b.stok) || 0) * (b.harga_jual || 0)), 0);

    const renderTable = () => {
        if (loading) {
            return (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>
                    <Loader size={24} className="spin" style={{ margin: '0 auto 12px', display: 'block' }} />
                    Memuat data inventori...
                </div>
            );
        }
        if (filtered.length === 0) {
            return (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>
                    Belum ada data. Klik "Tambah Item" untuk menambah.
                </div>
            );
        }

        const showExpiry = activeTab === 'obat';
        const showHargaJual = activeTab === 'telur';

        return (
            <table className="data-table">
                <thead>
                    <tr>
                        <th>Kode</th>
                        <th>Nama</th>
                        <th>Stok</th>
                        <th>Min. Stok</th>
                        <th>Harga Pokok</th>
                        {showHargaJual && <th>Harga Jual</th>}
                        {showExpiry && <th>Kadaluarsa</th>}
                        <th>Supplier</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {filtered.map(item => {
                        const stok = parseFloat(item.stok) || 0;
                        const minStok = parseFloat(item.min_stok) || 0;
                        const isLow = minStok > 0 && stok <= minStok;
                        return (
                            <tr key={item.id}>
                                <td><span className="badge badge-gray">{item.kode}</span></td>
                                <td style={{ fontWeight: 600 }}>{item.nama}</td>
                                <td>{formatNumber(stok)} {item.satuan}</td>
                                <td>{formatNumber(minStok)} {item.satuan}</td>
                                <td>{formatCurrency(item.harga_pokok || 0)}</td>
                                {showHargaJual && <td>{formatCurrency(item.harga_jual || 0)}</td>}
                                {showExpiry && <td>{item.kadaluarsa || '-'}</td>}
                                <td>{item.supplier || '-'}</td>
                                <td>
                                    {isLow ? (
                                        <span className="badge badge-red"><AlertTriangle size={11} /> Stok Rendah</span>
                                    ) : (
                                        <span className="badge badge-green">Aman</span>
                                    )}
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: 4 }}>
                                        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}><Edit2 size={14} /></button>
                                        <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => handleDelete(item.id)}><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        );
    };

    return (
        <div>
            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spin { animation: spin 1s linear infinite; }
            `}</style>

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Inventori</h2>
                        <p>Kelola stok pakan, obat, dan telur.</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={16} /> Tambah Item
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
                <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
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
                    <div style={{ position: 'relative' }}>
                        <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                        <input type="text" placeholder="Cari item..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 200 }} />
                    </div>
                </div>
                {renderTable()}
            </div>

            {/* ===== MODAL ===== */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
                        <div className="modal-header">
                            <h3>{editingItem ? 'Edit Item Inventori' : 'Tambah Item Inventori'}</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Kode Item</label>
                                    <input type="text" placeholder="Contoh: PKL-001" value={form.kode}
                                        onChange={e => setForm(f => ({ ...f, kode: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Kategori</label>
                                    <select value={form.kategori} onChange={e => setForm(f => ({ ...f, kategori: e.target.value }))}>
                                        <option value="pakan">Pakan</option>
                                        <option value="obat">Obat & Vaksin</option>
                                        <option value="telur">Telur</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Nama Item</label>
                                <input type="text" placeholder="Nama item..." value={form.nama}
                                    onChange={e => setForm(f => ({ ...f, nama: e.target.value }))} />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Stok Awal</label>
                                    <input type="number" placeholder="0" value={form.stok}
                                        onChange={e => setForm(f => ({ ...f, stok: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Satuan</label>
                                    <select value={form.satuan} onChange={e => setForm(f => ({ ...f, satuan: e.target.value }))}>
                                        <option value="kg">kg</option>
                                        <option value="liter">liter</option>
                                        <option value="dosis">dosis</option>
                                        <option value="butir">butir</option>
                                        <option value="karung">karung</option>
                                        <option value="pcs">pcs</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Harga Pokok</label>
                                    <input type="number" placeholder="0" value={form.harga_pokok}
                                        onChange={e => setForm(f => ({ ...f, harga_pokok: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Harga Jual</label>
                                    <input type="number" placeholder="0" value={form.harga_jual}
                                        onChange={e => setForm(f => ({ ...f, harga_jual: e.target.value }))} />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Min. Stok (Alert)</label>
                                    <input type="number" placeholder="0" value={form.min_stok}
                                        onChange={e => setForm(f => ({ ...f, min_stok: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Supplier</label>
                                    <input type="text" placeholder="Nama supplier..." value={form.supplier}
                                        onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} />
                                </div>
                            </div>
                            {form.kategori === 'obat' && (
                                <div className="form-group">
                                    <label>Tanggal Kadaluarsa</label>
                                    <input type="date" value={form.kadaluarsa}
                                        onChange={e => setForm(f => ({ ...f, kadaluarsa: e.target.value }))} />
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                                {saving ? <Loader size={15} className="spin" /> : <Save size={15} />}
                                {saving ? ' Menyimpan...' : ' Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
