import { useState } from 'react';
import { Plus, Search, X, Egg, Edit2, Trash2, ChevronLeft, ChevronRight, Home, Calendar } from 'lucide-react';
import { formatNumber } from '../data/mockData';
import FlowBar from '../components/FlowBar';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const TAHUN_DEFAULT = 2026;

// Generate default 12 kandang
function generateDefaultKandang() {
    const kandangs = [];
    const names = ['BAPAK 1', 'BAPAK 2', 'BAPAK 3', 'ZYDAN 1', 'ZYDAN 2', 'ADIBA', 'AQILLA', 'KANDANG 8', 'KANDANG 9', 'KANDANG 10', 'KANDANG 11', 'KANDANG 12'];
    for (let i = 0; i < 12; i++) {
        kandangs.push({
            id: i + 1,
            nama: names[i],
        });
    }
    return kandangs;
}

// Generate sample production data for a kandang in a given month
function generateSampleData(kandangId, bulanIdx) {
    const daysInMonth = new Date(TAHUN_DEFAULT, bulanIdx + 1, 0).getDate();
    const rows = [];
    let ayam = 1662 - (kandangId * 2);
    for (let d = 1; d <= daysInMonth; d++) {
        const umur = 93 + Math.floor(d / 7);
        const mati = Math.random() < 0.3 ? Math.floor(Math.random() * 3) + 1 : 0;
        if (mati > 0) ayam -= mati;
        const butir = Math.round(ayam * (0.75 + Math.random() * 0.1));
        const beratPerButir = 60 + Math.random() * 8;
        const kg = parseFloat(((butir * beratPerButir) / 1000).toFixed(2));
        const ransum = parseFloat((ayam * 0.115 + Math.random() * 5).toFixed(2));
        const hd = parseFloat(((butir / ayam) * 100).toFixed(2));
        const kg1000 = parseFloat(((kg / ayam) * 1000).toFixed(2));
        const gButir = parseFloat(((kg * 1000) / butir).toFixed(2));
        const fcr = parseFloat((ransum / kg).toFixed(2));
        rows.push({
            id: `${kandangId}-${bulanIdx}-${d}`,
            no: d,
            tanggal: `${d}/${bulanIdx + 1}/${TAHUN_DEFAULT}`,
            nama: 'ULIL',
            umur,
            mati: mati || '-',
            ayam,
            butir,
            kg,
            ransum,
            hd,
            kg1000,
            gButir,
            fcr,
            obat: '',
            keterangan: mati > 2 ? 'GRAM' : ''
        });
    }
    return rows;
}

