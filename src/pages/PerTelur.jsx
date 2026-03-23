import { useState, useMemo, useRef, useEffect } from 'react';
import {
    Egg, Save, Edit2, Trash2, Plus, X, Home,
    ChevronLeft, ChevronRight, Calendar, DollarSign, AlertCircle, ChevronDown, Clock
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../data/mockData';
import {
    TELUR_TYPES, BULAN_LIST, TAHUN_DEFAULT, DEFAULT_PRICES,
    loadDailyPrices, saveDailyPrices, getPriceForDate, getSortedPriceEntries,
    loadKandangList, getTodayStr, formatDateDisplay, calculateEntryRevenue
} from '../lib/priceHelper';
import FlowBar from '../components/FlowBar';

export default function PerTelur() {
    const [bulan, setBulan] = useState(new Date().getMonth());

    // Kandang list
    const [kandangList, setKandangList] = useState(() => loadKandangList());
    const [activeKandang, setActiveKandang] = useState(0);
    const [showAddKandang, setShowAddKandang] = useState(false);
    const [namaKandangBaru, setNamaKandangBaru] = useState('');

    // Daily prices
    const [dailyPrices, setDailyPrices] = useState(() => loadDailyPrices());
    const [showPriceDropdown, setShowPriceDropdown] = useState(false);
    const [priceDate, setPriceDate] = useState(getTodayStr());
    const [priceForm, setPriceForm] = useState({ ...DEFAULT_PRICES });
    const priceDropdownRef = useRef(null);

    // When priceDate changes, populate the form with the effective price for that date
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

    // Daily egg entry data
    const [eggEntries, setEggEntries] = useState(() => {
        const saved = localStorage.getItem('eggEntries');
        if (saved) return JSON.parse(saved);

        // Migrate from old eggData
        const oldEggData = localStorage.getItem('eggData');
        if (oldEggData) {
            const oldData = JSON.parse(oldEggData);
            const entries = {};
            Object.keys(oldData).forEach(kId => {
                entries[kId] = {};
                Object.keys(oldData[kId]).forEach(mIdx => {
                    const d = oldData[kId][mIdx];
                    entries[kId][mIdx] = [{
                        id: `${kId}-${mIdx}-migrated`,
                        tanggal: `${TAHUN_DEFAULT}-${String(parseInt(mIdx) + 1).padStart(2, '0')}-01`,
                        putih: d.putih || 0,
                        krem: d.krem || 0,
                        bs: d.bs || 0,
                        fresh: d.fresh || 0,
                    }];
                });
            });
            localStorage.setItem('eggEntries', JSON.stringify(entries));
            return entries;
        }

        // Generate sample data
        const entries = {};
        const kandangs = loadKandangList();
        kandangs.forEach(k => {
            entries[k.id] = {};
            for (let m = 0; m < 3; m++) {
                const daysInMonth = new Date(TAHUN_DEFAULT, m + 1, 0).getDate();
                entries[k.id][m] = [];
                for (let d = 1; d <= Math.min(daysInMonth, 5); d++) {
                    entries[k.id][m].push({
                        id: `${k.id}-${m}-${d}`,
                        tanggal: `${TAHUN_DEFAULT}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                        putih: Math.round(300 + Math.random() * 200),
                        krem: Math.round(250 + Math.random() * 150),
                        bs: Math.round(20 + Math.random() * 30),
                        fresh: Math.round(150 + Math.random() * 100),
                    });
                }
            }
        });
        localStorage.setItem('eggEntries', JSON.stringify(entries));
        return entries;
    });

    // Add entry modal
    const [showAddEntry, setShowAddEntry] = useState(false);
    const [showEditEntry, setShowEditEntry] = useState(null);
    const emptyEntry = { tanggal: getTodayStr(), putih: '', krem: '', bs: '', fresh: '' };
    const [entryForm, setEntryForm] = useState({ ...emptyEntry });

    // ===== SAVE FUNCTIONS =====
    const saveEggEntries = (newData) => {
        setEggEntries(newData);
        localStorage.setItem('eggEntries', JSON.stringify(newData));
        syncOldEggData(newData);
    };

    const syncOldEggData = (entries) => {
        const eggData = {};
        kandangList.forEach(k => {
            eggData[k.id] = {};
            for (let m = 0; m < 12; m++) {
                const monthEntries = (entries[k.id] && entries[k.id][m]) || [];
                const agg = { putih: 0, krem: 0, bs: 0, fresh: 0 };
                monthEntries.forEach(e => {
                    agg.putih += parseInt(e.putih) || 0;
                    agg.krem += parseInt(e.krem) || 0;
                    agg.bs += parseInt(e.bs) || 0;
                    agg.fresh += parseInt(e.fresh) || 0;
                });
                eggData[k.id][m] = agg;
            }
        });
        localStorage.setItem('eggData', JSON.stringify(eggData));
    };

    const saveKandangList = (newList) => {
        setKandangList(newList);
        localStorage.setItem('kandangList', JSON.stringify(newList));
    };

    const handleSavePrice = () => {
        const newPrices = { ...dailyPrices };
        newPrices[priceDate] = {
            putih: parseInt(priceForm.putih) || 0,
            krem: parseInt(priceForm.krem) || 0,
            bs: parseInt(priceForm.bs) || 0,
            fresh: parseInt(priceForm.fresh) || 0,
        };
        setDailyPrices(newPrices);
        saveDailyPrices(newPrices);
        // Also keep old eggPrices as latest for backward compat
        localStorage.setItem('eggPrices', JSON.stringify(newPrices[priceDate]));
    };

    const handleDeletePrice = (dateStr) => {
        if (Object.keys(dailyPrices).length <= 1) return alert('Minimal harus ada 1 harga');
        if (!confirm(`Hapus harga tanggal ${formatDateDisplay(dateStr)}?`)) return;
        const newPrices = { ...dailyPrices };
        delete newPrices[dateStr];
        setDailyPrices(newPrices);
        saveDailyPrices(newPrices);
    };

    // ===== CURRENT DATA =====
    const currentKandang = kandangList[activeKandang];
    const currentEntries = (currentKandang && eggEntries[currentKandang.id] && eggEntries[currentKandang.id][bulan]) || [];

    const sortedEntries = useMemo(() => {
        return [...currentEntries].sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
    }, [currentEntries]);

    // Price history sorted
    const priceHistory = useMemo(() => getSortedPriceEntries(dailyPrices), [dailyPrices]);

    // Today's effective price
    const todayPrice = useMemo(() => getPriceForDate(dailyPrices, getTodayStr()), [dailyPrices]);

    // ===== ENTRY HANDLERS =====
    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setEntryForm(prev => ({ ...prev, [name]: value }));
    };

    const addEntry = () => {
        if (!currentKandang) return;
        const newEntry = {
            id: `${currentKandang.id}-${bulan}-${Date.now()}`,
            tanggal: entryForm.tanggal,
            putih: parseInt(entryForm.putih) || 0,
            krem: parseInt(entryForm.krem) || 0,
            bs: parseInt(entryForm.bs) || 0,
            fresh: parseInt(entryForm.fresh) || 0,
        };
        const newData = { ...eggEntries };
        if (!newData[currentKandang.id]) newData[currentKandang.id] = {};
        if (!newData[currentKandang.id][bulan]) newData[currentKandang.id][bulan] = [];
        newData[currentKandang.id][bulan] = [...newData[currentKandang.id][bulan], newEntry];
        saveEggEntries(newData);
        setEntryForm({ ...emptyEntry });
        setShowAddEntry(false);
    };

    const updateEntry = () => {
        if (!currentKandang || showEditEntry === null) return;
        const newData = { ...eggEntries };
        const entries = [...(newData[currentKandang.id][bulan] || [])];
        entries[showEditEntry] = {
            ...entries[showEditEntry],
            tanggal: entryForm.tanggal,
            putih: parseInt(entryForm.putih) || 0,
            krem: parseInt(entryForm.krem) || 0,
            bs: parseInt(entryForm.bs) || 0,
            fresh: parseInt(entryForm.fresh) || 0,
        };
        newData[currentKandang.id][bulan] = entries;
        saveEggEntries(newData);
        setEntryForm({ ...emptyEntry });
        setShowEditEntry(null);
    };

    const deleteEntry = (idx) => {
        if (!confirm('Hapus data telur ini?')) return;
        const newData = { ...eggEntries };
        newData[currentKandang.id][bulan].splice(idx, 1);
        saveEggEntries(newData);
    };

    const startEdit = (idx) => {
        const entry = currentEntries[idx];
        setEntryForm({
            tanggal: entry.tanggal,
            putih: String(entry.putih),
            krem: String(entry.krem),
            bs: String(entry.bs),
            fresh: String(entry.fresh),
        });
        setShowEditEntry(idx);
    };

    // ===== KANDANG =====
    const addKandang = () => {
        if (!namaKandangBaru.trim()) return;
        const newId = Math.max(...kandangList.map(k => k.id), 0) + 1;
        const newList = [...kandangList, { id: newId, nama: namaKandangBaru.trim().toUpperCase() }];
        saveKandangList(newList);
        const newData = { ...eggEntries };
        newData[newId] = {};
        saveEggEntries(newData);
        setNamaKandangBaru('');
        setShowAddKandang(false);
        setActiveKandang(newList.length - 1);
    };

    const deleteKandang = (idx) => {
        if (kandangList.length <= 1) return alert('Minimal harus ada 1 kandang');
        if (!confirm(`Hapus kandang "${kandangList[idx].nama}" dan semua data telurnya?`)) return;
        const kId = kandangList[idx].id;
        const newList = kandangList.filter((_, i) => i !== idx);
        saveKandangList(newList);
        const newData = { ...eggEntries };
        delete newData[kId];
        saveEggEntries(newData);
        if (activeKandang >= newList.length) setActiveKandang(newList.length - 1);
        else if (activeKandang === idx) setActiveKandang(0);
    };

    // ===== COMPUTED TOTALS =====
    const kandangTotals = useMemo(() => {
        const t = { putih: 0, krem: 0, bs: 0, fresh: 0, total: 0 };
        currentEntries.forEach(e => {
            t.putih += parseInt(e.putih) || 0;
            t.krem += parseInt(e.krem) || 0;
            t.bs += parseInt(e.bs) || 0;
            t.fresh += parseInt(e.fresh) || 0;
        });
        t.total = t.putih + t.krem + t.bs + t.fresh;
        return t;
    }, [currentEntries]);

    const allKandangTotals = useMemo(() => {
        const t = { putih: 0, krem: 0, bs: 0, fresh: 0, total: 0 };
        kandangList.forEach(k => {
            const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
            entries.forEach(e => {
                t.putih += parseInt(e.putih) || 0;
                t.krem += parseInt(e.krem) || 0;
                t.bs += parseInt(e.bs) || 0;
                t.fresh += parseInt(e.fresh) || 0;
            });
        });
        t.total = t.putih + t.krem + t.bs + t.fresh;
        return t;
    }, [eggEntries, bulan, kandangList]);

    // Revenue with daily prices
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

    // Entry preview price
    const entryFormPrice = useMemo(() => {
        return getPriceForDate(dailyPrices, entryForm.tanggal || getTodayStr());
    }, [dailyPrices, entryForm.tanggal]);

    const entryFormRevenue = useMemo(() => {
        return ((parseInt(entryForm.putih) || 0) * entryFormPrice.putih) +
            ((parseInt(entryForm.krem) || 0) * entryFormPrice.krem) +
            ((parseInt(entryForm.bs) || 0) * entryFormPrice.bs) +
            ((parseInt(entryForm.fresh) || 0) * entryFormPrice.fresh);
    }, [entryForm, entryFormPrice]);

    return (
        <div>
            {/* Flow Bar */}
            <FlowBar activeStep={2} />

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🥚 Kategori Telur Per Kandang</h2>
                        <p>Input harian telur masuk dari 4 kategori dengan harga dinamis per tanggal</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {/* Price Dropdown Trigger */}
                        <div style={{ position: 'relative' }} ref={priceDropdownRef}>
                            <button
                                className={`btn ${showPriceDropdown ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setShowPriceDropdown(v => !v)}
                            >
                                <DollarSign size={16} />
                                Atur Harga
                                <ChevronDown size={14} style={{ marginLeft: 4, transform: showPriceDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                            </button>

                            {/* Price Dropdown Panel */}
                            {showPriceDropdown && (
                                <div className="price-dropdown">
                                    <div className="price-dropdown-header">
                                        <DollarSign size={18} />
                                        <span>Atur Harga Telur per Tanggal</span>
                                    </div>

                                    {/* Today's price summary */}
                                    <div className="price-today-summary">
                                        <div className="price-today-label">
                                            <Clock size={14} />
                                            Harga Hari Ini ({formatDateDisplay(getTodayStr())})
                                        </div>
                                        <div className="price-today-values">
                                            {TELUR_TYPES.map(t => (
                                                <div key={t.key} className="price-today-item">
                                                    <span>{t.emoji}</span>
                                                    <span>{formatCurrency(todayPrice[t.key])}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Set price form */}
                                    <div className="price-form-section">
                                        <div className="form-group" style={{ marginBottom: 12 }}>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <Calendar size={14} /> Tanggal Berlaku
                                            </label>
                                            <input
                                                type="date"
                                                value={priceDate}
                                                onChange={e => setPriceDate(e.target.value)}
                                                style={{ cursor: 'pointer' }}
                                            />
                                        </div>

                                        <div className="price-inputs-grid">
                                            {TELUR_TYPES.map(t => (
                                                <div key={t.key} className="price-input-item">
                                                    <label>
                                                        <span className="price-dot" style={{ background: t.colorDark }} />
                                                        {t.emoji} {t.label}
                                                    </label>
                                                    <div className="price-input-wrap">
                                                        <span>Rp</span>
                                                        <input
                                                            type="number"
                                                            value={priceForm[t.key]}
                                                            onChange={e => setPriceForm(prev => ({ ...prev, [t.key]: e.target.value }))}
                                                            min="0"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={handleSavePrice}>
                                            <Save size={14} /> Simpan Harga untuk {formatDateDisplay(priceDate)}
                                        </button>
                                    </div>

                                    {/* Price History */}
                                    <div className="price-history-section">
                                        <div className="price-history-title">
                                            <Clock size={14} />
                                            Riwayat Harga ({priceHistory.length})
                                        </div>
                                        <div className="price-history-list">
                                            {priceHistory.map(p => (
                                                <div key={p.date} className="price-history-row">
                                                    <div className="price-history-date">{formatDateDisplay(p.date)}</div>
                                                    <div className="price-history-values">
                                                        <span title="Putih">⚪{formatNumber(p.putih)}</span>
                                                        <span title="Krem">🥚{formatNumber(p.krem)}</span>
                                                        <span title="BS">🔴{formatNumber(p.bs)}</span>
                                                        <span title="Fresh">🟢{formatNumber(p.fresh)}</span>
                                                    </div>
                                                    <button
                                                        className="price-history-delete"
                                                        onClick={() => handleDeletePrice(p.date)}
                                                        title="Hapus harga"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="price-dropdown-hint">
                                        <AlertCircle size={13} />
                                        Harga berlaku mulai tanggal yang dipilih hingga ada harga baru.
                                    </div>
                                </div>
                            )}
                        </div>

                        <button className="btn btn-primary" onClick={() => { setEntryForm({ ...emptyEntry }); setShowAddEntry(true); }}>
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

            {/* Price Cards - All Kandang Total */}
            <div className="egg-price-cards">
                {TELUR_TYPES.map(type => (
                    <div className="egg-price-card" key={type.key} style={{ borderColor: type.color }}>
                        <div className="egg-price-card-emoji">{type.emoji}</div>
                        <div className="egg-price-card-info">
                            <div className="egg-price-card-label">{type.label}</div>
                            <div className="egg-price-card-price">{formatCurrency(todayPrice[type.key])}/butir</div>
                            <div className="egg-price-card-count">{formatNumber(allKandangTotals[type.key])} butir</div>
                        </div>
                        <div className="egg-price-card-revenue">
                            {formatNumber(allKandangTotals[type.key])}
                        </div>
                    </div>
                ))}
            </div>

            {/* Summary Bar */}
            <div className="egg-summary-bar">
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Total Semua Telur</span>
                    <span className="egg-summary-value">{formatNumber(allKandangTotals.total)} butir</span>
                </div>
                <div className="egg-summary-divider" />
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Estimasi Pendapatan (harga harian)</span>
                    <span className="egg-summary-value" style={{ color: 'white' }}>{formatCurrency(totalRevenue)}</span>
                </div>
            </div>

            {/* Kandang Tabs */}
            <div className="produksi-kandang-tabs-wrapper">
                <div className="produksi-kandang-tabs">
                    {kandangList.map((k, idx) => (
                        <div key={k.id} className={`produksi-kandang-tab ${activeKandang === idx ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
                            <button
                                style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit' }}
                                onClick={() => setActiveKandang(idx)}
                            >
                                <Home size={14} />
                                {k.nama}
                            </button>
                            <button
                                className="kandang-delete-btn"
                                onClick={(e) => { e.stopPropagation(); deleteKandang(idx); }}
                                title={`Hapus ${k.nama}`}
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                    <button className="produksi-kandang-tab add-tab" onClick={() => setShowAddKandang(true)}>
                        <Plus size={14} />
                    </button>
                </div>
            </div>

            {/* Current Kandang Stats */}
            {currentKandang && (
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 0 }}>
                    <div className="stat-card green">
                        <div className="stat-icon green"><Egg size={20} /></div>
                        <div className="stat-content"><div className="stat-label">Putih</div><div className="stat-value">{formatNumber(kandangTotals.putih)}</div></div>
                    </div>
                    <div className="stat-card amber">
                        <div className="stat-icon amber"><Egg size={20} /></div>
                        <div className="stat-content"><div className="stat-label">Krem</div><div className="stat-value">{formatNumber(kandangTotals.krem)}</div></div>
                    </div>
                    <div className="stat-card red">
                        <div className="stat-icon red"><Egg size={20} /></div>
                        <div className="stat-content"><div className="stat-label">BS</div><div className="stat-value">{formatNumber(kandangTotals.bs)}</div></div>
                    </div>
                    <div className="stat-card blue">
                        <div className="stat-icon blue"><Egg size={20} /></div>
                        <div className="stat-content"><div className="stat-label">Fresh</div><div className="stat-value">{formatNumber(kandangTotals.fresh)}</div></div>
                    </div>
                    <div className="stat-card purple">
                        <div className="stat-icon purple"><DollarSign size={20} /></div>
                        <div className="stat-content"><div className="stat-label">Pendapatan</div><div className="stat-value" style={{ fontSize: '1.1rem' }}>{formatCurrency(kandangRevenue)}</div></div>
                    </div>
                </div>
            )}

            {/* Data Table - Daily Entries */}
            <div className="data-table-card" style={{ marginTop: 16 }}>
                <div className="data-table-header">
                    <h3>
                        📊 Data Telur Harian — <span style={{ color: 'var(--primary-600)' }}>{currentKandang?.nama}</span> — {BULAN_LIST[bulan]}
                    </h3>
                    <span className="badge badge-green">{sortedEntries.length} data</span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Tanggal</th>
                                <th style={{ background: '#f8f8f8' }}>⚪ Putih</th>
                                <th style={{ background: '#fffbeb' }}>🥚 Krem</th>
                                <th style={{ background: '#fef2f2' }}>🔴 BS</th>
                                <th style={{ background: '#f0fdf4' }}>🟢 Fresh</th>
                                <th>Total</th>
                                <th>Harga/Butir</th>
                                <th>Pendapatan</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedEntries.length === 0 ? (
                                <tr>
                                    <td colSpan="10" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                                        Belum ada data telur untuk bulan ini. Klik "Tambah Data" untuk memulai.
                                    </td>
                                </tr>
                            ) : (
                                sortedEntries.map((entry, idx) => {
                                    const rowTotal = (parseInt(entry.putih) || 0) + (parseInt(entry.krem) || 0) + (parseInt(entry.bs) || 0) + (parseInt(entry.fresh) || 0);
                                    const rowPrice = getPriceForDate(dailyPrices, entry.tanggal);
                                    const rowRevenue = calculateEntryRevenue(entry, dailyPrices);
                                    const originalIdx = currentEntries.findIndex(e => e.id === entry.id);

                                    return (
                                        <tr key={entry.id}>
                                            <td>{idx + 1}</td>
                                            <td style={{ fontWeight: 500 }}>{formatDateDisplay(entry.tanggal)}</td>
                                            <td style={{ background: '#fafafa', fontWeight: 500 }}>{formatNumber(entry.putih)}</td>
                                            <td style={{ background: '#fffef5', fontWeight: 500 }}>{formatNumber(entry.krem)}</td>
                                            <td style={{ background: '#fff8f8', fontWeight: 500 }}>{formatNumber(entry.bs)}</td>
                                            <td style={{ background: '#f5fff8', fontWeight: 500 }}>{formatNumber(entry.fresh)}</td>
                                            <td style={{ fontWeight: 700 }}>{formatNumber(rowTotal)}</td>
                                            <td>
                                                <div className="price-cell-mini">
                                                    <span title="Putih">⚪{formatNumber(rowPrice.putih)}</span>
                                                    <span title="Krem">🥚{formatNumber(rowPrice.krem)}</span>
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: 600, color: 'var(--primary-600)' }}>{formatCurrency(rowRevenue)}</td>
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
                                    <td style={{ background: '#f0f0f0' }}>{formatNumber(kandangTotals.putih)}</td>
                                    <td style={{ background: '#fef9e0' }}>{formatNumber(kandangTotals.krem)}</td>
                                    <td style={{ background: '#fce8e8' }}>{formatNumber(kandangTotals.bs)}</td>
                                    <td style={{ background: '#e8fce8' }}>{formatNumber(kandangTotals.fresh)}</td>
                                    <td>{formatNumber(kandangTotals.total)}</td>
                                    <td></td>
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
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Kandang</th>
                                <th style={{ background: '#f8f8f8' }}>⚪ Putih</th>
                                <th style={{ background: '#fffbeb' }}>🥚 Krem</th>
                                <th style={{ background: '#fef2f2' }}>🔴 BS</th>
                                <th style={{ background: '#f0fdf4' }}>🟢 Fresh</th>
                                <th>Total</th>
                                <th>Pendapatan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {kandangList.map((k, idx) => {
                                const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
                                const kt = { putih: 0, krem: 0, bs: 0, fresh: 0 };
                                entries.forEach(e => {
                                    kt.putih += parseInt(e.putih) || 0;
                                    kt.krem += parseInt(e.krem) || 0;
                                    kt.bs += parseInt(e.bs) || 0;
                                    kt.fresh += parseInt(e.fresh) || 0;
                                });
                                const kTotal = kt.putih + kt.krem + kt.bs + kt.fresh;
                                const kRev = entries.reduce((sum, e) => sum + calculateEntryRevenue(e, dailyPrices), 0);

                                return (
                                    <tr key={k.id} style={{ cursor: 'pointer', background: activeKandang === idx ? 'var(--primary-50)' : undefined }} onClick={() => setActiveKandang(idx)}>
                                        <td>{idx + 1}</td>
                                        <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                        <td style={{ background: '#fafafa', fontWeight: 500 }}>{formatNumber(kt.putih)}</td>
                                        <td style={{ background: '#fffef5', fontWeight: 500 }}>{formatNumber(kt.krem)}</td>
                                        <td style={{ background: '#fff8f8', fontWeight: 500 }}>{formatNumber(kt.bs)}</td>
                                        <td style={{ background: '#f5fff8', fontWeight: 500 }}>{formatNumber(kt.fresh)}</td>
                                        <td style={{ fontWeight: 700 }}>{formatNumber(kTotal)}</td>
                                        <td style={{ fontWeight: 600, color: 'var(--primary-600)' }}>{formatCurrency(kRev)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                                <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                <td style={{ background: '#f0f0f0' }}>{formatNumber(allKandangTotals.putih)}</td>
                                <td style={{ background: '#fef9e0' }}>{formatNumber(allKandangTotals.krem)}</td>
                                <td style={{ background: '#fce8e8' }}>{formatNumber(allKandangTotals.bs)}</td>
                                <td style={{ background: '#e8fce8' }}>{formatNumber(allKandangTotals.fresh)}</td>
                                <td>{formatNumber(allKandangTotals.total)}</td>
                                <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(totalRevenue)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* Egg Distribution Visual */}
            <div className="egg-distribution-card" style={{ marginTop: 24 }}>
                <h3 style={{ marginBottom: 20 }}>📈 Distribusi Telur — {BULAN_LIST[bulan]}</h3>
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
                            <h3>{showEditEntry !== null ? '✏️ Edit Data Telur' : '🥚 Tambah Data Telur Masuk'}</h3>
                            <button onClick={() => { setShowAddEntry(false); setShowEditEntry(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ padding: '12px 16px', background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)', marginBottom: 20, display: 'flex', gap: 10, alignItems: 'center' }}>
                                <Home size={18} color="var(--primary-600)" />
                                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--primary-700)' }}>
                                    Kandang: {currentKandang?.nama}
                                </span>
                            </div>

                            <div className="form-group">
                                <label>📅 Tanggal</label>
                                <input name="tanggal" value={entryForm.tanggal} onChange={handleFormChange} type="date" style={{ cursor: 'pointer' }} />
                            </div>

                            {/* Show effective price for selected date */}
                            <div style={{ marginTop: 8, padding: '10px 14px', background: '#fffbeb', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gray-600)' }}>
                                    💰 Harga berlaku ({formatDateDisplay(entryForm.tanggal)}):
                                </span>
                                <div style={{ display: 'flex', gap: 10, fontSize: '0.78rem', fontWeight: 600 }}>
                                    <span>⚪ {formatCurrency(entryFormPrice.putih)}</span>
                                    <span>🥚 {formatCurrency(entryFormPrice.krem)}</span>
                                    <span>🔴 {formatCurrency(entryFormPrice.bs)}</span>
                                    <span>🟢 {formatCurrency(entryFormPrice.fresh)}</span>
                                </div>
                            </div>

                            <div style={{ marginTop: 16, marginBottom: 8 }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Jumlah Telur Masuk (Butir)
                                </span>
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#6b7280' }}></span>
                                        Telur Putih
                                    </label>
                                    <input name="putih" value={entryForm.putih} onChange={handleFormChange} type="number" min="0" placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#d97706' }}></span>
                                        Telur Krem
                                    </label>
                                    <input name="krem" value={entryForm.krem} onChange={handleFormChange} type="number" min="0" placeholder="0" />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>
                                        Telur BS
                                    </label>
                                    <input name="bs" value={entryForm.bs} onChange={handleFormChange} type="number" min="0" placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></span>
                                        Telur Fresh
                                    </label>
                                    <input name="fresh" value={entryForm.fresh} onChange={handleFormChange} type="number" min="0" placeholder="0" />
                                </div>
                            </div>

                            {/* Preview */}
                            <div style={{ marginTop: 12, padding: '14px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>💡 Total telur:</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                                        {formatNumber((parseInt(entryForm.putih) || 0) + (parseInt(entryForm.krem) || 0) + (parseInt(entryForm.bs) || 0) + (parseInt(entryForm.fresh) || 0))} butir
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>💰 Estimasi Pendapatan:</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-600)' }}>
                                        {formatCurrency(entryFormRevenue)}
                                    </span>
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
