import { useState, useMemo, useEffect, useCallback } from 'react';
import {
    Plus, Trash2, Save, X, Edit2, RefreshCw,
    DollarSign, TrendingDown, Calendar, Search,
    ChevronLeft, ChevronRight, ArrowDownRight, Receipt,
    ExternalLink, Wheat
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];


const PIE_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function getTodayStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function Pengeluaran() {
    // ===== STATE =====
    const [pengeluaranData, setPengeluaranData] = useState([]);
    const [ransumData, setRansumData] = useState([]);
    const [produksiData, setProduksiData] = useState([]);
    const [kandangList, setKandangList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [tahun, setTahun] = useState(new Date().getFullYear());
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('pengeluaran'); // 'pengeluaran' | 'ransum'
    const [activeRansumKandangId, setActiveRansumKandangId] = useState('all');

    // Modal Pengeluaran
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState({
        tanggal: getTodayStr(), nama: '', jumlah: '', biaya: '', keterangan: ''
    });

    // Modal Ransum
    const [showRansumModal, setShowRansumModal] = useState(false);
    const [editingRansum, setEditingRansum] = useState(null);
    const [ransumForm, setRansumForm] = useState({
        tanggal: getTodayStr(), harga: ''
    });

    // ===== FETCH =====
    const fetchData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [pengeluaranRes, ransumRes, produksiRes, kandangRes] = await Promise.all([
                supabase.from('pengeluaran').select('*').order('tanggal', { ascending: false }),
                supabase.from('finance_ransum').select('*').order('tanggal', { ascending: false }),
                supabase.from('produksi_harian').select('tanggal, pakan, kandang_id'),
<<<<<<< HEAD
                supabase.from('kandang').select('id, nama, is_active').order('id')
=======
                supabase.from('kandang').select('id, nama').eq('is_active', true).order('id')
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
            ]);
            setPengeluaranData(pengeluaranRes.data || []);
            setRansumData(ransumRes.data || []);
            setProduksiData(produksiRes.data || []);
            setKandangList(kandangRes.data || []);
        } catch (err) {
            console.error('Error fetching:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ===== FILTERED DATA =====
    const filteredPengeluaran = useMemo(() => {
        return pengeluaranData.filter(row => {
            const d = new Date(row.tanggal + 'T00:00:00');
            const matchMonth = d.getMonth() === bulan && d.getFullYear() === tahun;
            const matchSearch = searchQuery === '' ||
                row.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (row.keterangan && row.keterangan.toLowerCase().includes(searchQuery.toLowerCase()));
            return matchMonth && matchSearch;
        });
    }, [pengeluaranData, bulan, searchQuery]);

    // ===== COMBINE RANSUM DATA (per kandang per tanggal) =====
    const kandangMap = useMemo(() => {
        const m = {};
<<<<<<< HEAD
        kandangList.forEach(k => { 
            m[k.id] = { nama: k.nama, is_active: k.is_active }; 
        });
=======
        kandangList.forEach(k => { m[k.id] = k.nama; });
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
        return m;
    }, [kandangList]);

    const combinedRansumData = useMemo(() => {
        const map = {};
        produksiData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            const kid = r.kandang_id;
<<<<<<< HEAD
            if (!t || !kid) return;
            const key = `${kid}_${t}`;
            if (!map[key]) {
                const kData = kandangMap[kid] || { nama: `Kandang ${kid}`, is_active: false };
                map[key] = { id: key, tanggal: t, kandang_id: kid, kandang_nama: kData.nama + (!kData.is_active ? ' (Nonaktif)' : ''), pakan_kg: 0, harga: 0, finance_id: null, is_active: kData.is_active };
            }
=======
            if (!t || !kid || !kandangMap[kid]) return; // skip orphaned kandang
            const key = `${kid}_${t}`;
            if (!map[key]) map[key] = { id: key, tanggal: t, kandang_id: kid, kandang_nama: kandangMap[kid], pakan_kg: 0, harga: 0, finance_id: null };
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
            map[key].pakan_kg += (parseFloat(r.pakan) || 0);
        });
        ransumData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            const kid = r.kandang_id;
<<<<<<< HEAD
            if (!t || !kid) return;
            const key = `${kid}_${t}`;
            if (!map[key]) {
                const kData = kandangMap[kid] || { nama: `Kandang ${kid}`, is_active: false };
                map[key] = { id: key, tanggal: t, kandang_id: kid, kandang_nama: kData.nama + (!kData.is_active ? ' (Nonaktif)' : ''), pakan_kg: 0, harga: 0, finance_id: null, is_active: kData.is_active };
            }
            map[key].harga = (r.harga || 0);
            map[key].finance_id = r.id;
        });
        return Object.values(map)
            .filter(row => row.is_active !== false) // Menyembunyikan kandang nonaktif sesuai permintaan
            .sort((a, b) => {
                const cmp = b.tanggal.localeCompare(a.tanggal);
                return cmp !== 0 ? cmp : (a.kandang_nama || '').localeCompare(b.kandang_nama || '');
            });
=======
            if (!t || !kid || !kandangMap[kid]) return; // skip orphaned kandang
            const key = `${kid}_${t}`;
            if (!map[key]) map[key] = { id: key, tanggal: t, kandang_id: kid, kandang_nama: kandangMap[kid], pakan_kg: 0, harga: 0, finance_id: null };
            map[key].harga = (r.harga || 0);
            map[key].finance_id = r.id;
        });
        return Object.values(map).sort((a, b) => {
            const cmp = b.tanggal.localeCompare(a.tanggal);
            return cmp !== 0 ? cmp : (a.kandang_nama || '').localeCompare(b.kandang_nama || '');
        });
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
    }, [produksiData, ransumData, kandangMap]);

    const filteredRansum = useMemo(() => {
        return combinedRansumData.filter(row => {
            const d = new Date(row.tanggal + 'T00:00:00');
            const matchMonth = d.getMonth() === bulan && d.getFullYear() === tahun && (row.pakan_kg > 0 || row.finance_id);
            const matchKandang = activeRansumKandangId === 'all' || row.kandang_id == activeRansumKandangId;
            return matchMonth && matchKandang;
        });
    }, [combinedRansumData, bulan, activeRansumKandangId]);

    const sortedPengeluaran = useMemo(() => [...filteredPengeluaran].sort((a, b) => b.tanggal.localeCompare(a.tanggal)), [filteredPengeluaran]);
    const sortedRansum = useMemo(() => [...filteredRansum], [filteredRansum]); // already sorted
