import { useState, useEffect, useMemo } from 'react';
import { Egg, Save, Edit2, ChevronLeft, ChevronRight, Calendar, DollarSign, AlertCircle } from 'lucide-react';
import { formatCurrency, formatNumber } from '../data/mockData';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const TAHUN_DEFAULT = 2026;

const TELUR_TYPES = [
    { key: 'putih', label: 'Telur Putih', emoji: '⚪', color: '#e5e7eb', colorDark: '#6b7280' },
    { key: 'krem', label: 'Telur Krem', emoji: '🥚', color: '#fde68a', colorDark: '#d97706' },
    { key: 'bs', label: 'Telur BS', emoji: '🔴', color: '#fecaca', colorDark: '#ef4444' },
    { key: 'fresh', label: 'Telur Fresh', emoji: '🟢', color: '#bbf7d0', colorDark: '#16a34a' },
];

function generateDefaultKandang() {
    const saved = localStorage.getItem('kandangList');
    if (saved) return JSON.parse(saved);
    const names = ['BAPAK 1', 'BAPAK 2', 'BAPAK 3', 'ZYDAN 1', 'ZYDAN 2', 'ADIBA', 'AQILLA', 'KANDANG 8', 'KANDANG 9', 'KANDANG 10', 'KANDANG 11', 'KANDANG 12'];
    return names.map((n, i) => ({ id: i + 1, nama: n }));
}

