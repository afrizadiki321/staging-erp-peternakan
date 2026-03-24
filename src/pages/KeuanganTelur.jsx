import { useState, useMemo, useEffect, useCallback } from 'react';
import {
    DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
    ChevronLeft, ChevronRight, Calendar, Egg, Scale
} from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';
import {
    TELUR_TYPES, BULAN_LIST, BULAN_SHORT, TAHUN_DEFAULT,
    loadDailyPrices, getPriceForDate, loadKandangList, loadEggEntries,
    loadProduksiData, calculateEntryRevenue, formatDateDisplay, formatKg
} from '../lib/priceHelper';
import FlowBar from '../components/FlowBar';

const PIE_COLORS = ['#6b7280', '#d97706', '#ef4444', '#16a34a'];

export default function KeuanganTelur() {
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [viewMode, setViewMode] = useState('bulanan');

    const [kandangList, setKandangList] = useState(() => loadKandangList());
    const [eggEntries, setEggEntries] = useState(() => loadEggEntries());
    const [dailyPrices, setDailyPrices] = useState(() => loadDailyPrices());
    const [produksiData, setProduksiData] = useState(() => loadProduksiData());

    // Refresh data when page gains focus
    const refreshData = useCallback(() => {
        setKandangList(loadKandangList());
        setEggEntries(loadEggEntries());
        setDailyPrices(loadDailyPrices());
        setProduksiData(loadProduksiData());
    }, []);

    useEffect(() => {
        refreshData();
        window.addEventListener('focus', refreshData);
        return () => window.removeEventListener('focus', refreshData);
    }, [refreshData]);

    // ===== MONTHLY DATA (with daily prices, values in KG) =====
    const monthData = useMemo(() => {
        const result = { putih: 0, krem: 0, bs: 0, fresh: 0, revenue: 0 };
        const revenueByType = { putih: 0, krem: 0, bs: 0, fresh: 0 };

        kandangList.forEach(k => {
            const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
            entries.forEach(e => {
                const p = getPriceForDate(dailyPrices, e.tanggal);
                const putih = parseFloat(e.putih) || 0;
                const krem = parseFloat(e.krem) || 0;
                const bs = parseFloat(e.bs) || 0;
                const fresh = parseFloat(e.fresh) || 0;

                result.putih += putih;
                result.krem += krem;
                result.bs += bs;
                result.fresh += fresh;

                revenueByType.putih += putih * p.putih;
                revenueByType.krem += krem * p.krem;
                revenueByType.bs += bs * p.bs;
                revenueByType.fresh += fresh * p.fresh;
            });
        });

        result.revenue = revenueByType.putih + revenueByType.krem + revenueByType.bs + revenueByType.fresh;
        result.revenueByType = revenueByType;
        return result;
    }, [eggEntries, bulan, kandangList, dailyPrices]);

    // Previous month
    const prevMonthRevenue = useMemo(() => {
        const prevM = bulan > 0 ? bulan - 1 : 11;
        let revenue = 0;
        kandangList.forEach(k => {
            const entries = (eggEntries[k.id] && eggEntries[k.id][prevM]) || [];
            entries.forEach(e => { revenue += calculateEntryRevenue(e, dailyPrices); });
        });
        return revenue;
    }, [eggEntries, bulan, kandangList, dailyPrices]);

    const revenueChange = prevMonthRevenue > 0
        ? (((monthData.revenue - prevMonthRevenue) / prevMonthRevenue) * 100).toFixed(1)
        : 0;

    // ===== YEARLY DATA =====
    const yearlyData = useMemo(() => {
        return Array.from({ length: 12 }, (_, m) => {
            const mData = { putih: 0, krem: 0, bs: 0, fresh: 0 };
            const revByType = { putih: 0, krem: 0, bs: 0, fresh: 0 };

            kandangList.forEach(k => {
                const entries = (eggEntries[k.id] && eggEntries[k.id][m]) || [];
                entries.forEach(e => {
                    const p = getPriceForDate(dailyPrices, e.tanggal);
                    const putih = parseFloat(e.putih) || 0;
                    const krem = parseFloat(e.krem) || 0;
                    const bs = parseFloat(e.bs) || 0;
                    const fresh = parseFloat(e.fresh) || 0;

                    mData.putih += putih;
                    mData.krem += krem;
                    mData.bs += bs;
                    mData.fresh += fresh;

                    revByType.putih += putih * p.putih;
                    revByType.krem += krem * p.krem;
                    revByType.bs += bs * p.bs;
                    revByType.fresh += fresh * p.fresh;
                });
            });

            const totalKg = mData.putih + mData.krem + mData.bs + mData.fresh;
            const pendapatan = revByType.putih + revByType.krem + revByType.bs + revByType.fresh;

            return {
                bulan: BULAN_SHORT[m],
                totalKg,
                pendapatan,
                putih: revByType.putih,
                krem: revByType.krem,
                bs: revByType.bs,
                fresh: revByType.fresh,
            };
        });
    }, [eggEntries, kandangList, dailyPrices]);

    const totalYearRevenue = yearlyData.reduce((s, d) => s + d.pendapatan, 0);

    // ===== PER KANDANG REVENUE =====
    const perKandangRevenue = useMemo(() => {
        return kandangList.map(k => {
            const entries = (eggEntries[k.id] && eggEntries[k.id][bulan]) || [];
            const d = { putih: 0, krem: 0, bs: 0, fresh: 0 };
            let revenue = 0;

            entries.forEach(e => {
                d.putih += parseFloat(e.putih) || 0;
                d.krem += parseFloat(e.krem) || 0;
                d.bs += parseFloat(e.bs) || 0;
                d.fresh += parseFloat(e.fresh) || 0;
                revenue += calculateEntryRevenue(e, dailyPrices);
            });

            return { ...k, ...d, revenue, totalKg: d.putih + d.krem + d.bs + d.fresh };
        }).sort((a, b) => b.revenue - a.revenue);
    }, [eggEntries, bulan, kandangList, dailyPrices]);

    // ===== PRODUKSI CORRELATION =====
    const produksiTotals = useMemo(() => {
        let totalButir = 0;
        let totalKg = 0;
        let totalMati = 0;
        kandangList.forEach(k => {
            if (produksiData[k.id] && produksiData[k.id][bulan]) {
                produksiData[k.id][bulan].forEach(row => {
                    totalButir += parseInt(row.butir) || 0;
                    totalKg += parseFloat(row.kg) || 0;
                    totalMati += (row.mati !== '-' ? parseInt(row.mati) || 0 : 0);
                });
            }
        });
        return { totalButir, totalKg, totalMati };
    }, [produksiData, bulan, kandangList]);

    const totalEggsKg = monthData.putih + monthData.krem + monthData.bs + monthData.fresh;

    // Pie data
    const pieData = [
        { name: 'Putih', value: monthData.revenueByType?.putih || 0 },
        { name: 'Krem', value: monthData.revenueByType?.krem || 0 },
        { name: 'BS', value: monthData.revenueByType?.bs || 0 },
        { name: 'Fresh', value: monthData.revenueByType?.fresh || 0 },
    ];

    return (
        <div>
            {/* Flow Bar */}
            <FlowBar activeStep={3} />

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>💰 Keuangan Telur</h2>
                        <p>Ringkasan keuangan berdasarkan produksi, kategori telur (KG), dan harga harian per KG</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <div className="keuangan-view-toggle">
                            <button className={`keuangan-view-btn ${viewMode === 'bulanan' ? 'active' : ''}`} onClick={() => setViewMode('bulanan')}>Bulanan</button>
                            <button className={`keuangan-view-btn ${viewMode === 'tahunan' ? 'active' : ''}`} onClick={() => setViewMode('tahunan')}>Tahunan</button>
                        </div>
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

            {/* Correlation Summary Cards */}
            <div className="correlation-cards">
                <div className="correlation-card" style={{ borderLeftColor: '#10b981' }}>
                    <div className="correlation-card-header">
                        <span className="correlation-icon">🏭</span>
                        <span className="correlation-title">Data Produksi</span>
                    </div>
                    <div className="correlation-card-body">
                        <div className="correlation-stat">
                            <span>Total Butir</span>
                            <strong>{formatNumber(produksiTotals.totalButir)}</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Total KG</span>
                            <strong>{produksiTotals.totalKg.toFixed(1)}</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Ayam Mati</span>
                            <strong style={{ color: 'var(--red-500)' }}>{produksiTotals.totalMati}</strong>
                        </div>
                    </div>
                </div>

                <div className="correlation-arrow">→</div>

                <div className="correlation-card" style={{ borderLeftColor: '#d97706' }}>
                    <div className="correlation-card-header">
                        <span className="correlation-icon">🥚</span>
                        <span className="correlation-title">Kategori Telur</span>
                    </div>
                    <div className="correlation-card-body">
                        <div className="correlation-stat">
                            <span>Total Dikategorikan</span>
                            <strong>{formatKg(totalEggsKg)} kg</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Kategori</span>
                            <strong>4 Jenis</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Per Kandang</span>
                            <strong>{kandangList.length}</strong>
                        </div>
                    </div>
                </div>

                <div className="correlation-arrow">→</div>

                <div className="correlation-card active" style={{ borderLeftColor: '#6366f1' }}>
                    <div className="correlation-card-header">
                        <span className="correlation-icon">💰</span>
                        <span className="correlation-title">Keuangan</span>
                    </div>
                    <div className="correlation-card-body">
                        <div className="correlation-stat">
                            <span>Pendapatan</span>
                            <strong style={{ color: 'var(--primary-600)' }}>{formatCurrency(monthData.revenue)}</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Harga Dinamis</span>
                            <strong>Per KG/Hari</strong>
                        </div>
                        <div className="correlation-stat">
                            <span>Perubahan</span>
                            <strong style={{ color: revenueChange >= 0 ? 'var(--green-500, #22c55e)' : 'var(--red-500)' }}>
                                {revenueChange >= 0 ? '+' : ''}{revenueChange}%
                            </strong>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pendapatan</div>
                        <div className="stat-value" style={{ fontSize: '1.3rem' }}>{formatCurrency(monthData.revenue)}</div>
                        <span className={`stat-change ${revenueChange >= 0 ? 'up' : 'down'}`}>
                            {revenueChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                            {revenueChange}% vs bulan lalu
                        </span>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Scale size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Produksi</div>
                        <div className="stat-value">{formatKg(totalEggsKg)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>kg (4 kategori)</span>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Harga Rata-rata</div>
                        <div className="stat-value">{formatCurrency(totalEggsKg > 0 ? Math.round(monthData.revenue / totalEggsKg) : 0)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>per kg (dinamis)</span>
                    </div>
                </div>
                <div className="stat-card purple">
                    <div className="stat-icon purple"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pendapatan Tahunan</div>
                        <div className="stat-value" style={{ fontSize: '1.2rem' }}>{formatCurrency(totalYearRevenue)}</div>
                    </div>
                </div>
            </div>

            {/* Revenue by Egg Type Cards */}
            <div className="keuangan-egg-revenue-grid">
                {TELUR_TYPES.map(type => (
                    <div className="keuangan-egg-revenue-card" key={type.key}>
                        <div className="keuangan-egg-header">
                            <span className="keuangan-egg-emoji">{type.emoji}</span>
                            <span className="keuangan-egg-name">{type.label}</span>
                        </div>
                        <div className="keuangan-egg-amount">{formatCurrency(monthData.revenueByType?.[type.key] || 0)}</div>
                        <div className="keuangan-egg-detail">
                            <span>{formatKg(monthData[type.key])} kg × harga/kg harian</span>
                        </div>
                        <div className="keuangan-egg-bar">
                            <div className="keuangan-egg-bar-fill" style={{
                                width: monthData.revenue > 0 ? `${((monthData.revenueByType?.[type.key] || 0) / monthData.revenue * 100)}%` : '0%',
                                background: type.colorDark || type.color,
                            }} />
                        </div>
                        <div className="keuangan-egg-pct">
                            {monthData.revenue > 0 ? (((monthData.revenueByType?.[type.key] || 0) / monthData.revenue) * 100).toFixed(1) : 0}% dari total
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts Row */}
            <div className="grid-2" style={{ marginBottom: 24 }}>
                <div className="card">
                    <div className="card-header">
                        <h3>📊 Tren Pendapatan Bulanan</h3>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={yearlyData}>
                                <defs>
                                    <linearGradient id="revgrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="bulan" fontSize={12} />
                                <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`} />
                                <Tooltip formatter={(v) => formatCurrency(v)} />
                                <Area type="monotone" dataKey="pendapatan" stroke="#10b981" strokeWidth={2.5} fill="url(#revgrad)" name="Pendapatan" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>🥧 Komposisi Pendapatan</h3>
                    </div>
                    <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    dataKey="value"
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(v) => formatCurrency(v)} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Stacked Bar Chart */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-header">
                    <h3>📈 Pendapatan Per Kategori Telur (Tahunan)</h3>
                </div>
                <div className="chart-container" style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={yearlyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="bulan" fontSize={12} />
                            <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`} />
                            <Tooltip formatter={(v) => formatCurrency(v)} />
                            <Legend />
                            <Bar dataKey="putih" stackId="a" fill="#6b7280" name="Putih" radius={[0, 0, 0, 0]} />
                            <Bar dataKey="krem" stackId="a" fill="#d97706" name="Krem" />
                            <Bar dataKey="bs" stackId="a" fill="#ef4444" name="BS" />
                            <Bar dataKey="fresh" stackId="a" fill="#16a34a" name="Fresh" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Per Kandang Revenue Table */}
            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>🏠 Pendapatan Per Kandang — {BULAN_LIST[bulan]}</h3>
                    <span className="badge badge-green">{kandangList.length} Kandang</span>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Kandang</th>
                            <th>Putih (kg)</th>
                            <th>Krem (kg)</th>
                            <th>BS (kg)</th>
                            <th>Fresh (kg)</th>
                            <th>Total KG</th>
                            <th>Pendapatan</th>
                            <th>% Kontribusi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {perKandangRevenue.map((k, idx) => (
                            <tr key={k.id}>
                                <td>
                                    <span className={`keuangan-rank ${idx < 3 ? 'top' : ''}`}>{idx + 1}</span>
                                </td>
                                <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                <td>{formatKg(k.putih)}</td>
                                <td>{formatKg(k.krem)}</td>
                                <td>{formatKg(k.bs)}</td>
                                <td>{formatKg(k.fresh)}</td>
                                <td style={{ fontWeight: 600 }}>{formatKg(k.totalKg)}</td>
                                <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(k.revenue)}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ width: 60, height: 6, background: 'var(--gray-200)', borderRadius: 3, overflow: 'hidden' }}>
                                            <div style={{
                                                width: monthData.revenue > 0 ? `${(k.revenue / monthData.revenue * 100)}%` : '0%',
                                                height: '100%', background: 'var(--primary-500)', borderRadius: 3
                                            }} />
                                        </div>
                                        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                            {monthData.revenue > 0 ? ((k.revenue / monthData.revenue) * 100).toFixed(1) : 0}%
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                            <td colSpan="6" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                            <td>{formatKg(totalEggsKg)}</td>
                            <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(monthData.revenue)}</td>
                            <td>100%</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
