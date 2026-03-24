import { useState, useMemo, useEffect, useCallback } from 'react';
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Plus, Trash2, Save, X, Edit2, RefreshCw, Loader } from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { revenueData, journalEntries, formatCurrency } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export default function Finance() {
    const [activeTab, setActiveTab] = useState('overview');

    // ===== STATE =====
    const [ransumData, setRansumData] = useState([]);
    const [jualBeliData, setJualBeliData] = useState([]);
    const [pengeluaranLain, setPengeluaranLain] = useState([]);
    const [saldo, setSaldo] = useState(0);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Modal states
    const [showRansumModal, setShowRansumModal] = useState(false);
    const [showJualBeliModal, setShowJualBeliModal] = useState(false);
    const [showPengeluaranModal, setShowPengeluaranModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    // Form states
    const [ransumForm, setRansumForm] = useState({ tanggal: '', hendy: '', harga: '' });
    const [jualBeliForm, setJualBeliForm] = useState({ tanggal: '', nama: '', siaran: '', jumlah: '', hJual: '' });
    const [pengeluaranForm, setPengeluaranForm] = useState({ nama: '', nominal: '' });
    const [saldoEditing, setSaldoEditing] = useState(false);
    const [saldoInput, setSaldoInput] = useState('');

    // ===== FETCH DATA FROM SUPABASE =====
    const fetchAllData = useCallback(async () => {
        if (!supabase) {
            console.warn('Supabase not configured');
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const [ransumRes, jualBeliRes, pengeluaranRes, settingsRes] = await Promise.all([
                supabase.from('finance_ransum').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_jual_beli').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_pengeluaran_lain').select('*').order('created_at', { ascending: true }),
                supabase.from('finance_settings').select('*').eq('key', 'saldo').single(),
            ]);

            if (ransumRes.error) throw ransumRes.error;
            if (jualBeliRes.error) throw jualBeliRes.error;
            if (pengeluaranRes.error) throw pengeluaranRes.error;

            setRansumData(ransumRes.data || []);
            setJualBeliData((jualBeliRes.data || []).map(r => ({
                ...r, hJual: r.h_jual // map DB column to JS camelCase
            })));
            setPengeluaranLain(pengeluaranRes.data || []);
            setSaldo(settingsRes.data ? parseInt(settingsRes.data.value) || 0 : 0);
        } catch (err) {
            console.error('Error fetching finance data:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    // ===== AUTO-CALCULATED VALUES =====
    const totalRansum = useMemo(() => ransumData.reduce((s, r) => s + (r.hendy * r.harga), 0), [ransumData]);
    const totalJualBeli = useMemo(() => jualBeliData.reduce((s, r) => s + (r.jumlah * (r.hJual || r.h_jual || 0)), 0), [jualBeliData]);
    const totalPengeluaranLain = useMemo(() => pengeluaranLain.reduce((s, r) => s + r.nominal, 0), [pengeluaranLain]);

    const pemasukanTelor = totalJualBeli;
    const totalPemasukan = saldo + pemasukanTelor;
    const totalPengeluaran = totalRansum + totalPengeluaranLain;
    const totalKeuangan = totalPemasukan - totalPengeluaran;

    // Overview data
    const totalPendapatan = revenueData[revenueData.length - 1].pendapatan;
    const totalPengeluaranOverview = revenueData[revenueData.length - 1].pengeluaran;
    const labaRugi = totalPendapatan - totalPengeluaranOverview;

    // ===== RANSUM CRUD =====
    const openAddRansum = () => {
        setEditingItem(null);
        setRansumForm({ tanggal: new Date().toISOString().split('T')[0], hendy: '', harga: '' });
        setShowRansumModal(true);
    };
    const openEditRansum = (row) => {
        setEditingItem(row);
        setRansumForm({ tanggal: row.tanggal, hendy: String(row.hendy), harga: String(row.harga) });
        setShowRansumModal(true);
    };
    const saveRansum = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        setSaving(true);
        try {
            const payload = {
                tanggal: ransumForm.tanggal,
                hendy: parseInt(ransumForm.hendy) || 0,
                harga: parseInt(ransumForm.harga) || 0,
            };
            if (editingItem) {
                const { error } = await supabase.from('finance_ransum').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_ransum').insert([payload]);
                if (error) throw error;
            }
            setShowRansumModal(false);
            await fetchAllData();
        } catch (err) {
            console.error('Error saving ransum:', err.message);
            alert('Gagal menyimpan data ransum: ' + err.message);
        } finally {
            setSaving(false);
        }
    };
    const deleteRansum = async (id) => {
        if (!confirm('Hapus data ransum ini?')) return;
        if (!supabase) return;
        try {
            const { error } = await supabase.from('finance_ransum').delete().eq('id', id);
            if (error) throw error;
            await fetchAllData();
        } catch (err) {
            console.error('Error deleting ransum:', err.message);
        }
    };

    // ===== JUAL BELI CRUD =====
    const openAddJualBeli = () => {
        setEditingItem(null);
        setJualBeliForm({ tanggal: new Date().toISOString().split('T')[0], nama: '', siaran: '', jumlah: '', hJual: '' });
        setShowJualBeliModal(true);
    };
    const openEditJualBeli = (row) => {
        setEditingItem(row);
        setJualBeliForm({ tanggal: row.tanggal, nama: row.nama, siaran: String(row.siaran), jumlah: String(row.jumlah), hJual: String(row.hJual || row.h_jual) });
        setShowJualBeliModal(true);
    };
    const saveJualBeli = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        setSaving(true);
        try {
            const payload = {
                tanggal: jualBeliForm.tanggal,
                nama: jualBeliForm.nama,
                siaran: parseInt(jualBeliForm.siaran) || 0,
                jumlah: parseInt(jualBeliForm.jumlah) || 0,
                h_jual: parseInt(jualBeliForm.hJual) || 0,
            };
            if (editingItem) {
                const { error } = await supabase.from('finance_jual_beli').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_jual_beli').insert([payload]);
                if (error) throw error;
            }
            setShowJualBeliModal(false);
            await fetchAllData();
        } catch (err) {
            console.error('Error saving jual beli:', err.message);
            alert('Gagal menyimpan data jual beli: ' + err.message);
        } finally {
            setSaving(false);
        }
    };
    const deleteJualBeli = async (id) => {
        if (!confirm('Hapus data jual beli ini?')) return;
        if (!supabase) return;
        try {
            const { error } = await supabase.from('finance_jual_beli').delete().eq('id', id);
            if (error) throw error;
            await fetchAllData();
        } catch (err) {
            console.error('Error deleting jual beli:', err.message);
        }
    };

    // ===== PENGELUARAN LAIN CRUD =====
    const openAddPengeluaran = () => {
        setEditingItem(null);
        setPengeluaranForm({ nama: '', nominal: '' });
        setShowPengeluaranModal(true);
    };
    const openEditPengeluaran = (row) => {
        setEditingItem(row);
        setPengeluaranForm({ nama: row.nama, nominal: String(row.nominal) });
        setShowPengeluaranModal(true);
    };
    const savePengeluaran = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        setSaving(true);
        try {
            const payload = {
                nama: pengeluaranForm.nama,
                nominal: parseInt(pengeluaranForm.nominal) || 0,
            };
            if (editingItem) {
                const { error } = await supabase.from('finance_pengeluaran_lain').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_pengeluaran_lain').insert([payload]);
                if (error) throw error;
            }
            setShowPengeluaranModal(false);
            await fetchAllData();
        } catch (err) {
            console.error('Error saving pengeluaran:', err.message);
            alert('Gagal menyimpan data pengeluaran: ' + err.message);
        } finally {
            setSaving(false);
        }
    };
    const deletePengeluaran = async (id) => {
        if (!confirm('Hapus data pengeluaran ini?')) return;
        if (!supabase) return;
        try {
            const { error } = await supabase.from('finance_pengeluaran_lain').delete().eq('id', id);
            if (error) throw error;
            await fetchAllData();
        } catch (err) {
            console.error('Error deleting pengeluaran:', err.message);
        }
    };

    // ===== SALDO =====
    const startEditSaldo = () => {
        setSaldoInput(String(saldo));
        setSaldoEditing(true);
    };
    const saveSaldo = async () => {
        if (!supabase) return;
        try {
            const newSaldo = parseInt(saldoInput) || 0;
            const { error } = await supabase
                .from('finance_settings')
                .upsert({ key: 'saldo', value: String(newSaldo) }, { onConflict: 'key' });
            if (error) throw error;
            setSaldo(newSaldo);
            setSaldoEditing(false);
        } catch (err) {
            console.error('Error saving saldo:', err.message);
        }
    };

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Keuangan</h2>
                        <p>Ringkasan keuangan dan pembukuan harian peternakan.</p>
                    </div>
                    {activeTab === 'excel' && (
                        <button className="btn btn-secondary" onClick={fetchAllData} disabled={loading}>
                            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh Data
                        </button>
                    )}
                </div>
            </div>

            <div className="tabs">
                <button
                    className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview & Grafik
                </button>
                <button
                    className={`tab-btn ${activeTab === 'excel' ? 'active' : ''}`}
                    onClick={() => setActiveTab('excel')}
                >
                    Buku Kas Harian (Spreadsheet)
                </button>
            </div>

            {activeTab === 'overview' && (
                <>
                    <div className="stats-grid">
                        <div className="stat-card green">
                            <div className="stat-icon green"><TrendingUp size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Total Pemasukan (Kas)</div>
                                <div className="stat-value">{formatCurrency(totalPemasukan)}</div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Saldo + Jual Beli Telur</span>
                            </div>
                        </div>
                        <div className="stat-card red">
                            <div className="stat-icon red"><TrendingDown size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Total Pengeluaran (Kas)</div>
                                <div className="stat-value">{formatCurrency(totalPengeluaran)}</div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Ransum + Pengeluaran Lain</span>
                            </div>
                        </div>
                        <div className="stat-card blue">
                            <div className="stat-icon blue"><DollarSign size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Sisa Kas</div>
                                <div className="stat-value" style={{ color: totalKeuangan >= 0 ? 'var(--primary-600)' : 'var(--red-500)' }}>
                                    {formatCurrency(totalKeuangan)}
                                </div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Pemasukan − Pengeluaran</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid-2" style={{ marginBottom: 24 }}>
                        <div className="card">
                            <div className="card-header"><h3>📊 Arus Kas</h3></div>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={revenueData}>
                                        <defs>
                                            <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#f87171" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                        <Tooltip formatter={(v) => formatCurrency(v)} />
                                        <Legend />
                                        <Area type="monotone" dataKey="pendapatan" stroke="#10b981" strokeWidth={2} fill="url(#incGrad)" name="Pendapatan" />
                                        <Area type="monotone" dataKey="pengeluaran" stroke="#f87171" strokeWidth={2} fill="url(#expGrad)" name="Pengeluaran" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="card">
                            <div className="card-header"><h3>💰 Laba / Rugi per Bulan</h3></div>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={revenueData.map(r => ({ ...r, laba: r.pendapatan - r.pengeluaran }))}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                        <Tooltip formatter={(v) => formatCurrency(v)} />
                                        <Bar dataKey="laba" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Laba Bersih" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>📋 Jurnal Umum</h3>
                            <button className="btn btn-sm btn-secondary">Export</button>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No. Jurnal</th><th>Tanggal</th><th>Deskripsi</th>
                                    <th>Akun Debit</th><th>Akun Kredit</th><th>Jumlah</th>
                                </tr>
                            </thead>
                            <tbody>
                                {journalEntries.map(entry => (
                                    <tr key={entry.id}>
                                        <td style={{ fontWeight: 600 }}>{entry.id}</td>
                                        <td>{entry.tanggal}</td>
                                        <td>{entry.deskripsi}</td>
                                        <td><span className="badge badge-green">{entry.debit}</span></td>
                                        <td><span className="badge badge-red">{entry.kredit}</span></td>
                                        <td style={{ fontWeight: 700 }}>{formatCurrency(entry.jumlah)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {activeTab === 'excel' && (
                <div>
                    <style>{`
                        .excel-dashboard { font-family: 'Inter', 'Arial', sans-serif; }
                        .excel-panel { background: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; }
                        .excel-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
                        .excel-table th, .excel-table td { border: 1px solid #d1d5db; padding: 7px 10px; text-align: center; }
                        .excel-table th { color: white; font-weight: 600; }
                        .excel-table.green-theme th { background: #15803d; }
                        .excel-table.blue-theme th { background: #3b82f6; }
                        .excel-table.red-theme th { background: #b91c1c; }
                        .excel-table tfoot td { background: #eab308; color: black; font-weight: bold; }
                        .excel-table tbody tr:nth-child(even) { background: #f9fafb; }
                        .excel-table tbody tr:hover { background: #ecfdf5; }
                        .excel-table-title { display: flex; align-items: center; justify-content: space-between; }
                        .excel-add-btn {
                            display: inline-flex; align-items: center; gap: 4px;
                            background: white; color: #15803d; border: none; border-radius: 4px;
                            padding: 3px 8px; font-size: 11px; font-weight: 600; cursor: pointer;
                        }
                        .excel-add-btn:hover { background: #dcfce7; }
                        .excel-add-btn.blue { color: #2563eb; }
                        .excel-add-btn.blue:hover { background: #dbeafe; }
                        .excel-add-btn.red { color: #dc2626; }
                        .excel-add-btn.red:hover { background: #fef2f2; }
                        .excel-action-btn {
                            background: none; border: none; cursor: pointer; padding: 2px;
                            color: var(--gray-400); transition: color 0.15s;
                        }
                        .excel-action-btn:hover { color: var(--primary-600); }
                        .excel-action-btn.delete:hover { color: var(--red-500); }
                        .excel-saldo-btn {
                            background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px;
                            padding: 2px 8px; font-size: 11px; cursor: pointer; color: #b91c1c;
                        }
                        .excel-saldo-input {
                            width: 100px; font-size: 11px; padding: 2px 6px;
                            border: 1px solid #6b7280; border-radius: 3px; text-align: right;
                        }
                        .finance-modal-overlay {
                            position: fixed; inset: 0; background: rgba(0,0,0,0.4);
                            backdrop-filter: blur(4px); display: flex; align-items: center;
                            justify-content: center; z-index: 200; animation: fadeIn 0.2s ease;
                        }
                        .finance-modal {
                            background: white; border-radius: 14px; width: 90%; max-width: 480px;
                            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.25s ease;
                        }
                        .finance-modal-header {
                            display: flex; align-items: center; justify-content: space-between;
                            padding: 18px 24px; border-bottom: 1px solid #e5e7eb;
                        }
                        .finance-modal-header h3 { font-size: 1rem; font-weight: 600; }
                        .finance-modal-body { padding: 20px 24px; }
                        .finance-modal-footer {
                            display: flex; justify-content: flex-end; gap: 10px;
                            padding: 14px 24px; border-top: 1px solid #e5e7eb;
                        }
                        .fm-form-group { margin-bottom: 14px; }
                        .fm-form-group label { display: block; font-size: 0.82rem; font-weight: 600; color: #374151; margin-bottom: 4px; }
                        .fm-form-group input, .fm-form-group select {
                            width: 100%; padding: 8px 12px; font-size: 0.88rem;
                            border: 1.5px solid #e5e7eb; border-radius: 6px; outline: none;
                        }
                        .fm-form-group input:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.1); }
                        .supabase-badge {
                            display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px;
                            background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px;
                            font-size: 10px; color: #059669; font-weight: 600;
                        }
                        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                        .spin { animation: spin 1s linear infinite; }
                        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                    `}</style>

                    {loading ? (
                        <div style={{ padding: 60, textAlign: 'center', color: 'var(--gray-500)' }}>
                            <Loader size={28} className="spin" style={{ margin: '0 auto 12px' }} />
                            <p>Memuat data keuangan dari Supabase...</p>
                        </div>
                    ) : (
                        <>
                            <div style={{ marginBottom: 10, textAlign: 'right' }}>
                                <span className="supabase-badge">🟢 Terhubung ke Supabase</span>
                            </div>

                            <div className="excel-dashboard" style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(400px, 1.3fr) 320px', gap: '14px', alignItems: 'start', overflowX: 'auto', paddingBottom: '20px' }}>
                                {/* ========== RANSUM TABLE ========== */}
                                <div className="excel-panel">
                                    <table className="excel-table green-theme">
                                        <thead>
                                            <tr>
                                                <th colSpan="6" style={{ background: '#14532d', padding: '8px 10px' }}>
                                                    <div className="excel-table-title">
                                                        <span>RANSUM ⬇️ 📄</span>
                                                        <button className="excel-add-btn" onClick={openAddRansum}>
                                                            <Plus size={12} /> Tambah
                                                        </button>
                                                    </div>
                                                </th>
                                            </tr>
                                            <tr>
                                                <th>NO</th><th>TANGGAL</th><th>HENDY</th><th>HARGA</th><th>TOTAL</th>
                                                <th style={{ width: 50 }}>AKSI</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {ransumData.length === 0 && (
                                                <tr><td colSpan="6" style={{ color: '#9ca3af', fontStyle: 'italic', padding: 16 }}>Belum ada data.</td></tr>
                                            )}
                                            {ransumData.map((row, idx) => (
                                                <tr key={row.id}>
                                                    <td>{idx + 1}</td>
                                                    <td>{formatDateShort(row.tanggal)}</td>
                                                    <td>{row.hendy.toLocaleString('id-ID')}</td>
                                                    <td>{formatCurrency(row.harga)}</td>
                                                    <td style={{ fontWeight: 600 }}>{formatCurrency(row.hendy * row.harga)}</td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                                            <button className="excel-action-btn" onClick={() => openEditRansum(row)}><Edit2 size={13} /></button>
                                                            <button className="excel-action-btn delete" onClick={() => deleteRansum(row.id)}><Trash2 size={13} /></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <td colSpan="4" style={{ textAlign: 'center' }}>TOTAL</td>
                                                <td colSpan="2">{formatCurrency(totalRansum)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                {/* ========== JUAL BELI TABLE ========== */}
                                <div className="excel-panel">
                                    <table className="excel-table blue-theme">
                                        <thead>
                                            <tr>
                                                <th colSpan="7" style={{ background: '#1e3a8a', padding: '8px 10px' }}>
                                                    <div className="excel-table-title">
                                                        <span>JUAL BELI ⬇️ 📄</span>
                                                        <button className="excel-add-btn blue" onClick={openAddJualBeli}>
                                                            <Plus size={12} /> Tambah
                                                        </button>
                                                    </div>
                                                </th>
                                            </tr>
                                            <tr>
                                                <th>TANGGAL</th><th>NAMA</th><th>SIARAN</th><th>JUMLAH</th>
                                                <th>H. JUAL</th><th>TOTAL</th><th style={{ width: 50 }}>AKSI</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {jualBeliData.length === 0 && (
                                                <tr><td colSpan="7" style={{ color: '#9ca3af', fontStyle: 'italic', padding: 16 }}>Belum ada data.</td></tr>
                                            )}
                                            {jualBeliData.map((row) => (
                                                <tr key={row.id}>
                                                    <td>{formatDateShort(row.tanggal)}</td>
                                                    <td>{row.nama}</td>
                                                    <td>{formatCurrency(row.siaran)}</td>
                                                    <td>{row.jumlah.toLocaleString('id-ID')}</td>
                                                    <td>{formatCurrency(row.hJual || row.h_jual)}</td>
                                                    <td style={{ fontWeight: 600 }}>{formatCurrency(row.jumlah * (row.hJual || row.h_jual || 0))}</td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                                            <button className="excel-action-btn" onClick={() => openEditJualBeli(row)}><Edit2 size={13} /></button>
                                                            <button className="excel-action-btn delete" onClick={() => deleteJualBeli(row.id)}><Trash2 size={13} /></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <td colSpan="5" style={{ textAlign: 'center' }}>TOTAL</td>
                                                <td colSpan="2">{formatCurrency(totalJualBeli)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                {/* ========== SUMMARY PANEL ========== */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {/* PEMASUKAN */}
                                    <div className="excel-panel">
                                        <div style={{ padding: '8px 12px', background: '#ecfdf5', borderBottom: '1px solid #d1d5db', fontWeight: 700, fontSize: 13, textAlign: 'center', color: '#15803d' }}>
                                            💰 PEMASUKAN
                                        </div>
                                        <table className="excel-table green-theme">
                                            <thead>
                                                <tr><th colSpan="2" style={{ background: '#15803d', textAlign: 'left', padding: '6px 10px' }}>MASUK ⬇️</th></tr>
                                                <tr><th>NAMA</th><th>NOMINAL</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr>
                                                    <td style={{ fontWeight: 600 }}>SALDO</td>
                                                    <td>
                                                        {saldoEditing ? (
                                                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center' }}>
                                                                <input className="excel-saldo-input" type="number" value={saldoInput} onChange={e => setSaldoInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveSaldo()} autoFocus />
                                                                <button className="excel-action-btn" onClick={saveSaldo}><Save size={13} /></button>
                                                                <button className="excel-action-btn delete" onClick={() => setSaldoEditing(false)}><X size={13} /></button>
                                                            </div>
                                                        ) : (
                                                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
                                                                <span>{saldo > 0 ? formatCurrency(saldo) : '-'}</span>
                                                                <button className="excel-saldo-btn" onClick={startEditSaldo}>✏️</button>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td style={{ fontWeight: 600 }}>TELOR</td>
                                                    <td style={{ color: '#15803d', fontWeight: 600 }}>{formatCurrency(pemasukanTelor)}</td>
                                                </tr>
                                            </tbody>
                                            <tfoot>
                                                <tr>
                                                    <td style={{ textAlign: 'center' }}>TOTAL</td>
                                                    <td>{formatCurrency(totalPemasukan)}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                        <div style={{ fontSize: 10, color: '#6b7280', padding: '4px 10px', background: '#f9fafb', textAlign: 'center' }}>
                                            ← otomatis dari tabel Jual Beli
                                        </div>
                                    </div>

                                    {/* PENGELUARAN */}
                                    <div className="excel-panel">
                                        <div style={{ padding: '8px 12px', background: '#fef2f2', borderBottom: '1px solid #d1d5db', fontWeight: 700, fontSize: 13, textAlign: 'center', color: '#b91c1c' }}>
                                            📤 PENGELUARAN
                                        </div>
                                        <table className="excel-table red-theme">
                                            <thead>
                                                <tr>
                                                    <th colSpan="3" style={{ background: '#b91c1c', padding: '6px 10px' }}>
                                                        <div className="excel-table-title">
                                                            <span>KELUAR ⬇️</span>
                                                            <button className="excel-add-btn red" onClick={openAddPengeluaran}>
                                                                <Plus size={12} /> Tambah
                                                            </button>
                                                        </div>
                                                    </th>
                                                </tr>
                                                <tr><th>NAMA</th><th>NOMINAL</th><th style={{ width: 40 }}></th></tr>
                                            </thead>
                                            <tbody>
                                                <tr style={{ background: '#fef2f2' }}>
                                                    <td style={{ fontWeight: 600 }}>RANSUM</td>
                                                    <td style={{ color: '#b91c1c', fontWeight: 600 }}>{formatCurrency(totalRansum)}</td>
                                                    <td><span style={{ fontSize: 9, color: '#9ca3af' }}>auto</span></td>
                                                </tr>
                                                {pengeluaranLain.map(row => (
                                                    <tr key={row.id}>
                                                        <td style={{ fontWeight: 600 }}>{row.nama}</td>
                                                        <td>{formatCurrency(row.nominal)}</td>
                                                        <td>
                                                            <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                                                                <button className="excel-action-btn" onClick={() => openEditPengeluaran(row)}><Edit2 size={11} /></button>
                                                                <button className="excel-action-btn delete" onClick={() => deletePengeluaran(row.id)}><Trash2 size={11} /></button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot>
                                                <tr>
                                                    <td style={{ textAlign: 'center' }}>TOTAL</td>
                                                    <td colSpan="2">{formatCurrency(totalPengeluaran)}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                        <div style={{ fontSize: 10, color: '#6b7280', padding: '4px 10px', background: '#f9fafb', textAlign: 'center' }}>
                                            RANSUM ← otomatis dari tabel Ransum
                                        </div>
                                    </div>

                                    {/* KEUANGAN */}
                                    <div className="excel-panel" style={{ border: totalKeuangan >= 0 ? '2px solid #22c55e' : '2px solid #ef4444' }}>
                                        <div style={{ padding: '8px 12px', background: totalKeuangan >= 0 ? '#f0fdf4' : '#fef2f2', borderBottom: '1px solid #d1d5db', fontWeight: 700, fontSize: 13, textAlign: 'center', color: totalKeuangan >= 0 ? '#15803d' : '#b91c1c' }}>
                                            📊 KEUANGAN
                                        </div>
                                        <table className="excel-table red-theme">
                                            <thead>
                                                <tr><th colSpan="2" style={{ background: totalKeuangan >= 0 ? '#15803d' : '#b91c1c', textAlign: 'left', padding: '6px 10px' }}>UANG ⬇️</th></tr>
                                                <tr><th>NAMA</th><th>NOMINAL</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr>
                                                    <td style={{ fontWeight: 600, color: '#15803d' }}>MASUK</td>
                                                    <td style={{ fontWeight: 600, color: '#15803d' }}>{formatCurrency(totalPemasukan)}</td>
                                                </tr>
                                                <tr>
                                                    <td style={{ fontWeight: 600, color: '#b91c1c' }}>KELUAR</td>
                                                    <td style={{ fontWeight: 600, color: '#b91c1c' }}>{formatCurrency(totalPengeluaran)}</td>
                                                </tr>
                                            </tbody>
                                            <tfoot>
                                                <tr>
                                                    <td style={{ textAlign: 'center' }}>TOTAL</td>
                                                    <td style={{ color: totalKeuangan >= 0 ? '#15803d' : '#dc2626', fontWeight: 800, fontSize: 13 }}>
                                                        {formatCurrency(totalKeuangan)}
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                        <div style={{ fontSize: 10, color: '#6b7280', padding: '4px 10px', background: '#f9fafb', textAlign: 'center' }}>
                                            Semua angka otomatis dari Supabase
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ========== MODAL: RANSUM ========== */}
            {showRansumModal && (
                <div className="finance-modal-overlay" onClick={() => setShowRansumModal(false)}>
                    <div className="finance-modal" onClick={e => e.stopPropagation()}>
                        <div className="finance-modal-header">
                            <h3>{editingItem ? 'Edit Data Ransum' : 'Tambah Data Ransum'}</h3>
                            <button className="excel-action-btn" onClick={() => setShowRansumModal(false)}><X size={20} /></button>
                        </div>
                        <div className="finance-modal-body">
                            <div className="fm-form-group">
                                <label>Tanggal</label>
                                <input type="date" value={ransumForm.tanggal} onChange={e => setRansumForm(f => ({ ...f, tanggal: e.target.value }))} />
                            </div>
                            <div className="fm-form-group">
                                <label>Hendy (Jumlah)</label>
                                <input type="number" placeholder="Contoh: 463" value={ransumForm.hendy} onChange={e => setRansumForm(f => ({ ...f, hendy: e.target.value }))} />
                            </div>
                            <div className="fm-form-group">
                                <label>Harga (per unit)</label>
                                <input type="number" placeholder="Contoh: 7350" value={ransumForm.harga} onChange={e => setRansumForm(f => ({ ...f, harga: e.target.value }))} />
                            </div>
                            {ransumForm.hendy && ransumForm.harga && (
                                <div style={{ padding: '10px 14px', background: '#ecfdf5', borderRadius: 8, fontWeight: 600, textAlign: 'center', color: '#15803d' }}>
                                    Total: {formatCurrency((parseInt(ransumForm.hendy) || 0) * (parseInt(ransumForm.harga) || 0))}
                                </div>
                            )}
                        </div>
                        <div className="finance-modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowRansumModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={saveRansum} disabled={saving}>
                                {saving ? <Loader size={15} className="spin" /> : <Save size={15} />} {saving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ========== MODAL: JUAL BELI ========== */}
            {showJualBeliModal && (
                <div className="finance-modal-overlay" onClick={() => setShowJualBeliModal(false)}>
                    <div className="finance-modal" onClick={e => e.stopPropagation()}>
                        <div className="finance-modal-header">
                            <h3>{editingItem ? 'Edit Data Jual Beli' : 'Tambah Data Jual Beli'}</h3>
                            <button className="excel-action-btn" onClick={() => setShowJualBeliModal(false)}><X size={20} /></button>
                        </div>
                        <div className="finance-modal-body">
                            <div className="fm-form-group">
                                <label>Tanggal</label>
                                <input type="date" value={jualBeliForm.tanggal} onChange={e => setJualBeliForm(f => ({ ...f, tanggal: e.target.value }))} />
                            </div>
                            <div className="fm-form-group">
                                <label>Nama Pembeli</label>
                                <input type="text" placeholder="Contoh: Pur, Alex" value={jualBeliForm.nama} onChange={e => setJualBeliForm(f => ({ ...f, nama: e.target.value }))} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div className="fm-form-group">
                                    <label>Siaran (Harga Pasar)</label>
                                    <input type="number" placeholder="26300" value={jualBeliForm.siaran} onChange={e => setJualBeliForm(f => ({ ...f, siaran: e.target.value }))} />
                                </div>
                                <div className="fm-form-group">
                                    <label>Jumlah</label>
                                    <input type="number" placeholder="240" value={jualBeliForm.jumlah} onChange={e => setJualBeliForm(f => ({ ...f, jumlah: e.target.value }))} />
                                </div>
                            </div>
                            <div className="fm-form-group">
                                <label>Harga Jual (per butir)</label>
                                <input type="number" placeholder="25300" value={jualBeliForm.hJual} onChange={e => setJualBeliForm(f => ({ ...f, hJual: e.target.value }))} />
                            </div>
                            {jualBeliForm.jumlah && jualBeliForm.hJual && (
                                <div style={{ padding: '10px 14px', background: '#eff6ff', borderRadius: 8, fontWeight: 600, textAlign: 'center', color: '#2563eb' }}>
                                    Total: {formatCurrency((parseInt(jualBeliForm.jumlah) || 0) * (parseInt(jualBeliForm.hJual) || 0))}
                                </div>
                            )}
                        </div>
                        <div className="finance-modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowJualBeliModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={saveJualBeli} disabled={saving}>
                                {saving ? <Loader size={15} className="spin" /> : <Save size={15} />} {saving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ========== MODAL: PENGELUARAN LAIN ========== */}
            {showPengeluaranModal && (
                <div className="finance-modal-overlay" onClick={() => setShowPengeluaranModal(false)}>
                    <div className="finance-modal" onClick={e => e.stopPropagation()}>
                        <div className="finance-modal-header">
                            <h3>{editingItem ? 'Edit Pengeluaran' : 'Tambah Pengeluaran Lain'}</h3>
                            <button className="excel-action-btn" onClick={() => setShowPengeluaranModal(false)}><X size={20} /></button>
                        </div>
                        <div className="finance-modal-body">
                            <div className="fm-form-group">
                                <label>Nama Pengeluaran</label>
                                <input type="text" placeholder="Contoh: PPN, Listrik, Gaji" value={pengeluaranForm.nama} onChange={e => setPengeluaranForm(f => ({ ...f, nama: e.target.value }))} />
                            </div>
                            <div className="fm-form-group">
                                <label>Nominal (Rp)</label>
                                <input type="number" placeholder="10000000" value={pengeluaranForm.nominal} onChange={e => setPengeluaranForm(f => ({ ...f, nominal: e.target.value }))} />
                            </div>
                        </div>
                        <div className="finance-modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowPengeluaranModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={savePengeluaran} disabled={saving}>
                                {saving ? <Loader size={15} className="spin" /> : <Save size={15} />} {saving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