export default function ProduksiKandang() {
    // Load kandang list from localStorage or default
    const [kandangList, setKandangList] = useState(() => {
        const saved = localStorage.getItem('kandangList');
        return saved ? JSON.parse(saved) : generateDefaultKandang();
    });

    const [activeKandang, setActiveKandang] = useState(0);
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [showAddKandang, setShowAddKandang] = useState(false);
    const [showAddRow, setShowAddRow] = useState(false);
    const [showEditRow, setShowEditRow] = useState(null);
    const [namaKandangBaru, setNamaKandangBaru] = useState('');

    // Production data stored in localStorage
    const [allData, setAllData] = useState(() => {
        const saved = localStorage.getItem('produksiData');
        if (saved) return JSON.parse(saved);
        // Generate sample data for all kandang, all months
        const data = {};
        generateDefaultKandang().forEach(k => {
            data[k.id] = {};
            for (let m = 0; m < 12; m++) {
                data[k.id][m] = generateSampleData(k.id, m);
            }
        });
        return data;
    });

    const saveAllData = (newData) => {
        setAllData(newData);
        localStorage.setItem('produksiData', JSON.stringify(newData));
    };

    const saveKandangList = (newList) => {
        setKandangList(newList);
        localStorage.setItem('kandangList', JSON.stringify(newList));
    };

    const currentKandang = kandangList[activeKandang];
    const currentData = (currentKandang && allData[currentKandang.id] && allData[currentKandang.id][bulan]) || [];

    // Row Form
    const emptyRow = {
        tanggal: '', nama: 'ULIL', umur: '', mati: '', ayam: '', butir: '',
        kg: '', ransum: '', obat: '', keterangan: ''
    };
    const [rowForm, setRowForm] = useState({ ...emptyRow });

    const handleRowFormChange = (e) => {
        const { name, value } = e.target;
        setRowForm(prev => ({ ...prev, [name]: value }));
    };

    // Auto calculate fields
    const calculateRow = (row) => {
        const ayam = parseInt(row.ayam) || 0;
        const butir = parseInt(row.butir) || 0;
        const kg = parseFloat(row.kg) || 0;
        const ransum = parseFloat(row.ransum) || 0;
        const hd = ayam > 0 ? parseFloat(((butir / ayam) * 100).toFixed(2)) : 0;
        const kg1000 = ayam > 0 ? parseFloat(((kg / ayam) * 1000).toFixed(2)) : 0;
        const gButir = butir > 0 ? parseFloat(((kg * 1000) / butir).toFixed(2)) : 0;
        const fcr = kg > 0 ? parseFloat((ransum / kg).toFixed(2)) : 0;
        return { hd, kg1000, gButir, fcr };
    };

    const addRow = () => {
        if (!currentKandang) return;
        const calc = calculateRow(rowForm);
        const newRow = {
            id: `${currentKandang.id}-${bulan}-${Date.now()}`,
            no: currentData.length + 1,
            tanggal: rowForm.tanggal,
            nama: rowForm.nama,
            umur: parseInt(rowForm.umur) || 0,
            mati: rowForm.mati ? parseInt(rowForm.mati) : '-',
            ayam: parseInt(rowForm.ayam) || 0,
            butir: parseInt(rowForm.butir) || 0,
            kg: parseFloat(rowForm.kg) || 0,
            ransum: parseFloat(rowForm.ransum) || 0,
            hd: calc.hd,
            kg1000: calc.kg1000,
            gButir: calc.gButir,
            fcr: calc.fcr,
            obat: rowForm.obat,
            keterangan: rowForm.keterangan,
        };
        const newData = { ...allData };
        if (!newData[currentKandang.id]) newData[currentKandang.id] = {};
        if (!newData[currentKandang.id][bulan]) newData[currentKandang.id][bulan] = [];
        newData[currentKandang.id][bulan] = [...newData[currentKandang.id][bulan], newRow];
        saveAllData(newData);
        setRowForm({ ...emptyRow });
        setShowAddRow(false);
    };

    const updateRow = () => {
        if (!currentKandang || showEditRow === null) return;
        const calc = calculateRow(rowForm);
        const newData = { ...allData };
        const updatedRow = {
            ...newData[currentKandang.id][bulan][showEditRow],
            tanggal: rowForm.tanggal,
            nama: rowForm.nama,
            umur: parseInt(rowForm.umur) || 0,
            mati: rowForm.mati ? parseInt(rowForm.mati) : '-',
            ayam: parseInt(rowForm.ayam) || 0,
            butir: parseInt(rowForm.butir) || 0,
            kg: parseFloat(rowForm.kg) || 0,
            ransum: parseFloat(rowForm.ransum) || 0,
            hd: calc.hd,
            kg1000: calc.kg1000,
            gButir: calc.gButir,
            fcr: calc.fcr,
            obat: rowForm.obat,
            keterangan: rowForm.keterangan,
        };
        newData[currentKandang.id][bulan][showEditRow] = updatedRow;
        saveAllData(newData);
        setRowForm({ ...emptyRow });
        setShowEditRow(null);
    };

    const deleteRow = (idx) => {
        if (!confirm('Hapus data produksi ini?')) return;
        const newData = { ...allData };
        newData[currentKandang.id][bulan].splice(idx, 1);
        // Re-number
        newData[currentKandang.id][bulan] = newData[currentKandang.id][bulan].map((r, i) => ({ ...r, no: i + 1 }));
        saveAllData(newData);
    };

    const startEdit = (idx) => {
        const row = currentData[idx];
        setRowForm({
            tanggal: row.tanggal,
            nama: row.nama,
            umur: String(row.umur),
            mati: row.mati === '-' ? '' : String(row.mati),
            ayam: String(row.ayam),
            butir: String(row.butir),
            kg: String(row.kg),
            ransum: String(row.ransum),
            obat: row.obat || '',
            keterangan: row.keterangan || '',
        });
        setShowEditRow(idx);
    };

    const addKandang = () => {
        if (!namaKandangBaru.trim()) return;
        const newId = Math.max(...kandangList.map(k => k.id), 0) + 1;
        const newList = [...kandangList, { id: newId, nama: namaKandangBaru.trim().toUpperCase() }];
        saveKandangList(newList);
        // Init empty data
        const newData = { ...allData };
        newData[newId] = {};
        saveAllData(newData);
        setNamaKandangBaru('');
        setShowAddKandang(false);
        setActiveKandang(newList.length - 1);
    };

    const deleteKandang = (idx) => {
        if (kandangList.length <= 1) return alert('Minimal harus ada 1 kandang');
        if (!confirm(`Hapus kandang "${kandangList[idx].nama}"?`)) return;
        const kId = kandangList[idx].id;
        const newList = kandangList.filter((_, i) => i !== idx);
        saveKandangList(newList);
        const newData = { ...allData };
        delete newData[kId];
        saveAllData(newData);
        if (activeKandang >= newList.length) setActiveKandang(newList.length - 1);
    };

    // Summary stats
    const totalButir = currentData.reduce((s, r) => s + (parseInt(r.butir) || 0), 0);
    const totalKg = currentData.reduce((s, r) => s + (parseFloat(r.kg) || 0), 0);
    const avgHD = currentData.length > 0 ? (currentData.reduce((s, r) => s + (parseFloat(r.hd) || 0), 0) / currentData.length) : 0;
    const totalMati = currentData.reduce((s, r) => s + (r.mati !== '-' ? parseInt(r.mati) || 0 : 0), 0);

    return (
        <div>
            {/* Flow Bar */}
            <FlowBar activeStep={1} />

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🏭 Produksi Ayam Ternak {TAHUN_DEFAULT}</h2>
                        <p>Data produksi harian per kandang</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <button className="btn btn-primary" onClick={() => { setRowForm({ ...emptyRow }); setShowAddRow(true); }}>
                            <Plus size={16} /> Tambah Data
                        </button>
                    </div>
                </div>
            </div>

            {/* Month Navigation */}
            <div className="produksi-month-nav">
                <button className="btn btn-secondary btn-sm" onClick={() => setBulan(b => Math.max(0, b - 1))} disabled={bulan === 0}>
                    <ChevronLeft size={16} />
                </button>
                <div className="produksi-month-label">
                    <Calendar size={18} />
                    <span>{BULAN_LIST[bulan]} {TAHUN_DEFAULT}</span>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => setBulan(b => Math.min(11, b + 1))} disabled={bulan === 11}>
                    <ChevronRight size={16} />
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                <div className="stat-card green">
                    <div className="stat-icon green"><Egg size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Butir</div>
                        <div className="stat-value">{formatNumber(totalButir)}</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Egg size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total KG</div>
                        <div className="stat-value">{totalKg.toFixed(1)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Egg size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Rata-rata HD%</div>
                        <div className="stat-value">{avgHD.toFixed(1)}%</div>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><Egg size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Mati</div>
                        <div className="stat-value">{totalMati}</div>
                    </div>
                </div>
            </div>

            {/* Kandang Tabs */}
            <div className="produksi-kandang-tabs-wrapper">
                <div className="produksi-kandang-tabs">
                    {kandangList.map((k, idx) => (
                        <button
                            key={k.id}
                            className={`produksi-kandang-tab ${activeKandang === idx ? 'active' : ''}`}
                            onClick={() => setActiveKandang(idx)}
                            onContextMenu={(e) => {
                                e.preventDefault();
                                deleteKandang(idx);
                            }}
                        >
                            <Home size={14} />
                            {k.nama}
                        </button>
                    ))}
                    <button className="produksi-kandang-tab add-tab" onClick={() => setShowAddKandang(true)}>
                        <Plus size={14} />
                    </button>
                </div>
            </div>

            {/* Data Table */}
            <div className="data-table-card" style={{ marginTop: 0 }}>
                <div className="data-table-header">
                    <h3>
                        <span style={{ color: 'var(--primary-600)' }}>{currentKandang?.nama}</span> — {BULAN_LIST[bulan]} {TAHUN_DEFAULT}
                    </h3>
                    <span className="badge badge-green">{currentData.length} data</span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table produksi-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Tanggal</th>
                                <th>Nama</th>
                                <th>Umur</th>
                                <th>Mati</th>
                                <th>Ayam</th>
                                <th>Butir</th>
                                <th>KG</th>
                                <th>Ransum</th>
                                <th>% HD</th>
                                <th>KG/1000</th>
                                <th>G/Butir</th>
                                <th>FCR</th>
                                <th>Obat</th>
                                <th>Keterangan</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentData.length === 0 ? (
                                <tr>
                                    <td colSpan="16" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                                        Belum ada data produksi untuk bulan ini. Klik "Tambah Data" untuk memulai.
                                    </td>
                                </tr>
                            ) : (
                                currentData.map((row, idx) => (
                                    <tr key={row.id} className={row.keterangan === 'GRAM' ? 'row-highlight' : ''}>
                                        <td>{row.no}</td>
                                        <td>{row.tanggal}</td>
                                        <td>{row.nama}</td>
                                        <td>{row.umur}</td>
                                        <td className={row.mati !== '-' && row.mati > 0 ? 'cell-warning' : ''}>{row.mati}</td>
                                        <td>{formatNumber(row.ayam)}</td>
                                        <td>{formatNumber(row.butir)}</td>
                                        <td>{row.kg.toFixed ? row.kg.toFixed(2) : row.kg}</td>
                                        <td>{row.ransum}</td>
                                        <td>{row.hd}</td>
                                        <td>{row.kg1000}</td>
                                        <td>{row.gButir}</td>
                                        <td>{row.fcr}</td>
                                        <td>{row.obat}</td>
                                        <td>{row.keterangan && <span className="badge badge-red">{row.keterangan}</span>}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-sm btn-secondary" onClick={() => startEdit(idx)}>
                                                    <Edit2 size={13} />
                                                </button>
                                                <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => deleteRow(idx)}>
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Row Modal */}
            {(showAddRow || showEditRow !== null) && (
                <div className="modal-overlay" onClick={() => { setShowAddRow(false); setShowEditRow(null); }}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
                        <div className="modal-header">
                            <h3>{showEditRow !== null ? 'Edit Data Produksi' : 'Tambah Data Produksi'}</h3>
                            <button onClick={() => { setShowAddRow(false); setShowEditRow(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Tanggal</label>
                                    <input name="tanggal" value={rowForm.tanggal} onChange={handleRowFormChange} type="text" placeholder="1/1/2026" />
                                </div>
                                <div className="form-group">
                                    <label>Nama</label>
                                    <input name="nama" value={rowForm.nama} onChange={handleRowFormChange} type="text" />
                                </div>
                            </div>
                            <div className="grid-3">
                                <div className="form-group">
                                    <label>Umur</label>
                                    <input name="umur" value={rowForm.umur} onChange={handleRowFormChange} type="number" placeholder="93" />
                                </div>
                                <div className="form-group">
                                    <label>Mati</label>
                                    <input name="mati" value={rowForm.mati} onChange={handleRowFormChange} type="number" placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Jumlah Ayam</label>
                                    <input name="ayam" value={rowForm.ayam} onChange={handleRowFormChange} type="number" placeholder="1662" />
                                </div>
                            </div>
                            <div className="grid-3">
                                <div className="form-group">
                                    <label>Butir</label>
                                    <input name="butir" value={rowForm.butir} onChange={handleRowFormChange} type="number" placeholder="1263" />
                                </div>
                                <div className="form-group">
                                    <label>KG</label>
                                    <input name="kg" value={rowForm.kg} onChange={handleRowFormChange} type="number" step="0.01" placeholder="80.80" />
                                </div>
                                <div className="form-group">
                                    <label>Ransum</label>
                                    <input name="ransum" value={rowForm.ransum} onChange={handleRowFormChange} type="number" placeholder="177" />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Obat</label>
                                    <input name="obat" value={rowForm.obat} onChange={handleRowFormChange} type="text" placeholder="" />
                                </div>
                                <div className="form-group">
                                    <label>Keterangan</label>
                                    <input name="keterangan" value={rowForm.keterangan} onChange={handleRowFormChange} type="text" placeholder="GRAM, etc." />
                                </div>
                            </div>
                            <div style={{ padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', color: 'var(--gray-500)' }}>
                                💡 %HD, KG/1000, G/Butir, dan FCR akan dihitung otomatis.
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => { setShowAddRow(false); setShowEditRow(null); }}>Batal</button>
                            <button className="btn btn-primary" onClick={showEditRow !== null ? updateRow : addRow}>
                                {showEditRow !== null ? 'Update' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Kandang Modal */}
            {showAddKandang && (
                <div className="modal-overlay" onClick={() => setShowAddKandang(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
                        <div className="modal-header">
                            <h3>Tambah Kandang Baru</h3>
                            <button onClick={() => setShowAddKandang(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Nama Kandang</label>
                                <input value={namaKandangBaru} onChange={e => setNamaKandangBaru(e.target.value)} type="text" placeholder="Contoh: BAPAK 4" />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowAddKandang(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={addKandang}>Tambah</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