<<<<<<< HEAD
    
    // UI kandang tabs only active
    const activeKandangList = useMemo(() => kandangList.filter(k => k.is_active), [kandangList]);
=======
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177

    // ===== TOTALS =====
    const totalPengeluaranBulan = useMemo(() => filteredPengeluaran.reduce((s, r) => s + (r.jumlah * r.biaya), 0), [filteredPengeluaran]);
    const totalRansumBulan = useMemo(() => filteredRansum.reduce((s, r) => s + (r.pakan_kg * r.harga), 0), [filteredRansum]);
    const grandTotalBulan = totalPengeluaranBulan + totalRansumBulan;

    const totalPengeluaranTahun = useMemo(() => {
        const pTotal = pengeluaranData
            .filter(r => new Date(r.tanggal + 'T00:00:00').getFullYear() === tahun)
            .reduce((s, r) => s + (r.jumlah * r.biaya), 0);
        const rTotal = combinedRansumData
            .filter(r => new Date(r.tanggal + 'T00:00:00').getFullYear() === tahun)
            .reduce((s, r) => s + (r.pakan_kg * r.harga), 0);
        return pTotal + rTotal;
    }, [pengeluaranData, combinedRansumData, tahun]);

    const totalTransaksi = filteredPengeluaran.length + filteredRansum.length;
    const avgPerTransaksi = totalTransaksi > 0 ? Math.round(grandTotalBulan / totalTransaksi) : 0;

    // ===== CHARTS =====
    const monthlyChart = useMemo(() => {
        return Array.from({ length: 12 }, (_, m) => {
            const pRows = pengeluaranData.filter(r => {
                const d = new Date(r.tanggal + 'T00:00:00');
                return d.getMonth() === m && d.getFullYear() === tahun;
            });
            const rRows = combinedRansumData.filter(r => {
                const d = new Date(r.tanggal + 'T00:00:00');
                return d.getMonth() === m && d.getFullYear() === tahun;
            });
            return {
                bulan: BULAN_SHORT[m],
                pengeluaran: pRows.reduce((s, r) => s + (r.jumlah * r.biaya), 0),
                ransum: rRows.reduce((s, r) => s + (r.pakan_kg * r.harga), 0),
            };
        });
    }, [pengeluaranData, combinedRansumData, tahun]);

    const categoryChart = useMemo(() => {
        const catMap = {};
        filteredPengeluaran.forEach(r => {
            const key = r.nama;
            if (!catMap[key]) catMap[key] = 0;
            catMap[key] += r.jumlah * r.biaya;
        });
        if (totalRansumBulan > 0) {
            catMap['Ransum / Pakan'] = (catMap['Ransum / Pakan'] || 0) + totalRansumBulan;
        }
        return Object.entries(catMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }, [filteredPengeluaran, totalRansumBulan]);

    // ===== PENGELUARAN CRUD =====
    const openAdd = () => {
        setEditingItem(null);
        setForm({ tanggal: getTodayStr(), nama: '', jumlah: '', biaya: '', keterangan: '' });
        setShowModal(true);
    };
    const openEdit = (row) => {
        setEditingItem(row);
        setForm({ tanggal: row.tanggal, nama: row.nama, jumlah: String(row.jumlah), biaya: String(row.biaya), keterangan: row.keterangan || '' });
        setShowModal(true);
    };
    const saveItem = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!form.nama.trim()) return alert('Nama pengeluaran wajib diisi.');
        if (!form.biaya) return alert('Biaya wajib diisi.');
        setSaving(true);
        try {
            const payload = { tanggal: form.tanggal, nama: form.nama.trim(), jumlah: parseInt(form.jumlah) || 1, biaya: parseInt(form.biaya) || 0, keterangan: form.keterangan.trim() };
            if (editingItem) {
                const { error } = await supabase.from('pengeluaran').update(payload).eq('id', editingItem.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('pengeluaran').insert([payload]);
                if (error) throw error;
            }
            setShowModal(false);
            await fetchData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };
    const deleteItem = async (id) => {
        if (!confirm('Hapus data pengeluaran ini?')) return;
        try { await supabase.from('pengeluaran').delete().eq('id', id); await fetchData(); } catch (err) { console.error(err); }
    };

    // ===== RANSUM CRUD =====
    const openAddRansum = () => {
        setEditingRansum(null);
        setRansumForm({ tanggal: getTodayStr(), harga: '' });
        setShowRansumModal(true);
    };
    const openEditRansum = (row) => {
        setEditingRansum(row);
        setRansumForm({ tanggal: row.tanggal, harga: String(row.harga) });
        setShowRansumModal(true);
    };
    const saveRansum = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!ransumForm.harga) return alert('Harga ransum wajib diisi.');
        if (!editingRansum) return alert('Pilih data ransum dari tabel untuk mengatur harga.');
        
        const applyAll = document.getElementById('apply-all')?.checked;
        
        if (applyAll) {
            // Apply price to all kandang on this date
            await setHargaAllKandang(ransumForm.tanggal, ransumForm.harga);
            setShowRansumModal(false);
            return;
        }
        
        setSaving(true);
        try {
            const payload = { 
                tanggal: ransumForm.tanggal, 
                harga: parseInt(ransumForm.harga) || 0, 
                hendy: 0,
                kandang_id: editingRansum.kandang_id 
            };
            
            if (editingRansum.finance_id) {
                const { error } = await supabase.from('finance_ransum').update(payload).eq('id', editingRansum.finance_id);
                if (error) throw error;
            } else {
                const existing = ransumData.find(r => r.tanggal === ransumForm.tanggal && r.kandang_id === editingRansum.kandang_id);
                if (existing) {
                    const { error } = await supabase.from('finance_ransum').update(payload).eq('id', existing.id);
                    if (error) throw error;
                } else {
                    const { error } = await supabase.from('finance_ransum').insert([payload]);
                    if (error) throw error;
                }
            }
            setShowRansumModal(false);
            await fetchData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };

    // Set harga untuk semua kandang di tanggal tertentu sekaligus
    const setHargaAllKandang = async (tanggal, harga) => {
        if (!supabase) return;
        setSaving(true);
        try {
            const rowsSameTanggal = combinedRansumData.filter(r => r.tanggal === tanggal && r.pakan_kg > 0);
            for (const row of rowsSameTanggal) {
                const payload = { tanggal, harga: parseInt(harga) || 0, hendy: 0, kandang_id: row.kandang_id };
                if (row.finance_id) {
                    await supabase.from('finance_ransum').update(payload).eq('id', row.finance_id);
                } else {
                    const existing = ransumData.find(r => r.tanggal === tanggal && r.kandang_id === row.kandang_id);
                    if (existing) {
                        await supabase.from('finance_ransum').update(payload).eq('id', existing.id);
                    } else {
                        await supabase.from('finance_ransum').insert([payload]);
                    }
                }
            }
            await fetchData();
        } catch (err) { alert('Gagal menyimpan: ' + err.message); } finally { setSaving(false); }
    };
    
    // Total used exclusively inside rendering of modal 
    const ransumFormTotalPreview = editingRansum ? (editingRansum.pakan_kg * (parseInt(ransumForm.harga) || 0)) : 0;

    const formTotal = (parseInt(form.jumlah) || 0) * (parseInt(form.biaya) || 0);

    // ===== RENDER =====
    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <RefreshCw size={28} className="spin-icon" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data pengeluaran...</p>
            </div>
        );
    }

    return (
        <div className="pengeluaran-page">
            {/* Header */}
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>💸 Pengeluaran Operasional</h2>
                        <p>Catat dan kelola semua pengeluaran & biaya ransum peternakan</p>
                    </div>
                    <div className="page-header-actions">
                        <button className="btn btn-secondary" onClick={fetchData}>
                            <RefreshCw size={15} /> Refresh
                        </button>
                        {activeTab === 'pengeluaran' ? (
                            <button className="btn btn-primary" onClick={openAdd}>
                                <Plus size={16} /> Catat Pengeluaran
                            </button>
                        ) : (
                            <button className="btn btn-primary" onClick={openAddRansum}>
                                <Plus size={16} /> Catat Ransum
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Month Nav */}
            <div className="produksi-month-nav">
                <button className="btn btn-secondary btn-sm" onClick={() => {
                    if (bulan === 0) { setTahun(t => t - 1); setBulan(11); }
                    else setBulan(b => b - 1);
                }}>
                    <ChevronLeft size={16} />
                </button>
                <div className="produksi-month-label">
                    <Calendar size={18} />
                    <span>{BULAN_LIST[bulan]} {tahun}</span>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => {
                    if (bulan === 11) { setTahun(t => t + 1); setBulan(0); }
                    else setBulan(b => b + 1);
                }}>
                    <ChevronRight size={16} />
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid pengeluaran-stats">
                <div className="stat-card red">
                    <div className="stat-icon red"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pengeluaran Bulan</div>
                        <div className="stat-value pengeluaran-stat-val">{formatCurrency(grandTotalBulan)}</div>
                        <span className="stat-change down"><ArrowDownRight size={13} /> {totalTransaksi} transaksi</span>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Wheat size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Biaya Ransum</div>
                        <div className="stat-value">{formatCurrency(totalRansumBulan)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{filteredRansum.length} transaksi</span>
                    </div>
                </div>
                <div className="stat-card purple">
                    <div className="stat-icon purple"><Receipt size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pengeluaran Lain</div>
                        <div className="stat-value">{formatCurrency(totalPengeluaranBulan)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{filteredPengeluaran.length} transaksi</span>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><TrendingDown size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Tahun {tahun}</div>
                        <div className="stat-value pengeluaran-stat-val">{formatCurrency(totalPengeluaranTahun)}</div>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid-2">
                <div className="card">
                    <div className="card-header"><h3>📊 Pengeluaran Bulanan ({tahun})</h3></div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyChart}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="bulan" fontSize={11} />
                                <YAxis fontSize={11} tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(0)}jt` : v >= 1000 ? `${(v / 1000).toFixed(0)}rb` : v} />
                                <Tooltip formatter={(v) => formatCurrency(v)} />
                                <Bar dataKey="ransum" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} name="Ransum" />
                                <Bar dataKey="pengeluaran" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} name="Pengeluaran Lain" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header"><h3>🥧 Komposisi — {BULAN_LIST[bulan]}</h3></div>
                    <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {categoryChart.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={categoryChart} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={3} dataKey="value"
                                        label={({ name, percent }) => `${name.length > 12 ? name.slice(0, 12) + '…' : name} ${(percent * 100).toFixed(0)}%`}>
                                        {categoryChart.map((_, idx) => (
                                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(v) => formatCurrency(v)} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gray-400)', fontSize: '0.9rem' }}>
                                Belum ada data transaksi untuk bulan ini.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Tabs: Pengeluaran / Ransum */}
            <div className="pengeluaran-tab-section">
                <div className="tabs">
                    <button className={`tab-btn ${activeTab === 'pengeluaran' ? 'active' : ''}`} onClick={() => setActiveTab('pengeluaran')}>
                        💸 Pengeluaran Lain
                    </button>
                    <button className={`tab-btn ${activeTab === 'ransum' ? 'active' : ''}`} onClick={() => setActiveTab('ransum')}>
                        🌾 Ransum / Pakan
                    </button>
                </div>

                {/* ===== TAB: PENGELUARAN ===== */}
                {activeTab === 'pengeluaran' && (
                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>📋 Data Pengeluaran — {BULAN_LIST[bulan]}</h3>
                            <div className="data-table-actions">
                                <div className="search-input-wrap">
                                    <Search size={15} className="search-icon" />
                                    <input type="text" placeholder="Cari pengeluaran..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="search-input" />
                                </div>
                                <span className="badge badge-green">{sortedPengeluaran.length} data</span>
                            </div>
                        </div>
                        {sortedPengeluaran.length === 0 ? (
                            <div className="empty-table-msg">
                                {searchQuery ? 'Tidak ada hasil pencarian.' : 'Belum ada data pengeluaran bulan ini.'}
                            </div>
                        ) : (
                            <div className="table-scroll">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>No</th>
                                            <th>Tanggal</th>
                                            <th>Nama Pengeluaran</th>
                                            <th>Jumlah</th>
                                            <th>Biaya (Rp)</th>
                                            <th>Total</th>
                                            <th>Keterangan</th>
                                            <th>Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedPengeluaran.map((row, idx) => (
                                            <tr key={row.id}>
                                                <td>{idx + 1}</td>
                                                <td style={{ fontWeight: 500 }}>{formatDateShort(row.tanggal)}</td>
                                                <td style={{ fontWeight: 600 }}>{row.nama}</td>
                                                <td>{formatNumber(row.jumlah)}</td>
                                                <td>{formatCurrency(row.biaya)}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--red-500)' }}>{formatCurrency(row.jumlah * row.biaya)}</td>
                                                <td className="cell-truncate">{row.keterangan || '-'}</td>
                                                <td>
                                                    <div className="action-btns">
                                                        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}><Edit2 size={13} /></button>
                                                        <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => deleteItem(row.id)}><Trash2 size={13} /></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="table-summary-row">
                                            <td colSpan="5" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                            <td style={{ color: 'var(--red-500)' }}>{formatCurrency(totalPengeluaranBulan)}</td>
                                            <td colSpan="2"></td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* ===== TAB: RANSUM ===== */}
                {activeTab === 'ransum' && (
                    <>
                        <div className="produksi-kandang-tabs-wrapper" style={{ marginBottom: 16 }}>
                            <div className="produksi-kandang-tabs">
                                <div className={`produksi-kandang-tab ${activeRansumKandangId === 'all' ? 'active' : ''}`} onClick={() => setActiveRansumKandangId('all')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span>Semua Kandang</span>
                                </div>
<<<<<<< HEAD
                                {activeKandangList.map(k => (
=======
                                {kandangList.map(k => (
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
                                    <div key={k.id} className={`produksi-kandang-tab ${activeRansumKandangId == k.id ? 'active' : ''}`} onClick={() => setActiveRansumKandangId(k.id)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span>{k.nama}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="data-table-card">
                            <div className="data-table-header">
                                <h3>🌾 Data Ransum / Pakan — {BULAN_LIST[bulan]}</h3>
                                <span className="badge badge-green">{sortedRansum.length} data</span>
                            </div>
                            {sortedRansum.length === 0 ? (
                                <div className="empty-table-msg">
                                    Belum ada data ransum bulan ini. Data pakan akan otomatis muncul dari Produksi Kandang.
                                </div>
                            ) : (
                                <div className="table-scroll">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th>No</th>
                                                <th>Tanggal</th>
                                                <th>Kandang</th>
                                                <th>Pakan (KG)</th>
                                                <th>Harga/KG</th>
                                                <th>Total Biaya</th>
                                                <th>Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sortedRansum.map((row, idx) => (
                                                <tr key={row.id}>
                                                    <td>{idx + 1}</td>
                                                    <td style={{ fontWeight: 500 }}>{formatDateShort(row.tanggal)}</td>
                                                    <td style={{ fontWeight: 600, color: 'var(--primary-600)' }}>{row.kandang_nama}</td>
                                                    <td>{row.pakan_kg > 0 ? formatNumber(row.pakan_kg) : '-'} KG</td>
                                                    <td>
                                                        {row.harga > 0 ? (
                                                            formatCurrency(row.harga)
                                                        ) : (
                                                            <span style={{ fontSize: '0.8rem', color: 'var(--amber-600)', background: 'var(--amber-50)', padding: '2px 8px', borderRadius: 4 }}>
                                                                Belum diatur
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ fontWeight: 700, color: row.harga > 0 ? 'var(--red-500)' : 'var(--gray-400)' }}>
                                                        {formatCurrency(row.pakan_kg * row.harga)}
                                                    </td>
                                                    <td>
                                                        <div className="action-btns">
                                                            <button 
                                                                className="btn btn-sm btn-secondary" 
                                                                onClick={() => openEditRansum(row)}
                                                                style={{ 
                                                                    width: '100%', 
                                                                    background: row.harga === 0 ? 'var(--amber-500)' : '',
                                                                    color: row.harga === 0 ? 'white' : ''
                                                                }}
                                                            >
                                                                {row.harga === 0 ? 'Set Harga' : 'Edit'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr className="table-summary-row">
                                                <td colSpan="5" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL BIAYA RANSUM</td>
                                                <td style={{ color: 'var(--red-500)' }}>{formatCurrency(totalRansumBulan)}</td>
                                                <td></td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Grand Total Ringkasan */}
            <div className="pengeluaran-summary-card">
                <h3>📊 Ringkasan Total — {BULAN_LIST[bulan]} {tahun}</h3>
                <div className="pengeluaran-summary-rows">
                    <div className="summary-row amber-bg">
                        <span>🌾 Biaya Ransum</span>
                        <span className="summary-amount red">{formatCurrency(totalRansumBulan)}</span>
                    </div>
                    <div className="summary-row red-bg">
                        <span>💸 Pengeluaran Lain</span>
                        <span className="summary-amount red">{formatCurrency(totalPengeluaranBulan)}</span>
                    </div>
                    <div className="summary-row-total">
                        <span>GRAND TOTAL PENGELUARAN</span>
                        <span className="summary-total-amount">{formatCurrency(grandTotalBulan)}</span>
                    </div>
                </div>
            </div>

            {/* Category summary table */}
            {categoryChart.length > 0 && (
                <div className="data-table-card" style={{ marginTop: 20 }}>
                    <div className="data-table-header">
                        <h3>🏆 Per Kategori — {BULAN_LIST[bulan]}</h3>
                        <span className="badge badge-green">{categoryChart.length} kategori</span>
                    </div>
                    <div className="table-scroll">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No</th>
                                    <th>Kategori</th>
                                    <th>Total Biaya</th>
                                    <th>% Kontribusi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categoryChart.map((cat, idx) => (
                                    <tr key={cat.name}>
                                        <td>{idx + 1}</td>
                                        <td style={{ fontWeight: 600 }}>{cat.name}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--red-500)' }}>{formatCurrency(cat.value)}</td>
                                        <td>
                                            <div className="progress-cell">
                                                <div className="progress-bar-bg">
                                                    <div className="progress-bar-fill" style={{ width: grandTotalBulan > 0 ? `${(cat.value / grandTotalBulan * 100)}%` : '0%', background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                                                </div>
                                                <span className="progress-label">
                                                    {grandTotalBulan > 0 ? ((cat.value / grandTotalBulan) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ===== MODAL PENGELUARAN ===== */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
                        <div className="modal-header">
                            <h3>{editingItem ? '✏️ Edit Pengeluaran' : '💸 Catat Pengeluaran Baru'}</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>📅 Tanggal</label>
                                <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} />
                            </div>
                            <div className="form-group">
                                <label>📝 Nama Pengeluaran</label>
                                <input type="text" placeholder="Contoh: Listrik, Gaji, Obat" value={form.nama} onChange={e => setForm(f => ({ ...f, nama: e.target.value }))} />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>📦 Jumlah</label>
                                    <input type="number" placeholder="1" min="1" value={form.jumlah} onChange={e => setForm(f => ({ ...f, jumlah: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>💰 Biaya/Item (Rp)</label>
                                    <input type="number" placeholder="50000" min="0" value={form.biaya} onChange={e => setForm(f => ({ ...f, biaya: e.target.value }))} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>📋 Keterangan (opsional)</label>
                                <input type="text" placeholder="Catatan..." value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} />
                            </div>
                            {(form.jumlah || form.biaya) && (
                                <div className="modal-total-preview red-bg">
                                    <span>💸 Total:</span>
                                    <span className="modal-total-amount">{formatCurrency(formTotal)}</span>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={saveItem} disabled={saving}>
                                {saving ? <RefreshCw size={15} className="spin-icon" /> : <Save size={15} />}
                                {saving ? ' Menyimpan...' : ' Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== MODAL RANSUM ===== */}
            {showRansumModal && (
                <div className="modal-overlay" onClick={() => setShowRansumModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
                        <div className="modal-header">
                            <h3>{editingRansum ? '✏️ Edit Data Ransum' : '🌾 Catat Pembelian Ransum'}</h3>
                            <button onClick={() => setShowRansumModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>📅 Tanggal</label>
                                <input type="date" value={ransumForm.tanggal} readOnly style={{ background: 'var(--gray-100)' }} />
                            </div>
                            {editingRansum && (
                                <>
                                    <div className="form-group" style={{ marginBottom: 12 }}>
                                        <label>🏠 Kandang</label>
                                        <div style={{ padding: '8px 12px', background: 'var(--primary-50)', borderRadius: 8, fontWeight: 600, color: 'var(--primary-700)' }}>
                                            {editingRansum.kandang_nama}
                                        </div>
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 12 }}>
                                        <label>📦 Total Pakan Harian (KG) — <i>Data dari Produksi</i></label>
                                        <div style={{ padding: '8px 12px', background: 'var(--gray-100)', borderRadius: 8, fontWeight: 600 }}>
                                            {formatNumber(editingRansum.pakan_kg)} KG
                                        </div>
                                    </div>
                                </>
                            )}
                            <div className="form-group">
                                <label>💰 Harga Ransum / KG (Rp)</label>
                                <input type="number" placeholder="Contoh: 7500" min="0" value={ransumForm.harga} onChange={e => setRansumForm(f => ({ ...f, harga: e.target.value }))} autoFocus />
                            </div>
                            {(editingRansum && ransumForm.harga) && (
                                <div className="modal-total-preview amber-bg" style={{ marginTop: 24 }}>
                                    <span>🌾 Total Biaya {editingRansum.kandang_nama} ({formatDateShort(ransumForm.tanggal)}):</span>
                                    <span className="modal-total-amount">{formatCurrency(ransumFormTotalPreview)}</span>
                                </div>
                            )}
                            {editingRansum && ransumForm.harga && (
                                <div style={{ marginTop: 12, padding: '10px 14px', background: '#ecfdf5', borderRadius: 8, fontSize: '0.85rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0 }}>
                                        <input type="checkbox" id="apply-all" style={{ width: 16, height: 16 }} />
                                        <span>Terapkan harga ini ke <strong>semua kandang</strong> tanggal {formatDateShort(ransumForm.tanggal)}</span>
                                    </label>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowRansumModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={saveRansum} disabled={saving}>
                                {saving ? <RefreshCw size={15} className="spin-icon" /> : <Save size={15} />}
                                {saving ? ' Menyimpan...' : ' Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
