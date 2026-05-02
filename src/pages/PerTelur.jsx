import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
    Egg, Save, Edit2, Trash2, Plus, X, Home,
    ChevronLeft, ChevronRight, Calendar, DollarSign, AlertCircle, ChevronDown, Clock, Scale, RefreshCw
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../data/mockData';
import {
    TELUR_TYPES, BULAN_LIST, TAHUN_DEFAULT, DEFAULT_PRICES,
    getPriceForDate, getSortedPriceEntries,
    getTodayStr, formatDateDisplay, calculateEntryRevenue, formatKg,
    loadKandangListAsync, loadDailyPricesAsync, saveDailyPriceAsync, deleteDailyPriceAsync
} from '../lib/priceHelper';
import { supabase } from '../lib/supabaseClient';
import FlowBar from '../components/FlowBar';

export default function PerTelur() {
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [tahun, setTahun] = useState(new Date().getFullYear());
    const [loading, setLoading] = useState(true);

    // Kandang list
    const [kandangList, setKandangList] = useState([]);
    const [activeKandang, setActiveKandang] = useState(0);
    const [showAddKandang, setShowAddKandang] = useState(false);
    const [namaKandangBaru, setNamaKandangBaru] = useState('');

    // Daily prices (per KG)
    const [dailyPrices, setDailyPrices] = useState({ [`${TAHUN_DEFAULT}-01-01`]: { ...DEFAULT_PRICES } });
    const [showPriceDropdown, setShowPriceDropdown] = useState(false);
    const [priceDate, setPriceDate] = useState(getTodayStr());
    const [priceForm, setPriceForm] = useState({ ...DEFAULT_PRICES });
    const priceDropdownRef = useRef(null);

    // Daily egg entry data (values in KG)
    const [eggEntries, setEggEntries] = useState({});

    // Add entry modal
    const [showAddEntry, setShowAddEntry] = useState(false);
    const [showEditEntry, setShowEditEntry] = useState(null);
    const emptyEntry = { tanggal: getTodayStr(), kantong: '', krem: '', bs: '', rusak: '', freshAwal: 0 };
    const [entryForm, setEntryForm] = useState({ ...emptyEntry });

    // ===== LOAD DATA FROM SUPABASE =====
    // Now reads from produksi_harian (kg_kantong, kg_krem, kg_bs, kg_fresh) as single source of truth
    const loadAllData = useCallback(async () => {
        setLoading(true);
        const [kandangs, prices] = await Promise.all([
            loadKandangListAsync(),
            loadDailyPricesAsync()
        ]);
        setKandangList(kandangs);
        setDailyPrices(prices);

        // Load egg data from produksi_harian
        if (supabase && kandangs.length > 0) {
            const { data, error } = await supabase.from('produksi_harian').select('*').order('tanggal');
            if (!error && data) {
                const entries = {};
                data.forEach(row => {
                    const kId = row.kandang_id;
                    const d = new Date(row.tanggal);
                    const m = d.getMonth();
                    if (!entries[kId]) entries[kId] = {};
                    if (!entries[kId][m]) entries[kId][m] = [];
                    entries[kId][m].push({
                        id: row.id,
                        tanggal: row.tanggal,
                        kantong: parseFloat(row.kg_kantong) || 0,
                        krem: parseFloat(row.kg_krem) || 0,
                        bs: parseFloat(row.kg_bs) || 0,
                        fresh: parseFloat(row.kg_fresh) || 0,
                        rusak: parseFloat(row.kg_rusak) || 0,
                    });
                });
                setEggEntries(entries);
            }
        }
        setLoading(false);
    }, []);

    useEffect(() => { loadAllData(); }, [loadAllData]);

    // When priceDate changes, populate the form
    useEffect(() => {
        const effectivePrice = getPriceForDate(dailyPrices, priceDate);
        setPriceForm(effectivePrice);
    }, [priceDate, dailyPrices]);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClick(e) {
            if (priceDropdownRef.current && !priceDropdownRef.current.contains(e.target)) {
                setShowPriceDropdown(false);
            }
        }
        if (showPriceDropdown) {
            document.addEventListener('mousedown', handleClick);
            return () => document.removeEventListener('mousedown', handleClick);
        }
    }, [showPriceDropdown]);

    // ===== SAVE FUNCTIONS =====
    const handleSavePrice = async () => {
        const priceObj = {
            kantong: parseInt(priceForm.kantong) || 0,
            krem: parseInt(priceForm.krem) || 0,
            bs: parseInt(priceForm.bs) || 0,
            fresh: parseInt(priceForm.fresh) || 0,
        };
        await saveDailyPriceAsync(priceDate, priceObj);
        setDailyPrices(prev => ({ ...prev, [priceDate]: priceObj }));
    };

    const handleDeletePrice = async (dateStr) => {
        if (Object.keys(dailyPrices).length <= 1) return alert('Minimal harus ada 1 harga');
        if (!confirm(`Hapus harga tanggal ${formatDateDisplay(dateStr)}?`)) return;
        await deleteDailyPriceAsync(dateStr);
        setDailyPrices(prev => {
            const newPrices = { ...prev };
            delete newPrices[dateStr];
            return newPrices;
        });
    };

    const saveKandangList = async (newList) => {
        setKandangList(newList);
    };

    // ===== CURRENT DATA =====
    const currentKandang = kandangList[activeKandang];
    const currentEntries = (currentKandang && eggEntries[currentKandang.id] && eggEntries[currentKandang.id][bulan]) || [];

    const sortedEntries = useMemo(() => {
        return [...currentEntries].sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
    }, [currentEntries]);

    const priceHistory = useMemo(() => getSortedPriceEntries(dailyPrices), [dailyPrices]);
    const todayPrice = useMemo(() => getPriceForDate(dailyPrices, getTodayStr()), [dailyPrices]);

    // ===== ENTRY HANDLERS =====
    // Ambil kg_fresh dari produksi_harian untuk digunakan sebagai freshAwal
    const fetchFreshAwal = async (tanggal, kandangId) => {
        if (!supabase || !kandangId || !tanggal) return 0;
        const { data } = await supabase.from('produksi_harian')
            .select('kg_fresh, kg_kantong, kg_krem, kg_bs, kg_rusak')
            .eq('kandang_id', kandangId)
            .eq('tanggal', tanggal)
            .maybeSingle();
        if (data) {
            // kg_fresh mungkin sudah dikurangi jika PerTelur pernah diinput
            // freshAwal = kg_fresh (sisa) + kg_kantong + kg_krem + kg_bs (yang sudah terkategorisasi)
            const freshawal = (parseFloat(data.kg_fresh) || 0) + (parseFloat(data.kg_kantong) || 0) + (parseFloat(data.kg_krem) || 0) + (parseFloat(data.kg_bs) || 0) + (parseFloat(data.kg_rusak) || 0);
            return freshawal;
        }
        return 0;
    };

    const handleFormChange = async (e) => {
        const { name, value } = e.target;
        if (name === 'tanggal' && currentKandang) {
            // Saat tanggal diubah, fetch ulang freshAwal dari ProduksiKandang
            const freshAwal = await fetchFreshAwal(value, currentKandang.id);
            setEntryForm(prev => ({ ...prev, [name]: value, freshAwal }));
        } else {
            // freshAwal juga bisa diubah manual lewat input
            setEntryForm(prev => ({ ...prev, [name]: value }));
        }
    };

    // Refresh manual freshAwal dari DB
    const refreshFreshAwal = async () => {
        if (!currentKandang || !entryForm.tanggal) return;
        const freshAwal = await fetchFreshAwal(entryForm.tanggal, currentKandang.id);
        setEntryForm(prev => ({ ...prev, freshAwal }));
    };

    const addEntry = async () => {
        if (!currentKandang || !supabase) return;
        const kantong = parseFloat(entryForm.kantong) || 0;
        const krem = parseFloat(entryForm.krem) || 0;
        const bs = parseFloat(entryForm.bs) || 0;
        const rusak = parseFloat(entryForm.rusak) || 0;

        // Check if produksi_harian row exists for this kandang+date
        const { data: existing } = await supabase.from('produksi_harian')
            .select('id, kg_fresh, kg_rusak')
            .eq('kandang_id', currentKandang.id)
            .eq('tanggal', entryForm.tanggal)
            .maybeSingle();

        // kg_fresh awal dari ProduksiKandang (stok fresh sebelum dikategorikan)
        // Utamakan entryForm.freshAwal yang sudah dihitung benar oleh fetchFreshAwal
        // (freshAwal = kg_fresh_sisa + kantong + krem + bs — rekonstruksi nilai awal)
        const kgFreshAwal = parseFloat(entryForm.freshAwal) || parseFloat(existing?.kg_fresh) || 0;
        
        // Sisa fresh = fresh_awal - (kantong + krem + bs) yang sudah dikategorikan
        const freshSisa = Math.max(0, kgFreshAwal - kantong - krem - bs - rusak);
        const totalKg = kantong + krem + bs + freshSisa + rusak;

        let result;
        if (existing) {
            // Update existing row — fresh dikurangi otomatis oleh kategorisasi
            result = await supabase.from('produksi_harian').update({
                kg_kantong: kantong, kg_krem: krem, kg_bs: bs, kg_fresh: freshSisa, kg: totalKg
            }).eq('id', existing.id).select();
        } else {
            // Insert new row (tidak ada record ProduksiKandang sebelumnya)
            result = await supabase.from('produksi_harian').insert({
                kandang_id: currentKandang.id,
                tanggal: entryForm.tanggal,
                kg_kantong: kantong, kg_krem: krem, kg_bs: bs, kg_fresh: freshSisa, kg_rusak: 0, kg: totalKg,
                butir: 0, pakan: 0, mati: 0, afkir: 0
            }).select();
        }

        const { data, error } = result;
        if (!error && data && data.length > 0) {
            const newEntry = {
                id: data[0].id,
                tanggal: data[0].tanggal,
                kantong: parseFloat(data[0].kg_kantong) || 0,
                krem: parseFloat(data[0].kg_krem) || 0,
                bs: parseFloat(data[0].kg_bs) || 0,
                fresh: parseFloat(data[0].kg_fresh) || 0,
                rusak: parseFloat(data[0].kg_rusak) || 0,
                // Simpan freshAwal agar ditampilkan di tabel
                freshAwal: kgFreshAwal,
            };
            setEggEntries(prev => {
                const newData = { ...prev };
                if (!newData[currentKandang.id]) newData[currentKandang.id] = {};
                if (!newData[currentKandang.id][bulan]) newData[currentKandang.id][bulan] = [];
                // Ganti entry yang ada tanggalnya sama, atau tambah baru
                const existing2 = newData[currentKandang.id][bulan].findIndex(e => e.id === newEntry.id);
                if (existing2 >= 0) {
                    newData[currentKandang.id][bulan][existing2] = newEntry;
                } else {
                    newData[currentKandang.id][bulan] = [...newData[currentKandang.id][bulan], newEntry];
                }
                return newData;
            });
            setEntryForm({ ...emptyEntry });
            setShowAddEntry(false);
        } else if (error) {
            alert('Gagal menyimpan: ' + error.message);
        }
    };

    const updateEntry = async () => {
        if (!currentKandang || showEditEntry === null || !supabase) return;
        const entry = currentEntries[showEditEntry];
        const kantong = parseFloat(entryForm.kantong) || 0;
        const krem = parseFloat(entryForm.krem) || 0;
        const bs = parseFloat(entryForm.bs) || 0;
        const rusak = parseFloat(entryForm.rusak) || 0;

        // kg_fresh awal tersimpan di entryForm.freshAwal (diisi saat startEdit)
        const kgFreshAwal = parseFloat(entryForm.freshAwal) || entry.freshAwal || 0;
        // Hitung ulang sisa fresh
        const freshSisa = Math.max(0, kgFreshAwal - kantong - krem - bs - rusak);
        const totalKg = kantong + krem + bs + freshSisa + rusak;

        const { error } = await supabase.from('produksi_harian').update({
            tanggal: entryForm.tanggal,
            kg_kantong: kantong, kg_krem: krem, kg_bs: bs, kg_fresh: freshSisa, kg_rusak: rusak, kg: totalKg
        }).eq('id', entry.id);

        if (!error) {
            setEggEntries(prev => {
                const newData = { ...prev };
                const entries = [...(newData[currentKandang.id][bulan] || [])];
                entries[showEditEntry] = {
                    ...entries[showEditEntry],
                    tanggal: entryForm.tanggal,
                    kantong,
                    krem,
                    bs,
                    fresh: freshSisa,
                    rusak,
                    freshAwal: kgFreshAwal,
                };
                newData[currentKandang.id][bulan] = entries;
                return newData;
            });
            setEntryForm({ ...emptyEntry });
            setShowEditEntry(null);
        } else {
            alert('Gagal update: ' + error.message);
        }
    };

    const deleteEntry = async (idx) => {
        if (!confirm('Hapus data telur ini? (Data produksi harian juga akan dihapus)') || !supabase) return;
        const entry = currentEntries[idx];
        const { error } = await supabase.from('produksi_harian').delete().eq('id', entry.id);
        if (!error) {
            setEggEntries(prev => {
                const newData = { ...prev };
                newData[currentKandang.id][bulan] = newData[currentKandang.id][bulan].filter(e => e.id !== entry.id);
                return newData;
            });
        }
    };

    const startEdit = async (idx) => {
        const entry = currentEntries[idx];
        // Ambil kg_fresh awal dari record produksi_harian untuk kalkulasi sisa fresh
        // freshAwal = fresh_sisa + kantong + krem + bs (rekonstruksi dari data yang ada)
        // atau, jika tersimpan di entry.freshAwal, gunakan itu
        let freshAwal = entry.freshAwal || 0;
        if (!freshAwal && supabase) {
            // Coba reconstruction: freshAwal = kg_fresh_saat_ini + kantong + krem + bs
            // Karena kg_fresh sudah dikurangi, kita perlu rekonstruksi
            freshAwal = (entry.fresh || 0) + (entry.kantong || 0) + (entry.krem || 0) + (entry.bs || 0) + (entry.rusak || 0);
        }
        setEntryForm({
            tanggal: entry.tanggal,
            kantong: String(entry.kantong || 0),
            krem: String(entry.krem || 0),
            bs: String(entry.bs || 0),
            rusak: String(entry.rusak || 0),
            freshAwal: freshAwal,
        });
        setShowEditEntry(idx);
    };

    // ===== KANDANG =====
    const addKandang = async () => {
        if (!namaKandangBaru.trim() || !supabase) return;
        const { data, error } = await supabase.from('kandang').insert({
            nama: namaKandangBaru.trim().toUpperCase(),
            is_active: true,
        }).select();
        if (!error && data) {
            setKandangList(prev => [...prev, ...data]);
            setNamaKandangBaru('');
            setShowAddKandang(false);
            setActiveKandang(kandangList.length);
        }
    };

    const deleteKandang = async (idx) => {
        if (kandangList.length <= 1) return alert('Minimal harus ada 1 kandang');
        if (!confirm(`Hapus kandang "${kandangList[idx].nama}" dan semua data telurnya?`) || !supabase) return;
        const kId = kandangList[idx].id;
        await supabase.from('kandang').update({ is_active: false }).eq('id', kId);
        const newList = kandangList.filter((_, i) => i !== idx);
        setKandangList(newList);
        if (activeKandang >= newList.length) setActiveKandang(newList.length - 1);
        else if (activeKandang === idx) setActiveKandang(0);
    };

    // ===== COMPUTED TOTALS (in KG) =====
    const kandangTotals = useMemo(() => {
        const t = { kantong: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total: 0 };
        if (!currentEntries) return t;
        currentEntries.forEach(e => {
            t.kantong += parseFloat(e.kantong) || 0;
            t.krem += parseFloat(e.krem) || 0;
            t.bs += parseFloat(e.bs) || 0;
            t.fresh += parseFloat(e.fresh) || 0;
            t.rusak += parseFloat(e.rusak) || 0;
        });
        t.total = t.kantong + t.krem + t.bs + t.fresh + t.rusak;
        return t;
    }, [currentEntries]);

    const allKandangTotals = useMemo(() => {
        const t = { kantong: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total: 0 };
        kandangList.forEach(k => {
            const entries = eggEntries[k.id]?.[bulan] || [];
            entries.forEach(e => {
                t.kantong += parseFloat(e.kantong) || 0;
                t.krem += parseFloat(e.krem) || 0;
                t.bs += parseFloat(e.bs) || 0;
                t.fresh += parseFloat(e.fresh) || 0;
            t.rusak += parseFloat(e.rusak) || 0;
            });
        });
        t.total = t.kantong + t.krem + t.bs + t.fresh + t.rusak;
        return t;
    }, [kandangList, eggEntries, bulan]);

    const kandangRevenue = useMemo(() => {
        return currentEntries.reduce((sum, e) => sum + calculateEntryRevenue(e, dailyPrices), 0);
    }, [currentEntries, dailyPrices]);

    const totalRevenue = useMemo(() => {
        let rev = 0;
        kandangList.forEach(k => {
            const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
            entries.forEach(e => { rev += calculateEntryRevenue(e, dailyPrices); });
        });
        return rev;
    }, [eggEntries, bulan, kandangList, dailyPrices]);

    const entryFormPrice = useMemo(() => {
        return getPriceForDate(dailyPrices, entryForm.tanggal || getTodayStr());
    }, [dailyPrices, entryForm.tanggal]);

    // Sisa fresh = freshAwal - (kantong + krem + bs) yang dikategorikan
    const modalFreshSisa = useMemo(() => {
        const kantong = parseFloat(entryForm.kantong) || 0;
        const krem = parseFloat(entryForm.krem) || 0;
        const bs = parseFloat(entryForm.bs) || 0;
        const rusak = parseFloat(entryForm.rusak) || 0;
        const freshAwal = parseFloat(entryForm.freshAwal) || 0;
        return Math.max(0, freshAwal - kantong - krem - bs - rusak);
    }, [entryForm]);

    const modalTotalKg = useMemo(() => {
        return (parseFloat(entryForm.kantong) || 0) + (parseFloat(entryForm.krem) || 0) + (parseFloat(entryForm.bs) || 0) + (parseFloat(entryForm.rusak) || 0) + modalFreshSisa;
    }, [entryForm, modalFreshSisa]);

    const entryFormRevenue = useMemo(() => {
        return ((parseFloat(entryForm.kantong) || 0) * entryFormPrice.kantong) +
            ((parseFloat(entryForm.krem) || 0) * entryFormPrice.krem) +
            ((parseFloat(entryForm.bs) || 0) * entryFormPrice.bs) +
            ((parseFloat(entryForm.rusak) || 0) * entryFormPrice.rusak) +
            (modalFreshSisa * entryFormPrice.fresh);
    }, [entryForm, entryFormPrice, modalFreshSisa]);

    return (
        <div>
            <FlowBar activeStep={2} />

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🥚 Produksi Telur Per Kategori</h2>
                        <p>Input harian telur per KG dari 4 kategori dengan harga dinamis per tanggal</p>
                    </div>
                    <div className="page-header-actions">
                        <div style={{ position: 'relative' }} ref={priceDropdownRef}>
                            <button className={`btn ${showPriceDropdown ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setShowPriceDropdown(v => !v)}>
                                <DollarSign size={16} /> Atur Harga/KG
                                <ChevronDown size={14} style={{ marginLeft: 4, transform: showPriceDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                            </button>

                            {showPriceDropdown && (
                                <div className="price-dropdown">
                                    <div className="price-dropdown-header">
                                        <DollarSign size={18} />
                                        <span>Atur Harga Telur per KG per Tanggal</span>
                                    </div>
                                    <div className="price-today-summary">
                                        <div className="price-today-label"><Clock size={14} /> Harga Hari Ini ({formatDateDisplay(getTodayStr())})</div>
                                        <div className="price-today-values">
                                            {TELUR_TYPES.map(t => (
                                                <div key={t.key} className="price-today-item">
                                                    <span>{t.emoji}</span>
                                                    <span>{formatCurrency(todayPrice[t.key])}/kg</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="price-form-section">
                                        <div className="form-group" style={{ marginBottom: 12 }}>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <Calendar size={14} /> Tanggal Berlaku
                                            </label>
                                            <input type="date" value={priceDate} onChange={e => setPriceDate(e.target.value)} style={{ cursor: 'pointer' }} />
                                        </div>
                                        <div className="price-inputs-grid">
                                            {TELUR_TYPES.map(t => (
                                                <div key={t.key} className="price-input-item">
                                                    <label>
                                                        <span className="price-dot" style={{ background: t.colorDark }} />
                                                        {t.emoji} {t.label} /kg
                                                    </label>
                                                    <div className="price-input-wrap">
                                                        <span>Rp</span>
                                                        <input type="number" value={priceForm[t.key]} onChange={e => setPriceForm(prev => ({ ...prev, [t.key]: e.target.value }))} min="0" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={handleSavePrice}>
                                            <Save size={14} /> Simpan Harga untuk {formatDateDisplay(priceDate)}
                                        </button>
                                    </div>
                                    <div className="price-history-section">
                                        <div className="price-history-title"><Clock size={14} /> Riwayat Harga ({priceHistory.length})</div>
                                        <div className="price-history-list">
                                            {priceHistory.map(p => (
                                                <div key={p.date} className="price-history-row">
                                                    <div className="price-history-date">{formatDateDisplay(p.date)}</div>
                                                    <div className="price-history-values">
                                                        <span title="Kantong/kg">⚪{formatNumber(p.kantong)}</span>
                                                        <span title="Krem/kg">🥚{formatNumber(p.krem)}</span>
                                                        <span title="BS/kg">🔴{formatNumber(p.bs)}</span>
                                                        <span title="Fresh/kg">🟢{formatNumber(p.fresh)}</span>
                                                    </div>
                                                    <button className="price-history-delete" onClick={() => handleDeletePrice(p.date)} title="Hapus harga">
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="price-dropdown-hint">
                                        <AlertCircle size={13} /> Harga per KG berlaku mulai tanggal yang dipilih hingga ada harga baru.
                                    </div>
                                </div>
                            )}
                        </div>
                        <button className="btn btn-primary" onClick={async () => {
                            const today = getTodayStr();
                            const freshAwal = currentKandang ? await fetchFreshAwal(today, currentKandang.id) : 0;
                            setEntryForm({ ...emptyEntry, tanggal: today, freshAwal });
                            setShowAddEntry(true);
                        }}>
                            <Plus size={16} /> Tambah Data
                        </button>
                    </div>
                </div>
            </div>

            {/* Month Navigation */}
            <div className="produksi-month-nav">
                <button className="btn btn-secondary btn-sm" onClick={() => { if (bulan === 0) { setTahun(t => t - 1); setBulan(11); } else setBulan(b => b - 1); }}><ChevronLeft size={16} /></button>
                <div className="produksi-month-label"><Calendar size={18} /><span>{BULAN_LIST[bulan]} {tahun}</span></div>
                <button className="btn btn-secondary btn-sm" onClick={() => { if (bulan === 11) { setTahun(t => t + 1); setBulan(0); } else setBulan(b => b + 1); }}><ChevronRight size={16} /></button>
            </div>

            {/* Price Cards */}
            <div className="egg-price-cards">
                {TELUR_TYPES.map(type => {
                    const qty = allKandangTotals[type.key];
                    const revenue = qty * todayPrice[type.key];
                    return (
                        <div className="egg-price-card" key={type.key} style={{ borderColor: type.color }}>
                            <div className="egg-price-card-emoji">{type.emoji}</div>
                            <div className="egg-price-card-info">
                                <div className="egg-price-card-label">{type.label}</div>
                                <div className="egg-price-card-price">{formatCurrency(todayPrice[type.key])}/kg</div>
                                <div className="egg-price-card-count">{formatKg(qty)} kg</div>
                            </div>
                            <div className="egg-price-card-revenue">{formatCurrency(revenue)}</div>
                        </div>
                    );
                })}
            </div>

            {/* Summary Bar */}
            <div className="egg-summary-bar">
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Total Semua Telur</span>
                    <span className="egg-summary-value"><Scale size={16} style={{ marginRight: 6 }} />{formatKg(allKandangTotals.total)} kg</span>
                </div>
                <div className="egg-summary-divider" />
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Estimasi Pendapatan (harga/kg harian)</span>
                    <span className="egg-summary-value" style={{ color: 'white' }}>{formatCurrency(totalRevenue)}</span>
                </div>
            </div>

            {/* Kandang Tabs */}
            <div className="produksi-kandang-tabs-wrapper">
                <div className="produksi-kandang-tabs">
                    {kandangList.map((k, idx) => (
                        <div key={k.id} className={`produksi-kandang-tab ${activeKandang === idx ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
                            <button style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit' }} onClick={() => setActiveKandang(idx)}>
                                <Home size={14} /> {k.nama}
                            </button>
                            <button className="kandang-delete-btn" onClick={(e) => { e.stopPropagation(); deleteKandang(idx); }} title={`Hapus ${k.nama}`}>
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                    <button className="produksi-kandang-tab add-tab" onClick={() => setShowAddKandang(true)}><Plus size={14} /></button>
                </div>
            </div>

            {/* Current Kandang Stats */}
            {currentKandang && (
                <div className="stats-grid pertelur-stats-grid">
                    <div className="stat-card green"><div className="stat-icon green"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Stock Dapat Dijual</div><div className="stat-value">{formatKg(kandangTotals.total)} kg</div></div></div>
                    <div className="stat-card gray"><div className="stat-icon gray"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Kantong</div><div className="stat-value">{formatKg(kandangTotals.kantong)} kg</div></div></div>
                    <div className="stat-card amber"><div className="stat-icon amber"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Krem</div><div className="stat-value">{formatKg(kandangTotals.krem)} kg</div></div></div>
                    <div className="stat-card red"><div className="stat-icon red"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">BS</div><div className="stat-value">{formatKg(kandangTotals.bs)} kg</div></div></div>
                    <div className="stat-card blue"><div className="stat-icon blue"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Fresh</div><div className="stat-value">{formatKg(kandangTotals.fresh)} kg</div></div></div>
                    <div className="stat-card purple"><div className="stat-icon purple"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Rusak</div><div className="stat-value">{formatKg(kandangTotals.rusak)} kg</div></div></div>
                    <div className="stat-card purple"><div className="stat-icon purple"><DollarSign size={20} /></div><div className="stat-content"><div className="stat-label">Pendapatan</div><div className="stat-value" style={{ fontSize: '1.1rem' }}>{formatCurrency(kandangRevenue)}</div></div></div>
                </div>
            )}

            {/* Data Table */}
            <div className="data-table-card" style={{ marginTop: 16 }}>
                <div className="data-table-header">
                    <h3>📊 Data Telur Harian (KG) — <span style={{ color: 'var(--primary-600)' }}>{currentKandang?.nama}</span> — {BULAN_LIST[bulan]}</h3>
                    <span className="badge badge-green">{sortedEntries.length} data</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th><th>Tanggal</th>
                                <th style={{ background: '#f8f8f8' }}>⚪ Kantong (kg)</th>
                                <th style={{ background: '#fffbeb' }}>🥚 Krem (kg)</th>
                                <th style={{ background: '#fef2f2' }}>🔴 BS (kg)</th>
                                <th style={{ background: '#f5fff8' }}>🟢 Fresh (kg)</th>
                                <th style={{ background: '#f5eacb' }}>🟤 Rusak (kg)</th>
                                <th>Total (kg)</th>
                                <th>Estimasi Pendapatan</th><th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}><RefreshCw size={18} className="spin-icon" style={{ marginRight: 8 }} />Memuat data...</td></tr>
                            ) : sortedEntries.length === 0 ? (
                                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>Belum ada data telur untuk bulan ini. Klik "Tambah Data" untuk memulai.</td></tr>
                            ) : (
                                sortedEntries.map((entry, idx) => {
                                    const rowTotal = (parseFloat(entry.kantong) || 0) + (parseFloat(entry.krem) || 0) + (parseFloat(entry.bs) || 0) + (parseFloat(entry.fresh) || 0) + (parseFloat(entry.rusak) || 0);
                                    const rowPrice = getPriceForDate(dailyPrices, entry.tanggal);
                                    const rowRevenue = calculateEntryRevenue(entry, dailyPrices);
                                    const originalIdx = currentEntries.findIndex(e => e.id === entry.id);
                                    return (
                                        <tr key={entry.id}>
                                            <td>{idx + 1}</td>
                                            <td style={{ fontWeight: 500 }}>{formatDateDisplay(entry.tanggal)}</td>
                                            <td style={{ background: '#fafafa', fontWeight: 500 }}>{formatKg(entry.kantong)}</td>
                                            <td style={{ background: '#fffef5', fontWeight: 500 }}>{formatKg(entry.krem)}</td>
                                            <td style={{ background: '#fef2f2', fontWeight: 500 }}>{formatKg(entry.bs)}</td>
                                            <td style={{ background: '#f5fff8', fontWeight: 500 }}>{formatKg(entry.fresh)}</td>
                                            <td style={{ background: '#f5eacb', fontWeight: 500 }}>{formatKg(entry.rusak)}</td>
                                            <td style={{ fontWeight: 700 }}>{formatKg(rowTotal)}</td>
                                            <td style={{ fontWeight: 600, color: 'var(--green-600)' }}>{formatCurrency(rowRevenue)}</td>
                                            <td>
                                                <div style={{ display: 'flex', gap: 4 }}>
                                                    <button className="btn btn-sm btn-secondary" onClick={() => startEdit(originalIdx)}><Edit2 size={13} /></button>
                                                    <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => deleteEntry(originalIdx)}><Trash2 size={13} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                        {sortedEntries.length > 0 && (
                            <tfoot>
                                <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                                    <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                    <td style={{ background: '#f0f0f0' }}>{formatKg(kandangTotals.kantong)}</td>
                                    <td style={{ background: '#fef9e0' }}>{formatKg(kandangTotals.krem)}</td>
                                    <td style={{ background: '#fce8e8' }}>{formatKg(kandangTotals.bs)}</td>
                                    <td style={{ background: '#e8fce8' }}>{formatKg(kandangTotals.fresh)}</td>
                                    <td style={{ background: '#f8efd0' }}>{formatKg(kandangTotals.rusak)}</td>
                                    <td>{formatKg(kandangTotals.total)}</td>
                                    <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(kandangRevenue)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>

            {/* Summary all kandang */}
            <div className="data-table-card" style={{ marginTop: 24 }}>
                <div className="data-table-header">
                    <h3>📋 Ringkasan Semua Kandang — {BULAN_LIST[bulan]}</h3>
                    <span className="badge badge-green">{kandangList.length} Kandang</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead><tr><th>No</th><th>Kandang</th><th style={{ background: '#f8f8f8' }}>⚪ Kantong (kg)</th><th style={{ background: '#fffbeb' }}>🥚 Krem (kg)</th><th style={{ background: '#fef2f2' }}>🔴 BS (kg)</th><th style={{ background: '#f0fdf4' }}>🟢 Fresh (kg)</th><th style={{ background: '#f5eacb' }}>🟤 Rusak (kg)</th><th>Total (kg)</th><th>Pendapatan</th></tr></thead>
                        <tbody>
                            {kandangList.map((k, idx) => {
                                const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
                                const kt = { kantong: 0, krem: 0, bs: 0, fresh: 0, rusak: 0 };
                                entries.forEach(e => { 
                                    kt.kantong += parseFloat(e.kantong) || 0; 
                                    kt.krem += parseFloat(e.krem) || 0; 
                                    kt.bs += parseFloat(e.bs) || 0; 
                                    kt.fresh += parseFloat(e.fresh) || 0; 
                                    kt.rusak += parseFloat(e.rusak) || 0; 
                                });
                                const kTotal = kt.kantong + kt.krem + kt.bs + kt.fresh + kt.rusak;
                                const kRev = entries.reduce((sum, e) => sum + calculateEntryRevenue(e, dailyPrices), 0);
                                return (
                                    <tr key={k.id} style={{ cursor: 'pointer', background: activeKandang === idx ? 'var(--primary-50)' : undefined }} onClick={() => setActiveKandang(idx)}>
                                        <td>{idx + 1}</td><td style={{ fontWeight: 600 }}>{k.nama}</td>
                                        <td style={{ background: '#fafafa', fontWeight: 500 }}>{formatKg(kt.kantong)}</td>
                                        <td style={{ background: '#fffef5', fontWeight: 500 }}>{formatKg(kt.krem)}</td>
                                        <td style={{ background: '#fff8f8', fontWeight: 500 }}>{formatKg(kt.bs)}</td>
                                        <td style={{ background: '#f5fff8', fontWeight: 500 }}>{formatKg(kt.fresh)}</td>
                                        <td style={{ background: '#f5eacb', fontWeight: 500 }}>{formatKg(kt.rusak)}</td>
                                        <td style={{ fontWeight: 700 }}>{formatKg(kTotal)}</td>
                                        <td style={{ fontWeight: 600, color: 'var(--green-600)' }}>{formatCurrency(kRev)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                                <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                <td style={{ background: '#f0f0f0' }}>{formatKg(allKandangTotals.kantong)}</td>
                                <td style={{ background: '#fef9e0' }}>{formatKg(allKandangTotals.krem)}</td>
                                <td style={{ background: '#fce8e8' }}>{formatKg(allKandangTotals.bs)}</td>
                                <td style={{ background: '#e8fce8' }}>{formatKg(allKandangTotals.fresh)}</td>
                                <td style={{ background: '#f8efd0' }}>{formatKg(allKandangTotals.rusak)}</td>
                                <td>{formatKg(allKandangTotals.total)}</td>
                                <td style={{ color: 'var(--green-600)' }}>{formatCurrency(totalRevenue)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* Egg Distribution Visual */}
            <div className="egg-distribution-card" style={{ marginTop: 24 }}>
                <h3 style={{ marginBottom: 20 }}>📈 Distribusi Telur (KG) — {BULAN_LIST[bulan]}</h3>
                <div className="egg-distribution-bar">
                    {allKandangTotals.total > 0 && TELUR_TYPES.map(type => {
                        const pct = ((allKandangTotals[type.key] / allKandangTotals.total) * 100).toFixed(1);
                        return (
                            <div key={type.key} className="egg-dist-segment" style={{ width: `${pct}%`, background: type.colorDark, minWidth: pct > 0 ? 40 : 0 }} title={`${type.label}: ${pct}%`}>
                                <span>{type.emoji} {pct}%</span>
                            </div>
                        );
                    })}
                </div>
                <div className="egg-distribution-legend">
                    {TELUR_TYPES.map(type => (
                        <div className="egg-dist-legend-item" key={type.key}>
                            <div className="egg-dist-dot" style={{ background: type.colorDark }} />
                            <span>{type.label}</span>
                            <span className="egg-dist-pct">{allKandangTotals.total > 0 ? ((allKandangTotals[type.key] / allKandangTotals.total) * 100).toFixed(1) : 0}%</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>({formatKg(allKandangTotals[type.key])} kg)</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ===== MODALS ===== */}

            {/* Add/Edit Entry Modal */}
            {(showAddEntry || showEditEntry !== null) && (
                <div className="modal-overlay" onClick={() => { setShowAddEntry(false); setShowEditEntry(null); }}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
                        <div className="modal-header">
                            <h3>{showEditEntry !== null ? '✏️ Edit Data Telur' : '🥚 Tambah Data Telur Masuk (KG)'}</h3>
                            <button onClick={() => { setShowAddEntry(false); setShowEditEntry(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ padding: '12px 16px', background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
                                <Home size={18} color="var(--primary-600)" />
                                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--primary-700)' }}>Kandang: {currentKandang?.nama}</span>
                            </div>
                            <div className="form-group">
                                <label>📅 Tanggal</label>
                                <input name="tanggal" value={entryForm.tanggal} onChange={handleFormChange} type="date" style={{ cursor: 'pointer' }} />
                            </div>
                            <div style={{ marginTop: 8, padding: '10px 14px', background: '#fffbeb', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gray-600)' }}>💰 Harga/KG berlaku ({formatDateDisplay(entryForm.tanggal)}):</span>
                                <div style={{ display: 'flex', gap: 10, fontSize: '0.78rem', fontWeight: 600 }}>
                                    <span>⚪ {formatCurrency(entryFormPrice.kantong)}/kg</span>
                                    <span>🥚 {formatCurrency(entryFormPrice.krem)}/kg</span>
                                    <span>🔴 {formatCurrency(entryFormPrice.bs)}/kg</span>
                                    <span>🟤 {formatCurrency(entryFormPrice.rusak)}/kg</span>
                                    <span>🟢 {formatCurrency(entryFormPrice.fresh)}/kg</span>
                                </div>
                            </div>

                            {/* Info & Input Fresh Awal dari ProduksiKandang */}
                            <div style={{ marginTop: 10, padding: '12px 14px', background: parseFloat(entryForm.freshAwal) > 0 ? '#f0fdf4' : '#fef9c3', border: `1px solid ${parseFloat(entryForm.freshAwal) > 0 ? '#86efac' : '#fde047'}`, borderRadius: 'var(--radius-sm)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <div>
                                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: parseFloat(entryForm.freshAwal) > 0 ? '#15803d' : '#92400e' }}>
                                            🟢 Fresh Awal (dari Produksi Kandang)
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: 2 }}>
                                            {parseFloat(entryForm.freshAwal) > 0
                                                ? 'Otomatis dari data Produksi Kandang. Bisa diedit manual jika perlu.'
                                                : '⚠️ Tidak ditemukan data Fresh untuk tanggal ini. Isi manual atau ganti tanggal.'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={refreshFreshAwal}
                                        style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#e0f2fe', border: '1px solid #7dd3fc', borderRadius: 6, color: '#0369a1', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                        title="Ambil ulang fresh dari Produksi Kandang"
                                    >
                                        🔄 Refresh
                                    </button>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <input
                                        name="freshAwal"
                                        type="number"
                                        min="0"
                                        step="0.1"
                                        value={entryForm.freshAwal || ''}
                                        onChange={handleFormChange}
                                        placeholder="Masukkan fresh awal (kg)..."
                                        style={{ flex: 1, padding: '7px 10px', border: '1px solid #86efac', borderRadius: 6, fontSize: '0.9rem', fontWeight: 600, background: 'white' }}
                                    />
                                    <span style={{ fontSize: '0.8rem', color: '#6b7280', whiteSpace: 'nowrap' }}>kg</span>
                                    {parseFloat(entryForm.freshAwal) > 0 && (
                                        <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Sisa Fresh:</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: modalFreshSisa >= 0 ? '#15803d' : '#dc2626' }}>
                                                {formatKg(modalFreshSisa)} kg
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ marginTop: 14, marginBottom: 8 }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Scale size={14} /> Input Kategori Telur (KG)
                                </span>
                                <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: 2 }}>
                                    Fresh sisa akan dihitung otomatis = Fresh awal − (Kantong + Krem + BS)
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#6b7280' }}></span>Telur Kantong (kg)</label>
                                    <input name="kantong" value={entryForm.kantong} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#d97706' }}></span>Telur Krem (kg)</label>
                                    <input name="krem" value={entryForm.krem} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>Telur BS (kg)</label>
                                    <input name="bs" value={entryForm.bs} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#8b5cf6' }}></span>Telur Rusak (kg)</label>
                                    <input name="rusak" value={entryForm.rusak} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                            </div>
                            <div className="form-group" style={{marginTop: 8}}>
                                {/* Fresh otomatis — hanya preview */}
                                <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></span>Fresh Sisa (otomatis)</label>
                                <div style={{ padding: '8px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6, fontWeight: 700, color: '#15803d', fontSize: '0.95rem' }}>
                                    {formatKg(modalFreshSisa)} kg
                                    <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 400 }}>dihitung otomatis</div>
                                </div>
                            </div>
                            <div style={{ marginTop: 15, padding: 15, background: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                                    <span style={{ color: 'var(--gray-500)', fontWeight: 500 }}>⚖️ Total (Kantong + Krem + BS + Rusak + Fresh Sisa)</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>{formatKg(modalTotalKg)} kg</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>💰 Estimasi Pendapatan:</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-600)' }}>{formatCurrency(entryFormRevenue)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => { setShowAddEntry(false); setShowEditEntry(null); }}>Batal</button>
                            <button className="btn btn-primary" onClick={showEditEntry !== null ? updateEntry : addEntry}>
                                {showEditEntry !== null ? 'Update' : 'Simpan'}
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
                            <h3>🏠 Tambah Kandang Baru</h3>
                            <button onClick={() => setShowAddKandang(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Nama Kandang</label>
                                <input value={namaKandangBaru} onChange={e => setNamaKandangBaru(e.target.value)} type="text" placeholder="Contoh: BAPAK 4" onKeyDown={e => e.key === 'Enter' && addKandang()} />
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
