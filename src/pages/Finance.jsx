import { useState, useMemo, useEffect, useCallback } from 'react';
import {
    DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
    Plus, Trash2, Save, X, Edit2, RefreshCw, Loader, Wallet, CreditCard, PiggyBank
} from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function getMonthName(monthIdx) {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][monthIdx];
}

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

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
            setJualBeliData((jualBeliRes.data || []).map(r => ({ ...r, hJual: r.h_jual })));
            setPengeluaranLain(pengeluaranRes.data || []);
            setSaldo(settingsRes.data ? parseInt(settingsRes.data.value) || 0 : 0);
        } catch (err) {
            console.error('Error fetching finance data:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAllData(); }, [fetchAllData]);

    // ===== AUTO-CALCULATED VALUES =====
    const totalRansum = useMemo(() => ransumData.reduce((s, r) => s + (r.hendy * r.harga), 0), [ransumData]);
    const totalJualBeli = useMemo(() => jualBeliData.reduce((s, r) => s + (r.jumlah * (r.hJual || r.h_jual || 0)), 0), [jualBeliData]);
    const totalPengeluaranLain = useMemo(() => pengeluaranLain.reduce((s, r) => s + r.nominal, 0), [pengeluaranLain]);

    const pemasukanTelor = totalJualBeli;
    const totalPemasukan = saldo + pemasukanTelor;
    const totalPengeluaran = totalRansum + totalPengeluaranLain;
    const totalKeuangan = totalPemasukan - totalPengeluaran;
    const marginPersen = totalPemasukan > 0 ? ((totalKeuangan / totalPemasukan) * 100).toFixed(1) : 0;

    // ===== CHART DATA - built from real data =====
    const arusKasChart = useMemo(() => {
        const monthMap = {};
        jualBeliData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pemasukan: 0, pengeluaran: 0 };
            monthMap[key].pemasukan += r.jumlah * (r.hJual || r.h_jual || 0);
        });
        ransumData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pemasukan: 0, pengeluaran: 0 };
            monthMap[key].pengeluaran += r.hendy * r.harga;
        });
        pengeluaranLain.forEach(r => {
            const keys = Object.keys(monthMap);
            if (keys.length > 0) {
                const lastKey = keys[keys.length - 1];
                monthMap[lastKey].pengeluaran += r.nominal;
            }
        });
        return Object.values(monthMap);
    }, [jualBeliData, ransumData, pengeluaranLain]);

    const penjualanPerNamaChart = useMemo(() => {
        const nameMap = {};
        jualBeliData.forEach(r => {
            if (!nameMap[r.nama]) nameMap[r.nama] = 0;
            nameMap[r.nama] += r.jumlah * (r.hJual || r.h_jual || 0);
        });
        return Object.entries(nameMap).map(([name, value]) => ({ name, value }));
    }, [jualBeliData]);

    const ransumHarianChart = useMemo(() => {
        return ransumData.slice(-14).map(r => ({
            tanggal: formatDateShort(r.tanggal),
            total: r.hendy * r.harga,
        }));
    }, [ransumData]);

    // Recent transactions (combined from both tables, sorted by date)
    const recentTransactions = useMemo(() => {
        const items = [];
        jualBeliData.slice(-5).forEach(r => {
            items.push({
                id: 'jb-' + r.id,
                deskripsi: `Jual telur ke ${r.nama}`,
                tanggal: formatDateShort(r.tanggal),
                jumlah: r.jumlah * (r.hJual || r.h_jual || 0),
                tipe: 'masuk',
                sortDate: r.tanggal,
            });
        });
        ransumData.slice(-5).forEach(r => {
            items.push({
                id: 'rs-' + r.id,
                deskripsi: `Pembelian ransum (${r.hendy} unit)`,
                tanggal: formatDateShort(r.tanggal),
                jumlah: r.hendy * r.harga,
                tipe: 'keluar',
                sortDate: r.tanggal,
            });
        });
        return items.sort((a, b) => b.sortDate.localeCompare(a.sortDate)).slice(0, 8);
    }, [jualBeliData, ransumData]);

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
            const payload = { tanggal: ransumForm.tanggal, hendy: parseInt(ransumForm.hendy) || 0, harga: parseInt(ransumForm.harga) || 0 };
            if (editingItem) {
                const { error } = await supabase.from('finance_ransum').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_ransum').insert([payload]);
                if (error) throw error;
            }
            setShowRansumModal(false);
            await fetchAllData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };
    const deleteRansum = async (id) => {
        if (!confirm('Hapus data ransum ini?')) return;
        try { await supabase.from('finance_ransum').delete().eq('id', id); await fetchAllData(); } catch (err) { console.error(err); }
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
            const payload = { tanggal: jualBeliForm.tanggal, nama: jualBeliForm.nama, siaran: parseInt(jualBeliForm.siaran) || 0, jumlah: parseInt(jualBeliForm.jumlah) || 0, h_jual: parseInt(jualBeliForm.hJual) || 0 };
            if (editingItem) {
                const { error } = await supabase.from('finance_jual_beli').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_jual_beli').insert([payload]);
                if (error) throw error;
            }
            setShowJualBeliModal(false);
            await fetchAllData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };
    const deleteJualBeli = async (id) => {
        if (!confirm('Hapus data jual beli ini?')) return;
        try { await supabase.from('finance_jual_beli').delete().eq('id', id); await fetchAllData(); } catch (err) { console.error(err); }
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
            const payload = { nama: pengeluaranForm.nama, nominal: parseInt(pengeluaranForm.nominal) || 0 };
            if (editingItem) {
                const { error } = await supabase.from('finance_pengeluaran_lain').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('finance_pengeluaran_lain').insert([payload]);
                if (error) throw error;
            }
            setShowPengeluaranModal(false);
            await fetchAllData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };
    const deletePengeluaran = async (id) => {
        if (!confirm('Hapus data pengeluaran ini?')) return;
        try { await supabase.from('finance_pengeluaran_lain').delete().eq('id', id); await fetchAllData(); } catch (err) { console.error(err); }
    };

    // ===== SALDO =====
    const startEditSaldo = () => { setSaldoInput(String(saldo)); setSaldoEditing(true); };
    const saveSaldo = async () => {
        if (!supabase) return;
        try {
            const val = parseInt(saldoInput) || 0;
            await supabase.from('finance_settings').upsert({ key: 'saldo', value: String(val) }, { onConflict: 'key' });
            setSaldo(val);
            setSaldoEditing(false);
        } catch (err) { console.error(err); }
    };

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <Loader size={32} className="spin" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data keuangan...</p>
            </div>
        );
    }

    return (
        <div>
            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spin { animation: spin 1s linear infinite; }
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
                .excel-add-btn { display: inline-flex; align-items: center; gap: 4px; background: white; color: #15803d; border: none; border-radius: 4px; padding: 3px 8px; font-size: 11px; font-weight: 600; cursor: pointer; }
                .excel-add-btn:hover { background: #dcfce7; }
                .excel-add-btn.blue { color: #2563eb; } .excel-add-btn.blue:hover { background: #dbeafe; }
                .excel-add-btn.red { color: #dc2626; } .excel-add-btn.red:hover { background: #fef2f2; }
                .excel-action-btn { background: none; border: none; cursor: pointer; padding: 2px; color: var(--gray-400); transition: color 0.15s; }
                .excel-action-btn:hover { color: var(--primary-600); }
                .excel-action-btn.delete:hover { color: var(--red-500); }
                .excel-saldo-btn { background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; padding: 2px 8px; font-size: 11px; cursor: pointer; color: #b91c1c; }
                .excel-saldo-input { width: 100px; font-size: 11px; padding: 2px 6px; border: 1px solid #6b7280; border-radius: 3px; text-align: right; }
                .finance-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 200; animation: fadeIn 0.2s ease; }
                .finance-modal { background: white; border-radius: 14px; width: 90%; max-width: 480px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.25s ease; }
                .finance-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 24px; border-bottom: 1px solid #e5e7eb; }
                .finance-modal-header h3 { font-size: 1rem; font-weight: 600; }
                .finance-modal-body { padding: 20px 24px; }
                .finance-modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 24px; border-top: 1px solid #e5e7eb; }
                .fm-form-group { margin-bottom: 14px; }
                .fm-form-group label { display: block; font-size: 0.82rem; font-weight: 600; color: #374151; margin-bottom: 4px; }
                .fm-form-group input, .fm-form-group select { width: 100%; padding: 8px 12px; font-size: 0.88rem; border: 1.5px solid #e5e7eb; border-radius: 6px; outline: none; }
                .fm-form-group input:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.1); }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>

            {/* ===== PAGE HEADER ===== */}
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Keuangan</h2>
                        <p>Ringkasan keuangan dan pembukuan harian peternakan.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary" onClick={fetchAllData}>
                            <RefreshCw size={15} /> Refresh
                        </button>
                        <button className="btn btn-primary" onClick={openAddJualBeli}>
                            <Plus size={16} /> Catat Penjualan
                        </button>
                    </div>
                </div>
            </div>

            {/* ===== STAT CARDS ===== */}
            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pemasukan</div>
                        <div className="stat-value">{formatCurrency(totalPemasukan)}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> Saldo + Telur</span>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><TrendingDown size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pengeluaran</div>
                        <div className="stat-value">{formatCurrency(totalPengeluaran)}</div>
                        <span className="stat-change down"><ArrowDownRight size={13} /> Ransum + Lain</span>
                    </div>
                </div>
                <div className={`stat-card ${totalKeuangan >= 0 ? 'blue' : 'red'}`}>
                    <div className={`stat-icon ${totalKeuangan >= 0 ? 'blue' : 'red'}`}><Wallet size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Sisa Kas</div>
                        <div className="stat-value">{formatCurrency(totalKeuangan)}</div>
                        <span className={`stat-change ${totalKeuangan >= 0 ? 'up' : 'down'}`}>
                            {totalKeuangan >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} Margin {marginPersen}%
                        </span>
                    </div>
                </div>
                <div className="stat-card purple">
                    <div className="stat-icon purple"><CreditCard size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Transaksi Tercatat</div>
                        <div className="stat-value">{ransumData.length + jualBeliData.length}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> Ransum + Jual Beli</span>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><PiggyBank size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Ransum</div>
                        <div className="stat-value">{formatCurrency(totalRansum)}</div>
                        <span className="stat-change down"><ArrowDownRight size={13} /> {ransumData.length} transaksi</span>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Jual Beli</div>
                        <div className="stat-value">{formatCurrency(totalJualBeli)}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> {jualBeliData.length} transaksi</span>
                    </div>
                </div>
            </div>

            {/* ===== CHARTS ===== */}
            <div className="grid-2" style={{ marginBottom: 24 }}>
                <div className="card">
                    <div className="card-header">
                        <h3>📊 Arus Kas Bulanan</h3>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            {arusKasChart.length > 0 ? (
                                <AreaChart data={arusKasChart}>
                                    <defs>
                                        <linearGradient id="finIncGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="finExpGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#f87171" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`} />
                                    <Tooltip formatter={(v) => formatCurrency(v)} />
                                    <Legend />
                                    <Area type="monotone" dataKey="pemasukan" stroke="#10b981" strokeWidth={2} fill="url(#finIncGrad)" name="Pemasukan" />
                                    <Area type="monotone" dataKey="pengeluaran" stroke="#f87171" strokeWidth={2} fill="url(#finExpGrad)" name="Pengeluaran" />
                                </AreaChart>
                            ) : (
                                <BarChart data={[{ bulan: '-', pemasukan: 0, pengeluaran: 0 }]}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} />
                                    <Bar dataKey="pemasukan" fill="#10b981" name="Pemasukan" />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>🥧 Penjualan per Pembeli</h3>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            {penjualanPerNamaChart.length > 0 ? (
                                <PieChart>
                                    <Pie data={penjualanPerNamaChart} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                        {penjualanPerNamaChart.map((_, idx) => (
                                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(v) => formatCurrency(v)} />
                                    <Legend />
                                </PieChart>
                            ) : (
                                <BarChart data={[{ name: '-', value: 0 }]}>
                                    <XAxis dataKey="name" /><YAxis />
                                    <Bar dataKey="value" fill="#3b82f6" />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-header">
                    <h3>📈 Pengeluaran Ransum Harian</h3>
                </div>
                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ransumHarianChart}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="tanggal" fontSize={10} angle={-30} textAnchor="end" height={50} />
                            <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}jt`} />
                            <Tooltip formatter={(v) => formatCurrency(v)} />
                            <Bar dataKey="total" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Biaya Ransum" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* ===== TRANSACTIONS + SUMMARY ===== */}
            <div className="grid-2" style={{ marginBottom: 24 }}>
                <div className="card">
                    <div className="card-header">
                        <h3>💰 Transaksi Terbaru</h3>
                        <button className="btn btn-sm btn-secondary" onClick={() => setActiveTab('ransum')}>Lihat Semua</button>
                    </div>
                    <div>
                        {recentTransactions.length === 0 && (
                            <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada transaksi.</div>
                        )}
                        {recentTransactions.map((tx) => (
                            <div key={tx.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--gray-100)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: tx.tipe === 'masuk' ? 'var(--primary-50)' : '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {tx.tipe === 'masuk' ? <ArrowUpRight size={16} color="var(--primary-600)" /> : <ArrowDownRight size={16} color="var(--red-500)" />}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>{tx.deskripsi}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{tx.tanggal}</div>
                                    </div>
                                </div>
                                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: tx.tipe === 'masuk' ? 'var(--primary-600)' : 'var(--red-500)' }}>
                                    {tx.tipe === 'masuk' ? '+' : '-'}{formatCurrency(tx.jumlah)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Summary Card */}
                <div className="card">
                    <div className="card-header">
                        <h3>📋 Ringkasan Keuangan</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#ecfdf5', borderRadius: 8 }}>
                            <span style={{ fontWeight: 600, color: '#15803d' }}>Saldo Awal</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                {saldoEditing ? (
                                    <>
                                        <input className="excel-saldo-input" type="number" value={saldoInput} onChange={e => setSaldoInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveSaldo()} autoFocus />
                                        <button className="excel-action-btn" onClick={saveSaldo}><Save size={14} /></button>
                                        <button className="excel-action-btn delete" onClick={() => setSaldoEditing(false)}><X size={14} /></button>
                                    </>
                                ) : (
                                    <>
                                        <span style={{ fontWeight: 700, color: '#15803d' }}>{saldo > 0 ? formatCurrency(saldo) : 'Rp 0'}</span>
                                        <button className="excel-saldo-btn" onClick={startEditSaldo}>✏️</button>
                                    </>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#ecfdf5', borderRadius: 8 }}>
                            <span style={{ fontWeight: 500 }}>Penjualan Telur</span>
                            <span style={{ fontWeight: 700, color: '#15803d' }}>+ {formatCurrency(pemasukanTelor)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#fef2f2', borderRadius: 8 }}>
                            <span style={{ fontWeight: 500 }}>Biaya Ransum</span>
                            <span style={{ fontWeight: 700, color: '#b91c1c' }}>- {formatCurrency(totalRansum)}</span>
                        </div>
                        {pengeluaranLain.map(p => (
                            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#fef2f2', borderRadius: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontWeight: 500 }}>{p.nama}</span>
                                    <div style={{ display: 'flex', gap: 2 }}>
                                        <button className="excel-action-btn" onClick={() => openEditPengeluaran(p)}><Edit2 size={12} /></button>
                                        <button className="excel-action-btn delete" onClick={() => deletePengeluaran(p.id)}><Trash2 size={12} /></button>
                                    </div>
                                </div>
                                <span style={{ fontWeight: 700, color: '#b91c1c' }}>- {formatCurrency(p.nominal)}</span>
                            </div>
                        ))}
                        <button className="btn btn-sm btn-secondary" onClick={openAddPengeluaran} style={{ alignSelf: 'flex-start' }}><Plus size={14} /> Tambah Pengeluaran</button>
                        <div style={{ borderTop: '2px solid var(--gray-200)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '1rem' }}>TOTAL SISA KAS</span>
                            <span style={{ fontWeight: 800, fontSize: '1.15rem', color: totalKeuangan >= 0 ? '#15803d' : '#dc2626' }}>
                                {formatCurrency(totalKeuangan)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ===== TABS for data tables ===== */}
            <div className="tabs" style={{ marginBottom: 0 }}>
                <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Tabel Ransum</button>
                <button className={`tab-btn ${activeTab === 'jualbeli' ? 'active' : ''}`} onClick={() => setActiveTab('jualbeli')}>Tabel Jual Beli</button>
            </div>

            {/* ===== RANSUM TABLE ===== */}
            {activeTab !== 'jualbeli' && (
                <div className="data-table-card">
                    <div className="data-table-header">
                        <h3>🟢 Data Ransum Harian</h3>
                        <button className="btn btn-sm btn-primary" onClick={openAddRansum}><Plus size={14} /> Tambah</button>
                    </div>
                    {ransumData.length === 0 ? (
                        <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data ransum.</div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No</th><th>Tanggal</th><th>Hendy</th><th>Harga</th><th>Total</th><th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ransumData.map((row, idx) => (
                                    <tr key={row.id}>
                                        <td>{idx + 1}</td>
                                        <td>{formatDateShort(row.tanggal)}</td>
                                        <td>{row.hendy.toLocaleString('id-ID')}</td>
                                        <td>{formatCurrency(row.harga)}</td>
                                        <td style={{ fontWeight: 600 }}>{formatCurrency(row.hendy * row.harga)}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-sm btn-secondary" onClick={() => openEditRansum(row)}><Edit2 size={14} /></button>
                                                <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => deleteRansum(row.id)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan="4" style={{ textAlign: 'right', fontWeight: 700 }}>TOTAL</td>
                                    <td style={{ fontWeight: 700 }}>{formatCurrency(totalRansum)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </div>
            )}

            {/* ===== JUAL BELI TABLE ===== */}
            {activeTab === 'jualbeli' && (
                <div className="data-table-card">
                    <div className="data-table-header">
                        <h3>🔵 Data Jual Beli Telur</h3>
                        <button className="btn btn-sm btn-primary" onClick={openAddJualBeli}><Plus size={14} /> Tambah</button>
                    </div>
                    {jualBeliData.length === 0 ? (
                        <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data jual beli.</div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Tanggal</th><th>Nama</th><th>Siaran</th><th>Jumlah</th><th>H. Jual</th><th>Total</th><th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {jualBeliData.map((row) => (
                                    <tr key={row.id}>
                                        <td>{formatDateShort(row.tanggal)}</td>
                                        <td style={{ fontWeight: 600 }}>{row.nama}</td>
                                        <td>{formatCurrency(row.siaran)}</td>
                                        <td>{row.jumlah.toLocaleString('id-ID')}</td>
                                        <td>{formatCurrency(row.hJual || row.h_jual)}</td>
                                        <td style={{ fontWeight: 600 }}>{formatCurrency(row.jumlah * (row.hJual || row.h_jual || 0))}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-sm btn-secondary" onClick={() => openEditJualBeli(row)}><Edit2 size={14} /></button>
                                                <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => deleteJualBeli(row.id)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan="5" style={{ textAlign: 'right', fontWeight: 700 }}>TOTAL</td>
                                    <td style={{ fontWeight: 700 }}>{formatCurrency(totalJualBeli)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </div>
            )}

            {/* ========== MODALS ========== */}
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