export default function PerTelur() {
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [kandangList] = useState(generateDefaultKandang);
    const [editMode, setEditMode] = useState(false);

    // Egg data per kandang per month: { [kandangId]: { [bulanIdx]: { putih, krem, bs, fresh } } }
    const [eggData, setEggData] = useState(() => {
        const saved = localStorage.getItem('eggData');
        if (saved) return JSON.parse(saved);
        // Generate from production data if available
        const prodData = localStorage.getItem('produksiData');
        const data = {};
        const kandangs = generateDefaultKandang();
        kandangs.forEach(k => {
            data[k.id] = {};
            for (let m = 0; m < 12; m++) {
                let totalButir = 0;
                if (prodData) {
                    const pd = JSON.parse(prodData);
                    if (pd[k.id] && pd[k.id][m]) {
                        totalButir = pd[k.id][m].reduce((s, r) => s + (parseInt(r.butir) || 0), 0);
                    }
                }
                if (totalButir === 0) totalButir = Math.round(30000 + Math.random() * 20000);
                // Distribute eggs into 4 categories
                const putih = Math.round(totalButir * (0.35 + Math.random() * 0.1));
                const krem = Math.round(totalButir * (0.30 + Math.random() * 0.1));
                const bs = Math.round(totalButir * (0.05 + Math.random() * 0.03));
                const fresh = totalButir - putih - krem - bs;
                data[k.id][m] = { putih, krem, bs: Math.max(0, bs), fresh: Math.max(0, fresh) };
            }
        });
        // Auto-persist generated data to localStorage
        localStorage.setItem('eggData', JSON.stringify(data));
        return data;
    });

    // Prices
    const [prices, setPrices] = useState(() => {
        const saved = localStorage.getItem('eggPrices');
        if (saved) return JSON.parse(saved);
        const defaultPrices = { putih: 2200, krem: 2000, bs: 1200, fresh: 2500 };
        // Auto-persist default prices
        localStorage.setItem('eggPrices', JSON.stringify(defaultPrices));
        return defaultPrices;
    });

    const [editPrices, setEditPrices] = useState(false);
    const [tempPrices, setTempPrices] = useState({ ...prices });

    const saveEggData = (newData) => {
        setEggData(newData);
        localStorage.setItem('eggData', JSON.stringify(newData));
    };

    const savePrices = () => {
        setPrices({ ...tempPrices });
        localStorage.setItem('eggPrices', JSON.stringify(tempPrices));
        setEditPrices(false);
    };

    // Edit form for kandang egg data
    const [editForm, setEditForm] = useState({});

    const startEdit = () => {
        const form = {};
        kandangList.forEach(k => {
            const d = (eggData[k.id] && eggData[k.id][bulan]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
            form[k.id] = { ...d };
        });
        setEditForm(form);
        setEditMode(true);
    };

    const saveEdit = () => {
        const newData = { ...eggData };
        kandangList.forEach(k => {
            if (!newData[k.id]) newData[k.id] = {};
            newData[k.id][bulan] = {
                putih: parseInt(editForm[k.id]?.putih) || 0,
                krem: parseInt(editForm[k.id]?.krem) || 0,
                bs: parseInt(editForm[k.id]?.bs) || 0,
                fresh: parseInt(editForm[k.id]?.fresh) || 0,
            };
        });
        saveEggData(newData);
        setEditMode(false);
    };

    // Computed totals
    const totals = useMemo(() => {
        const t = { putih: 0, krem: 0, bs: 0, fresh: 0, total: 0 };
        kandangList.forEach(k => {
            const d = (eggData[k.id] && eggData[k.id][bulan]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
            t.putih += d.putih;
            t.krem += d.krem;
            t.bs += d.bs;
            t.fresh += d.fresh;
        });
        t.total = t.putih + t.krem + t.bs + t.fresh;
        return t;
    }, [eggData, bulan, kandangList]);

    const totalRevenue = useMemo(() => {
        return (totals.putih * prices.putih) +
            (totals.krem * prices.krem) +
            (totals.bs * prices.bs) +
            (totals.fresh * prices.fresh);
    }, [totals, prices]);

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🥚 Kategori Telur Per Kandang</h2>
                        <p>Klasifikasi produksi telur ke 4 kategori: Putih, Krem, BS, dan Fresh</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button className="btn btn-secondary" onClick={() => { setTempPrices({ ...prices }); setEditPrices(true); }}>
                            <DollarSign size={16} /> Atur Harga
                        </button>
                        {editMode ? (
                            <button className="btn btn-primary" onClick={saveEdit}>
                                <Save size={16} /> Simpan
                            </button>
                        ) : (
                            <button className="btn btn-primary" onClick={startEdit}>
                                <Edit2 size={16} /> Edit Data
                            </button>
                        )}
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

            {/* Price Cards */}
            <div className="egg-price-cards">
                {TELUR_TYPES.map(type => (
                    <div className="egg-price-card" key={type.key} style={{ borderColor: type.color }}>
                        <div className="egg-price-card-emoji">{type.emoji}</div>
                        <div className="egg-price-card-info">
                            <div className="egg-price-card-label">{type.label}</div>
                            <div className="egg-price-card-price">{formatCurrency(prices[type.key])}</div>
                            <div className="egg-price-card-count">{formatNumber(totals[type.key])} butir</div>
                        </div>
                        <div className="egg-price-card-revenue">
                            {formatCurrency(totals[type.key] * prices[type.key])}
                        </div>
                    </div>
                ))}
            </div>

            {/* Summary Bar */}
            <div className="egg-summary-bar">
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Total Semua Telur</span>
                    <span className="egg-summary-value">{formatNumber(totals.total)} butir</span>
                </div>
                <div className="egg-summary-divider" />
                <div className="egg-summary-item">
                    <span className="egg-summary-label">Estimasi Pendapatan</span>
                    <span className="egg-summary-value" style={{ color: 'var(--primary-600)' }}>{formatCurrency(totalRevenue)}</span>
                </div>
            </div>

            {/* Data Table */}
            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>📊 Data Telur Per Kandang — {BULAN_LIST[bulan]}</h3>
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
                                const d = editMode
                                    ? (editForm[k.id] || { putih: 0, krem: 0, bs: 0, fresh: 0 })
                                    : (eggData[k.id] && eggData[k.id][bulan]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
                                const rowTotal = (parseInt(d.putih) || 0) + (parseInt(d.krem) || 0) + (parseInt(d.bs) || 0) + (parseInt(d.fresh) || 0);
                                const rowRevenue = ((parseInt(d.putih) || 0) * prices.putih) +
                                    ((parseInt(d.krem) || 0) * prices.krem) +
                                    ((parseInt(d.bs) || 0) * prices.bs) +
                                    ((parseInt(d.fresh) || 0) * prices.fresh);

                                return (
                                    <tr key={k.id}>
                                        <td>{idx + 1}</td>
                                        <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                        {editMode ? (
                                            <>
                                                <td style={{ background: '#fafafa' }}>
                                                    <input type="number" value={editForm[k.id]?.putih || ''} onChange={e => {
                                                        setEditForm(prev => ({ ...prev, [k.id]: { ...prev[k.id], putih: e.target.value } }));
                                                    }} style={{ width: 90 }} />
                                                </td>
                                                <td style={{ background: '#fffef5' }}>
                                                    <input type="number" value={editForm[k.id]?.krem || ''} onChange={e => {
                                                        setEditForm(prev => ({ ...prev, [k.id]: { ...prev[k.id], krem: e.target.value } }));
                                                    }} style={{ width: 90 }} />
                                                </td>
                                                <td style={{ background: '#fff8f8' }}>
                                                    <input type="number" value={editForm[k.id]?.bs || ''} onChange={e => {
                                                        setEditForm(prev => ({ ...prev, [k.id]: { ...prev[k.id], bs: e.target.value } }));
                                                    }} style={{ width: 90 }} />
                                                </td>
                                                <td style={{ background: '#f5fff8' }}>
                                                    <input type="number" value={editForm[k.id]?.fresh || ''} onChange={e => {
                                                        setEditForm(prev => ({ ...prev, [k.id]: { ...prev[k.id], fresh: e.target.value } }));
                                                    }} style={{ width: 90 }} />
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td style={{ background: '#fafafa', fontWeight: 500 }}>{formatNumber(d.putih)}</td>
                                                <td style={{ background: '#fffef5', fontWeight: 500 }}>{formatNumber(d.krem)}</td>
                                                <td style={{ background: '#fff8f8', fontWeight: 500 }}>{formatNumber(d.bs)}</td>
                                                <td style={{ background: '#f5fff8', fontWeight: 500 }}>{formatNumber(d.fresh)}</td>
                                            </>
                                        )}
                                        <td style={{ fontWeight: 700 }}>{formatNumber(rowTotal)}</td>
                                        <td style={{ fontWeight: 600, color: 'var(--primary-600)' }}>{formatCurrency(rowRevenue)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                                <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                <td style={{ background: '#f0f0f0' }}>{formatNumber(totals.putih)}</td>
                                <td style={{ background: '#fef9e0' }}>{formatNumber(totals.krem)}</td>
                                <td style={{ background: '#fce8e8' }}>{formatNumber(totals.bs)}</td>
                                <td style={{ background: '#e8fce8' }}>{formatNumber(totals.fresh)}</td>
                                <td>{formatNumber(totals.total)}</td>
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
                    {totals.total > 0 && TELUR_TYPES.map(type => {
                        const pct = ((totals[type.key] / totals.total) * 100).toFixed(1);
                        return (
                            <div
                                key={type.key}
                                className="egg-dist-segment"
                                style={{
                                    width: `${pct}%`,
                                    background: type.colorDark,
                                    minWidth: pct > 0 ? 40 : 0,
                                }}
                                title={`${type.label}: ${pct}%`}
                            >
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
                            <span className="egg-dist-pct">{totals.total > 0 ? ((totals[type.key] / totals.total) * 100).toFixed(1) : 0}%</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Price Edit Modal */}
            {editPrices && (
                <div className="modal-overlay" onClick={() => setEditPrices(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
                        <div className="modal-header">
                            <h3>💰 Atur Harga Telur</h3>
                            <button onClick={() => setEditPrices(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <div style={{ padding: '12px 16px', background: '#fffbeb', borderRadius: 'var(--radius-sm)', marginBottom: 20, display: 'flex', gap: 10, alignItems: 'center' }}>
                                <AlertCircle size={18} color="var(--amber-500)" />
                                <span style={{ fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                                    Harga yang diubah akan mempengaruhi perhitungan keuangan.
                                </span>
                            </div>
                            {TELUR_TYPES.map(type => (
                                <div className="form-group" key={type.key}>
                                    <label>{type.emoji} Harga {type.label} (per butir)</label>
                                    <input
                                        type="number"
                                        value={tempPrices[type.key]}
                                        onChange={e => setTempPrices(prev => ({ ...prev, [type.key]: parseInt(e.target.value) || 0 }))}
                                        placeholder="0"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setEditPrices(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={savePrices}>
                                <Save size={16} /> Simpan Harga
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
