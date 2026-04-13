<<<<<<< HEAD
import React, { useState, useEffect, useCallback } from 'react';
=======
import { useState, useEffect, useCallback } from 'react';
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
import { Plus, Search, X, Egg, Edit2, Trash2, ChevronLeft, ChevronRight, Home, Calendar, RefreshCw } from 'lucide-react';
import { formatNumber } from '../data/mockData';
import FlowBar from '../components/FlowBar';
import { supabase } from '../lib/supabaseClient';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];



// Default kandang names
const DEFAULT_KANDANG_NAMES = ['BAPAK 1', 'BAPAK 2', 'BAPAK 3', 'ZYDAN 1', 'ZYDAN 2', 'ADIBA', 'AQILLA', 'KANDANG 8', 'KANDANG 9', 'KANDANG 10', 'KANDANG 11', 'KANDANG 12'];

export default function ProduksiKandang() {
    const [kandangList, setKandangList] = useState([]);
    const [activeKandang, setActiveKandang] = useState(0);
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [tahun, setTahun] = useState(new Date().getFullYear());
    const [showAddKandang, setShowAddKandang] = useState(false);
    const [showAddRow, setShowAddRow] = useState(false);
    const [showEditRow, setShowEditRow] = useState(null);
    const [showEditKandang, setShowEditKandang] = useState(false);
    const [namaKandangBaru, setNamaKandangBaru] = useState('');
    const [currentData, setCurrentData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [kandangForm, setKandangForm] = useState({ jumlah_awal: '', umur_awal: '', tanggal_mulai: '' });

    // Row Form
    const getTodayStr = () => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };
    const emptyRow = {
        tanggal: getTodayStr(), umur: '', mati: '', ayam: '', butir: '',
        kg_putih: '', kg_krem: '', kg_bs: '', kg_fresh: '', kg_rusak: '', ransum: ''
    };
    const [rowForm, setRowForm] = useState({ ...emptyRow });

    // ===== LOAD KANDANG =====
    const loadKandang = useCallback(async () => {
        if (!supabase) return;
        const { data, error } = await supabase.from('kandang').select('*').eq('is_active', true).order('id');
        if (error) { console.error('Error loading kandang:', error); return; }

        if (data && data.length > 0) {
            setKandangList(data);
        } else {
            // Seed default kandang
            const inserts = DEFAULT_KANDANG_NAMES.map(nama => ({ nama, is_active: true }));
            const { data: inserted, error: insertErr } = await supabase.from('kandang').insert(inserts).select();
            if (!insertErr && inserted) {
                setKandangList(inserted);
                // Seed sample production data for first 3 kandang
                await seedSampleData(inserted.slice(0, 3));
            }
        }
    }, []);

    // ===== SEED SAMPLE DATA (disabled - no more dummy data) =====
    const seedSampleData = async () => { };

    // ===== HELPER: Hitung umur berdasarkan tanggal_mulai & umur_awal kandang =====
    const hitungUmur = (kandang, tanggal) => {
        if (!kandang?.umur_awal || !kandang?.tanggal_mulai) return 0;
        const start = new Date(kandang.tanggal_mulai);
        const current = new Date(tanggal);
        const diffDays = Math.floor((current - start) / (1000 * 60 * 60 * 24));
        const diffWeeks = Math.floor(diffDays / 7);
        return (kandang.umur_awal || 0) + diffWeeks;
    };

    // ===== LOAD PRODUKSI DATA =====
    const loadProduksiData = useCallback(async () => {
        if (!supabase || !kandangList[activeKandang]) return;
        setLoading(true);

        const kandang = kandangList[activeKandang];
        const kandangId = kandang.id;
        const startDate = `${tahun}-${String(bulan + 1).padStart(2, '0')}-01`;
        const endDate = `${tahun}-${String(bulan + 1).padStart(2, '0')}-${new Date(tahun, bulan + 1, 0).getDate()}`;

        // Fetch current month data AND total prior deaths to compute accurate population
        const [currentRes, priorRes] = await Promise.all([
            supabase
                .from('produksi_harian')
                .select('*')
                .eq('kandang_id', kandangId)
                .gte('tanggal', startDate)
                .lte('tanggal', endDate)
                .order('tanggal'),
            supabase
                .from('produksi_harian')
                .select('mati')
                .eq('kandang_id', kandangId)
                .lt('tanggal', startDate)
        ]);

        if (!currentRes.error && currentRes.data) {
            const data = currentRes.data;
            // Calculate total deaths before this month
            const priorDeaths = (priorRes.data || []).reduce((s, r) => s + (r.mati || 0), 0);
            const kandangJumlah = parseInt(kandang?.jumlah_awal) || parseInt(kandang?.jumlah) || 0;
            let runningAyam = kandangJumlah - priorDeaths;

            const enriched = data.map((row, idx) => {
                // Subtract deaths for current row
                runningAyam = runningAyam - (row.mati || 0);
                // Use stored jumlah_ayam if available, otherwise use computed
                const ayam = row.jumlah_ayam > 0 ? row.jumlah_ayam : runningAyam;
                // Use stored umur if available, otherwise compute from kandang settings
                const umur = row.umur > 0 ? row.umur : hitungUmur(kandang, row.tanggal);
                const butir = row.butir || 0;
                const kg_putih = parseFloat(row.kg_putih) || 0;
                const kg_krem = parseFloat(row.kg_krem) || 0;
                const kg_bs = parseFloat(row.kg_bs) || 0;
                const kg_fresh = parseFloat(row.kg_fresh) || 0;
                const kg_rusak = parseFloat(row.kg_rusak) || 0;
                const total_produksi = kg_putih + kg_krem + kg_bs + kg_fresh;
                const kg = total_produksi + kg_rusak || parseFloat(row.kg) || 0;
                const ransum = parseFloat(row.pakan) || 0;
                const hd = ayam > 0 ? parseFloat(((butir / ayam) * 100).toFixed(2)) : 0;
                const kg1000 = ayam > 0 ? parseFloat(((kg / ayam) * 1000).toFixed(2)) : 0;
                const gButir = butir > 0 ? parseFloat(((kg * 1000) / butir).toFixed(2)) : 0;
                const fcr = kg > 0 ? parseFloat((ransum / kg).toFixed(2)) : 0;
                const d = new Date(row.tanggal);

                return {
                    ...row,
                    no: idx + 1,
                    tanggal_display: `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
                    nama: kandang?.nama || '-',
                    umur,
                    mati: row.mati || 0,
                    ayam,
                    butir,
                    kg, total_produksi, kg_putih, kg_krem, kg_bs, kg_fresh, kg_rusak,
                    ransum,
                    hd, kg1000, gButir, fcr
                };
            });
            setCurrentData(enriched);
        } else {
            setCurrentData([]);
        }
        setLoading(false);
    }, [kandangList, activeKandang, bulan, tahun]);

    useEffect(() => { loadKandang(); }, [loadKandang]);
    useEffect(() => { if (kandangList.length > 0) loadProduksiData(); }, [loadProduksiData, kandangList]);

    const currentKandang = kandangList[activeKandang];

    const calcTotalProduksi = (form) => {
        return (parseFloat(form.kg_putih) || 0) + (parseFloat(form.kg_krem) || 0) +
            (parseFloat(form.kg_bs) || 0) + (parseFloat(form.kg_fresh) || 0);
    };

    // Auto calculate total Keseluruhan KG from all categories including rusak
    const calcTotalKg = (form) => {
        return calcTotalProduksi(form) + (parseFloat(form.kg_rusak) || 0);
    };

    // Auto calculate fields
    const calculateRow = (row) => {
        const ayam = parseInt(row.ayam) || 0;
        const butir = parseInt(row.butir) || 0;
        const kg = calcTotalKg(row);
        const ransum = parseFloat(row.ransum) || 0;
        const hd = ayam > 0 ? parseFloat(((butir / ayam) * 100).toFixed(2)) : 0;
        const kg1000 = ayam > 0 ? parseFloat(((kg / ayam) * 1000).toFixed(2)) : 0;
        const gButir = butir > 0 ? parseFloat(((kg * 1000) / butir).toFixed(2)) : 0;
        const fcr = kg > 0 ? parseFloat((ransum / kg).toFixed(2)) : 0;
        return { hd, kg1000, gButir, fcr, totalKg: kg };
    };

    const handleRowFormChange = (e) => {
        const { name, value } = e.target;
        setRowForm(prev => ({ ...prev, [name]: value }));
    };

    // ===== ADD ROW =====
    const addRow = async () => {
        if (!currentKandang || !supabase) return;
        if (!rowForm.tanggal) { alert('Tanggal wajib diisi'); return; }

        const tanggal = rowForm.tanggal; // Already yyyy-mm-dd from date input
        const totalKg = calcTotalKg(rowForm);

        const { error } = await supabase.from('produksi_harian').insert({
            kandang_id: currentKandang.id,
            tanggal,
            butir: parseInt(rowForm.butir) || 0,
            kg: totalKg,
            kg_putih: parseFloat(rowForm.kg_putih) || 0,
            kg_krem: parseFloat(rowForm.kg_krem) || 0,
            kg_bs: parseFloat(rowForm.kg_bs) || 0,
            kg_fresh: parseFloat(rowForm.kg_fresh) || 0,
            kg_rusak: parseFloat(rowForm.kg_rusak) || 0,
            pakan: parseFloat(rowForm.ransum) || 0,
            mati: parseInt(rowForm.mati) || 0,
            afkir: 0,
            umur: parseInt(rowForm.umur) || 0,
            jumlah_ayam: parseInt(rowForm.ayam) || 0
        });

        if (!error) {
            setRowForm({ ...emptyRow });
            setShowAddRow(false);
            loadProduksiData();
        } else {
            alert('Gagal menyimpan: ' + error.message);
        }
    };

    // Normalize tanggal to yyyy-mm-dd (strip any timezone/time info)
    const normalizeTanggal = (t) => {
        if (!t) return getTodayStr();
        // If it's already yyyy-mm-dd, return as-is
        if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
        // Try to extract yyyy-mm-dd from datetime string
        const match = t.match(/(\d{4}-\d{2}-\d{2})/);
        if (match) return match[1];
        // Fallback: parse as Date
        const d = new Date(t);
        if (!isNaN(d.getTime())) {
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
        return getTodayStr();
    };

    // ===== UPDATE ROW =====
    const updateRow = async () => {
        if (!currentKandang || showEditRow === null || !supabase) return;
        const row = currentData[showEditRow];
        if (!row || !row.id) { alert('Data tidak valid untuk di-update.'); return; }

        const tanggal = normalizeTanggal(rowForm.tanggal);
        if (!tanggal) { alert('Tanggal wajib diisi'); return; }
        const totalKg = calcTotalKg(rowForm);

        const updatePayload = {
            tanggal,
            butir: parseInt(rowForm.butir) || 0,
            kg: totalKg,
            kg_putih: parseFloat(rowForm.kg_putih) || 0,
            kg_krem: parseFloat(rowForm.kg_krem) || 0,
            kg_bs: parseFloat(rowForm.kg_bs) || 0,
            kg_fresh: parseFloat(rowForm.kg_fresh) || 0,
            kg_rusak: parseFloat(rowForm.kg_rusak) || 0,
            pakan: parseFloat(rowForm.ransum) || 0,
            mati: parseInt(rowForm.mati) || 0,
            umur: parseInt(rowForm.umur) || 0,
            jumlah_ayam: parseInt(rowForm.ayam) || 0,
        };

        const { error } = await supabase.from('produksi_harian').update(updatePayload).eq('id', row.id);

        if (error) {
            console.error('Update error:', error);
            alert('Gagal mengupdate data: ' + error.message);
        } else {
            setRowForm({ ...emptyRow });
            setShowEditRow(null);
            loadProduksiData();
        }
    };

    // ===== DELETE ROW =====
    const deleteRow = async (idx) => {
        if (!confirm('Hapus data produksi ini?') || !supabase) return;
        const row = currentData[idx];
        const { error } = await supabase.from('produksi_harian').delete().eq('id', row.id);
        if (error) {
            alert('Gagal menghapus: ' + error.message);
        } else {
            loadProduksiData();
        }
    };

    const startEdit = (idx) => {
        const row = currentData[idx];
        setRowForm({
            tanggal: normalizeTanggal(row.tanggal),
            nama: row.nama,
            umur: String(row.umur),
            mati: row.mati === 0 ? '' : String(row.mati),
            ayam: String(row.ayam),
            butir: String(row.butir),
            kg_putih: String(row.kg_putih || 0),
            kg_krem: String(row.kg_krem || 0),
            kg_bs: String(row.kg_bs || 0),
            kg_fresh: String(row.kg_fresh || 0),
            kg_rusak: String(row.kg_rusak || 0),
            ransum: String(row.ransum),
        });
        setShowEditRow(idx);
    };

    // ===== ADD KANDANG =====
    const addKandang = async () => {
        if (!namaKandangBaru.trim() || !supabase) return;
        const { data, error } = await supabase.from('kandang').insert({
            nama: namaKandangBaru.trim().toUpperCase(),
            is_active: true
        }).select();
        if (!error && data) {
            setKandangList(prev => [...prev, ...data]);
            setNamaKandangBaru('');
            setShowAddKandang(false);
            setActiveKandang(kandangList.length);
        }
    };

    // ===== EDIT KANDANG SETTINGS =====
    const openEditKandang = () => {
        const k = kandangList[activeKandang];
        if (!k) return;
        setKandangForm({
            jumlah_awal: k.jumlah_awal || k.jumlah || '',
            umur_awal: k.umur_awal || '',
            tanggal_mulai: k.tanggal_mulai || ''
        });
        setShowEditKandang(true);
    };

    const saveKandangSettings = async () => {
        if (!currentKandang || !supabase) return;
        const { error } = await supabase.from('kandang').update({
            jumlah_awal: parseInt(kandangForm.jumlah_awal) || 0,
            umur_awal: parseInt(kandangForm.umur_awal) || 0,
            tanggal_mulai: kandangForm.tanggal_mulai || null
        }).eq('id', currentKandang.id);
        if (!error) {
            // Update local state
            setKandangList(prev => prev.map((k, idx) =>
                idx === activeKandang ? {
                    ...k, ...{
                        jumlah_awal: parseInt(kandangForm.jumlah_awal) || 0,
                        umur_awal: parseInt(kandangForm.umur_awal) || 0,
                        tanggal_mulai: kandangForm.tanggal_mulai || null
                    }
                } : k
            ));
            setShowEditKandang(false);
            loadProduksiData();
        } else {
            alert('Gagal menyimpan: ' + error.message);
        }
    };

    // ===== DELETE KANDANG =====
    const deleteKandang = async (idx) => {
        if (kandangList.length <= 1) return alert('Minimal harus ada 1 kandang');
        if (!confirm(`Hapus kandang "${kandangList[idx].nama}"?`) || !supabase) return;
        const kId = kandangList[idx].id;
        await supabase.from('kandang').update({ is_active: false }).eq('id', kId);
        const newList = kandangList.filter((_, i) => i !== idx);
        setKandangList(newList);
        if (activeKandang >= newList.length) setActiveKandang(newList.length - 1);
    };

    // Summary stats
    const totalButir = currentData.reduce((s, r) => s + (parseInt(r.butir) || 0), 0);
    const totalKg = currentData.reduce((s, r) => s + (parseFloat(r.kg) || 0), 0);
    const totalKgPutih = currentData.reduce((s, r) => s + (parseFloat(r.kg_putih) || 0), 0);
    const totalKgKrem = currentData.reduce((s, r) => s + (parseFloat(r.kg_krem) || 0), 0);
    const totalKgBs = currentData.reduce((s, r) => s + (parseFloat(r.kg_bs) || 0), 0);
    const totalKgFresh = currentData.reduce((s, r) => s + (parseFloat(r.kg_fresh) || 0), 0);
    const totalKgRusak = currentData.reduce((s, r) => s + (parseFloat(r.kg_rusak) || 0), 0);
    const totalProduksiKg = currentData.reduce((s, r) => s + (parseFloat(r.total_produksi) || 0), 0);
    const avgHD = currentData.length > 0 ? (currentData.reduce((s, r) => s + (parseFloat(r.hd) || 0), 0) / currentData.length) : 0;
    const totalMati = currentData.reduce((s, r) => s + (r.mati || 0), 0);

    const handleTambahData = () => {
        let def = { ...emptyRow };
        if (currentData.length > 0) {
            const lastRow = currentData[currentData.length - 1];
            
            // Set date to next day if it's within the same month, otherwise use current date
            const lastDate = new Date(lastRow.tanggal);
            const nextDate = new Date(lastDate);
            nextDate.setDate(lastDate.getDate() + 1);
            let nextDateStr = getTodayStr(); // fallback to today
            if (nextDate.getMonth() === lastDate.getMonth()) {
                 nextDateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
            }

            def = {
                tanggal: nextDateStr,
                umur: String(lastRow.umur) || '',
                mati: '', // Kosongkan agar bisa diisi kematian hari ini
                ayam: String(lastRow.ayam) || '', 
                butir: String(lastRow.butir) || '',
                kg_putih: String(lastRow.kg_putih || 0),
                kg_krem: String(lastRow.kg_krem || 0),
                kg_bs: String(lastRow.kg_bs || 0),
                kg_fresh: String(lastRow.kg_fresh || 0),
                kg_rusak: String(lastRow.kg_rusak || 0),
                ransum: String(lastRow.ransum || 0),
            };
        }
        setRowForm(def);
        setShowAddRow(true);
    };
    return (
        <div>
            <FlowBar activeStep={1} />

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🏭 Produksi Ayam Ternak {tahun}</h2>
                        <p>Data produksi harian per kandang</p>
                    </div>
                    <div className="page-header-actions">
                        <button className="btn btn-secondary" onClick={openEditKandang} title="Atur jumlah ayam awal & umur kandang">
                            ⚙️ Atur Kandang
                        </button>
                        <button className="btn btn-primary" onClick={handleTambahData}>
                            <Plus size={16} /> Tambah Data
                        </button>
                    </div>
                </div>
            </div>

            {/* Month Navigation */}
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
            <div className="stats-grid produksi-stats-grid">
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
                            onContextMenu={(e) => { e.preventDefault(); deleteKandang(idx); }}
                        >
                            <Home size={14} /> {k.nama}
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
                        <span style={{ color: 'var(--primary-600)' }}>{currentKandang?.nama}</span> — {BULAN_LIST[bulan]} {tahun}
                    </h3>
                    <span className="badge badge-green">{currentData.length} data</span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table produksi-table">
                        <thead>
                            <tr>
                                <th>No</th><th>Tanggal</th><th>Nama</th><th>Umur</th><th>Mati</th>
                                <th>Ayam</th><th>Butir</th>
                                <th style={{ background: '#f8f8f8' }}>⚪ Ptih</th>
                                <th style={{ background: '#fffbeb' }}>🥚 Krem</th>
                                <th style={{ background: '#fef2f2' }}>🔴 BS</th>
                                <th style={{ background: '#f0fdf4' }}>🟢 Fresh</th>
                                <th style={{ background: '#f5eacb' }}>🟤 Rusak</th>
                                <th>Total</th><th>Ransum</th>
                                <th>% HD</th><th>KG/1000</th><th>G/Butir</th><th>FCR</th><th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="18" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                                        <RefreshCw size={18} className="spin-icon" style={{ marginRight: 8 }} />
                                        Memuat data...
                                    </td>
                                </tr>
                            ) : currentData.length === 0 ? (
                                <tr>
                                    <td colSpan="18" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                                        Belum ada data produksi untuk bulan ini. Klik "Tambah Data" untuk memulai.
                                    </td>
                                </tr>
                            ) : (
<<<<<<< HEAD
                                currentData.map((row, idx) => {
                                    if (showEditRow === idx) {
                                        const liveStats = calculateRow(rowForm);
                                        const st = { width: '100%', minWidth: 40, padding: '6px 4px', fontSize: '0.82rem', border: '1px solid var(--gray-300)', borderRadius: 4, textAlign: 'right' };
                                        const stDate = { ...st, minWidth: 100, textAlign: 'left' };
                                        return (
                                            <tr key={`edit-${row.id}`} style={{ background: 'var(--primary-50)' }}>
                                                <td>{row.no}</td>
                                                <td><input type="date" name="tanggal" value={rowForm.tanggal} onChange={handleRowFormChange} style={stDate} /></td>
                                                <td><span style={{fontSize: '0.8rem'}}>{currentKandang?.nama}</span></td>
                                                <td><input type="number" name="umur" value={rowForm.umur} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="mati" value={rowForm.mati} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="ayam" value={rowForm.ayam} onChange={handleRowFormChange} style={{...st, minWidth: 55}} /></td>
                                                <td><input type="number" name="butir" value={rowForm.butir} onChange={handleRowFormChange} style={{...st, minWidth: 50}} /></td>
                                                <td><input type="number" name="kg_putih" step="0.01" value={rowForm.kg_putih} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="kg_krem" step="0.01" value={rowForm.kg_krem} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="kg_bs" step="0.01" value={rowForm.kg_bs} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="kg_fresh" step="0.01" value={rowForm.kg_fresh} onChange={handleRowFormChange} style={st} /></td>
                                                <td><input type="number" name="kg_rusak" step="0.01" value={rowForm.kg_rusak} onChange={handleRowFormChange} style={st} /></td>
                                                <td style={{ fontWeight: 700, color: 'var(--primary-600)', textAlign: 'right' }}>{liveStats.totalKg.toFixed(2)}</td>
                                                <td><input type="number" name="ransum" value={rowForm.ransum} onChange={handleRowFormChange} style={{...st, minWidth: 45}} /></td>
                                                <td style={{ fontSize: '0.8rem' }}>{liveStats.hd}</td>
                                                <td style={{ fontSize: '0.8rem' }}>{liveStats.kg1000}</td>
                                                <td style={{ fontSize: '0.8rem' }}>{liveStats.gButir}</td>
                                                <td style={{ fontSize: '0.8rem' }}>{liveStats.fcr}</td>
                                                <td>
                                                    <div style={{ display: 'flex', gap: 4 }}>
                                                        <button className="btn btn-sm btn-primary" onClick={updateRow} style={{ padding: '6px 8px' }}>Simpan</button>
                                                        <button className="btn btn-sm btn-secondary" onClick={() => setShowEditRow(null)} style={{ padding: '6px 8px' }}>Batal</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    }
                                    return (
                                        <tr key={row.id}>
=======
                                currentData.map((row, idx) => (
                                    <tr key={row.id}>
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
                                        <td>{row.no}</td>
                                        <td>{row.tanggal_display}</td>
                                        <td>{row.nama}</td>
                                        <td>{row.umur}</td>
                                        <td className={row.mati > 0 ? 'cell-warning' : ''}>{row.mati || '-'}</td>
                                        <td>{formatNumber(row.ayam)}</td>
                                        <td>{formatNumber(row.butir)}</td>
                                        <td style={{ background: '#fafafa' }}>{(row.kg_putih || 0).toFixed(1)}</td>
                                        <td style={{ background: '#fffef5' }}>{(row.kg_krem || 0).toFixed(1)}</td>
                                        <td style={{ background: '#fff8f8' }}>{(row.kg_bs || 0).toFixed(1)}</td>
                                        <td style={{ background: '#f0fdf4' }}>{(row.kg_fresh || 0).toFixed(1)}</td>
                                        <td style={{ background: '#f5eacb' }}>{(row.kg_rusak || 0).toFixed(1)}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{row.kg.toFixed ? row.kg.toFixed(2) : row.kg}</td>
                                        <td>{row.ransum}</td>
                                        <td>{row.hd}</td>
                                        <td>{row.kg1000}</td>
                                        <td>{row.gButir}</td>
                                        <td>{row.fcr}</td>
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
<<<<<<< HEAD
                                    );
                                })
                            )}
                            
                            {/* ADD ROW INLINE */}
                            {showAddRow && (
                                (() => {
                                    const liveStats = calculateRow(rowForm);
                                    const st = { width: '100%', minWidth: 40, padding: '6px 4px', fontSize: '0.82rem', border: '1px solid var(--gray-300)', borderRadius: 4, textAlign: 'right' };
                                    const stDate = { ...st, minWidth: 100, textAlign: 'left' };
                                    return (
                                        <tr style={{ background: 'var(--primary-50)' }}>
                                            <td><span style={{ fontSize: '0.7rem', padding: '2px 4px', background: 'var(--primary-500)', color: 'white', borderRadius: 4 }}>BARU</span></td>
                                            <td><input type="date" name="tanggal" value={rowForm.tanggal} onChange={handleRowFormChange} style={stDate} /></td>
                                            <td><span style={{fontSize: '0.8rem'}}>{currentKandang?.nama}</span></td>
                                            <td><input type="number" name="umur" value={rowForm.umur} onChange={handleRowFormChange} style={st} placeholder="Umur" /></td>
                                            <td><input type="number" name="mati" value={rowForm.mati} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td><input type="number" name="ayam" value={rowForm.ayam} onChange={handleRowFormChange} style={{...st, minWidth: 55}} /></td>
                                            <td><input type="number" name="butir" value={rowForm.butir} onChange={handleRowFormChange} style={{...st, minWidth: 50}} /></td>
                                            <td><input type="number" name="kg_putih" step="0.01" value={rowForm.kg_putih} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td><input type="number" name="kg_krem" step="0.01" value={rowForm.kg_krem} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td><input type="number" name="kg_bs" step="0.01" value={rowForm.kg_bs} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td><input type="number" name="kg_fresh" step="0.01" value={rowForm.kg_fresh} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td><input type="number" name="kg_rusak" step="0.01" value={rowForm.kg_rusak} onChange={handleRowFormChange} style={st} placeholder="0" /></td>
                                            <td style={{ fontWeight: 700, color: 'var(--primary-600)', textAlign: 'right' }}>{liveStats.totalKg.toFixed(2)}</td>
                                            <td><input type="number" name="ransum" value={rowForm.ransum} onChange={handleRowFormChange} style={{...st, minWidth: 45}} placeholder="0" /></td>
                                            <td style={{ fontSize: '0.8rem' }}>{liveStats.hd}</td>
                                            <td style={{ fontSize: '0.8rem' }}>{liveStats.kg1000}</td>
                                            <td style={{ fontSize: '0.8rem' }}>{liveStats.gButir}</td>
                                            <td style={{ fontSize: '0.8rem' }}>{liveStats.fcr}</td>
                                            <td>
                                                <div style={{ display: 'flex', gap: 4 }}>
                                                    <button className="btn btn-sm btn-primary" onClick={addRow} style={{ padding: '6px 8px' }}>Simpan</button>
                                                    <button className="btn btn-sm btn-secondary" onClick={() => setShowAddRow(false)} style={{ padding: '6px 8px' }}>Batal</button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })()
=======
                                ))
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

<<<<<<< HEAD
            {/* No Modal is used for Row Edit/Add anymore */}
=======
            {/* Add/Edit Row Modal */}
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
                                    <input name="tanggal" value={rowForm.tanggal} onChange={handleRowFormChange} type="date" />
                                </div>
                                <div className="form-group">
                                    <label>Kandang</label>
                                    <input value={currentKandang?.nama || '-'} type="text" disabled style={{ background: 'var(--gray-100)', cursor: 'not-allowed' }} />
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
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Butir</label>
                                    <input name="butir" value={rowForm.butir} onChange={handleRowFormChange} type="number" placeholder="1263" />
                                </div>
                                <div className="form-group">
                                    <label>Ransum (kg)</label>
                                    <input name="ransum" value={rowForm.ransum} onChange={handleRowFormChange} type="number" placeholder="177" />
                                </div>
                            </div>
                            <div style={{ marginTop: 8, marginBottom: 8 }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    🥚 Berat Telur Per Kategori (KG)
                                </span>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#6b7280' }}></span>Telur Putih (kg)</label>
                                    <input name="kg_putih" value={rowForm.kg_putih} onChange={handleRowFormChange} type="number" step="0.01" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#d97706' }}></span>Telur Krem (kg)</label>
                                    <input name="kg_krem" value={rowForm.kg_krem} onChange={handleRowFormChange} type="number" step="0.01" placeholder="0.0" />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>Telur BS (kg)</label>
                                    <input name="kg_bs" value={rowForm.kg_bs} onChange={handleRowFormChange} type="number" step="0.01" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></span>Telur Fresh (kg)</label>
                                    <input name="kg_fresh" value={rowForm.kg_fresh} onChange={handleRowFormChange} type="number" step="0.01" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#8b5cf6' }}></span>Telur Rusak (kg)</label>
                                    <input name="kg_rusak" value={rowForm.kg_rusak} onChange={handleRowFormChange} type="number" step="0.01" placeholder="0.0" />
                                </div>
                            </div>
                            <div style={{ padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <span style={{ color: 'var(--gray-500)' }}>⚖️ Total KG:</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-600)' }}>{calcTotalKg(rowForm).toFixed(2)} kg</span>
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--gray-400)' }}>
                                    💡 %HD, KG/1000, G/Butir, dan FCR dihitung otomatis dari total keseluruhan telur di atas.
                                </div>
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
>>>>>>> af0ed1c2863c6c48b3b672470ed393bfadc7b177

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

            {/* Edit Kandang Settings Modal */}
            {showEditKandang && (
                <div className="modal-overlay" onClick={() => setShowEditKandang(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
                        <div className="modal-header">
                            <h3>⚙️ Atur Kandang: {currentKandang?.nama}</h3>
                            <button onClick={() => setShowEditKandang(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ padding: '12px 16px', background: 'var(--amber-50, #fffbeb)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', color: 'var(--amber-700, #b45309)', marginBottom: 16 }}>
                                💡 Atur jumlah ayam awal, umur awal (minggu), dan tanggal mulai.  Umur dan jumlah ayam akan dihitung otomatis berdasarkan data ini.
                            </div>
                            <div className="form-group">
                                <label>Jumlah Ayam Awal (ekor)</label>
                                <input value={kandangForm.jumlah_awal} onChange={e => setKandangForm(p => ({ ...p, jumlah_awal: e.target.value }))} type="number" placeholder="Contoh: 1662" />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Umur Awal (minggu)</label>
                                    <input value={kandangForm.umur_awal} onChange={e => setKandangForm(p => ({ ...p, umur_awal: e.target.value }))} type="number" placeholder="Contoh: 20" />
                                </div>
                                <div className="form-group">
                                    <label>Tanggal Mulai</label>
                                    <input value={kandangForm.tanggal_mulai} onChange={e => setKandangForm(p => ({ ...p, tanggal_mulai: e.target.value }))} type="date" />
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowEditKandang(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={saveKandangSettings}>💾 Simpan</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
