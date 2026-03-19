import { useState, useMemo, useEffect, useCallback } from 'react';
import {
    DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
    ChevronLeft, ChevronRight, Calendar, Download, Egg
} from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const TAHUN_DEFAULT = 2026;

const TELUR_TYPES = [
    { key: 'putih', label: 'Telur Putih', emoji: '⚪', color: '#6b7280' },
    { key: 'krem', label: 'Telur Krem', emoji: '🥚', color: '#d97706' },
    { key: 'bs', label: 'Telur BS', emoji: '🔴', color: '#ef4444' },
    { key: 'fresh', label: 'Telur Fresh', emoji: '🟢', color: '#16a34a' },
];

const PIE_COLORS = ['#6b7280', '#d97706', '#ef4444', '#16a34a'];

function getDefaultKandang() {
    const saved = localStorage.getItem('kandangList');
    if (saved) return JSON.parse(saved);
    const names = ['BAPAK 1', 'BAPAK 2', 'BAPAK 3', 'ZYDAN 1', 'ZYDAN 2', 'ADIBA', 'AQILLA', 'KANDANG 8', 'KANDANG 9', 'KANDANG 10', 'KANDANG 11', 'KANDANG 12'];
    return names.map((n, i) => ({ id: i + 1, nama: n }));
}

function getEggData() {
    const saved = localStorage.getItem('eggData');
    if (saved) return JSON.parse(saved);
    return {};
}

function getPrices() {
    const saved = localStorage.getItem('eggPrices');
    if (saved) return JSON.parse(saved);
    return { putih: 2200, krem: 2000, bs: 1200, fresh: 2500 };
}

export default function KeuanganTelur() {
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [viewMode, setViewMode] = useState('bulanan');

    const [kandangList, setKandangList] = useState(() => getDefaultKandang());
    const [eggData, setEggData] = useState(() => getEggData());
    const [prices, setPrices] = useState(() => getPrices());

    // Re-read data from localStorage when page gains focus (after editing in other pages)
    const refreshData = useCallback(() => {
        setKandangList(getDefaultKandang());
        setEggData(getEggData());
        setPrices(getPrices());
    }, []);

    useEffect(() => {
        // Refresh on mount and on window focus
        refreshData();
        window.addEventListener('focus', refreshData);
        return () => window.removeEventListener('focus', refreshData);
    }, [refreshData]);

    // Calculate current month data
    const monthData = useMemo(() => {
        const result = { putih: 0, krem: 0, bs: 0, fresh: 0 };
        kandangList.forEach(k => {
            const d = (eggData[k.id] && eggData[k.id][bulan]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
            result.putih += d.putih || 0;
            result.krem += d.krem || 0;
            result.bs += d.bs || 0;
            result.fresh += d.fresh || 0;
        });
        return result;
    }, [eggData, bulan, kandangList]);

    const monthRevenue = useMemo(() => ({
        putih: monthData.putih * prices.putih,
        krem: monthData.krem * prices.krem,
        bs: monthData.bs * prices.bs,
        fresh: monthData.fresh * prices.fresh,
        total: (monthData.putih * prices.putih) + (monthData.krem * prices.krem) +
            (monthData.bs * prices.bs) + (monthData.fresh * prices.fresh),
    }), [monthData, prices]);

    // Previous month comparison
    const prevMonthData = useMemo(() => {
        const prevM = bulan > 0 ? bulan - 1 : 11;
        const result = { putih: 0, krem: 0, bs: 0, fresh: 0 };
        kandangList.forEach(k => {
            const d = (eggData[k.id] && eggData[k.id][prevM]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
            result.putih += d.putih || 0;
            result.krem += d.krem || 0;
            result.bs += d.bs || 0;
            result.fresh += d.fresh || 0;
        });
        return result;
    }, [eggData, bulan, kandangList]);

    const prevMonthRevenue = useMemo(() => {
        return (prevMonthData.putih * prices.putih) + (prevMonthData.krem * prices.krem) +
            (prevMonthData.bs * prices.bs) + (prevMonthData.fresh * prices.fresh);
    }, [prevMonthData, prices]);

    const revenueChange = prevMonthRevenue > 0
        ? (((monthRevenue.total - prevMonthRevenue) / prevMonthRevenue) * 100).toFixed(1)
        : 0;

    // Yearly trend data
    const yearlyData = useMemo(() => {
        return Array.from({ length: 12 }, (_, m) => {
            const mData = { putih: 0, krem: 0, bs: 0, fresh: 0 };
            kandangList.forEach(k => {
                const d = (eggData[k.id] && eggData[k.id][m]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
                mData.putih += d.putih || 0;
                mData.krem += d.krem || 0;
                mData.bs += d.bs || 0;
                mData.fresh += d.fresh || 0;
            });
            const total = mData.putih + mData.krem + mData.bs + mData.fresh;
            const pendapatan = (mData.putih * prices.putih) + (mData.krem * prices.krem) +
                (mData.bs * prices.bs) + (mData.fresh * prices.fresh);
            return {
                bulan: BULAN_SHORT[m],
                total,
                pendapatan,
                putih: mData.putih * prices.putih,
                krem: mData.krem * prices.krem,
                bs: mData.bs * prices.bs,
                fresh: mData.fresh * prices.fresh,
            };
        });
    }, [eggData, kandangList, prices]);

    const totalYearRevenue = yearlyData.reduce((s, d) => s + d.pendapatan, 0);

    // Per candang revenue
    const perKandangRevenue = useMemo(() => {
        return kandangList.map(k => {
            const d = (eggData[k.id] && eggData[k.id][bulan]) || { putih: 0, krem: 0, bs: 0, fresh: 0 };
            const rev = (d.putih * prices.putih) + (d.krem * prices.krem) +
                (d.bs * prices.bs) + (d.fresh * prices.fresh);
            return { ...k, ...d, revenue: rev, total: d.putih + d.krem + d.bs + d.fresh };
        }).sort((a, b) => b.revenue - a.revenue);
    }, [eggData, bulan, kandangList, prices]);

    // Pie data
    const pieData = [
        { name: 'Putih', value: monthRevenue.putih },
        { name: 'Krem', value: monthRevenue.krem },
        { name: 'BS', value: monthRevenue.bs },
        { name: 'Fresh', value: monthRevenue.fresh },
    ];

    const totalEggs = monthData.putih + monthData.krem + monthData.bs + monthData.fresh;

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>💰 Keuangan Telur</h2>
                        <p>Ringkasan keuangan berdasarkan produksi dan kategori telur</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <div className="keuangan-view-toggle">
                            <button
                                className={`keuangan-view-btn ${viewMode === 'bulanan' ? 'active' : ''}`}
                                onClick={() => setViewMode('bulanan')}
                            >Bulanan</button>
                            <button
                                className={`keuangan-view-btn ${viewMode === 'tahunan' ? 'active' : ''}`}
                                onClick={() => setViewMode('tahunan')}
                            >Tahunan</button>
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

            {/* Stats Cards */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pendapatan</div>
                        <div className="stat-value" style={{ fontSize: '1.3rem' }}>{formatCurrency(monthRevenue.total)}</div>
                        <span className={`stat-change ${revenueChange >= 0 ? 'up' : 'down'}`}>
                            {revenueChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                            {revenueChange}% vs bulan lalu
                        </span>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Egg size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Produksi</div>
                        <div className="stat-value">{formatNumber(totalEggs)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>butir</span>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Harga Rata-rata</div>
                        <div className="stat-value">{formatCurrency(totalEggs > 0 ? Math.round(monthRevenue.total / totalEggs) : 0)}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>per butir</span>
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
                {TELUR_TYPES.map((type, idx) => (
                    <div className="keuangan-egg-revenue-card" key={type.key}>
                        <div className="keuangan-egg-header">
                            <span className="keuangan-egg-emoji">{type.emoji}</span>
                            <span className="keuangan-egg-name">{type.label}</span>
                        </div>
                        <div className="keuangan-egg-amount">{formatCurrency(monthRevenue[type.key])}</div>
                        <div className="keuangan-egg-detail">
                            <span>{formatNumber(monthData[type.key])} butir × {formatCurrency(prices[type.key])}</span>
                        </div>
                        <div className="keuangan-egg-bar">
                            <div className="keuangan-egg-bar-fill" style={{
                                width: monthRevenue.total > 0 ? `${(monthRevenue[type.key] / monthRevenue.total * 100)}%` : '0%',
                                background: type.color,
                            }} />
                        </div>
                        <div className="keuangan-egg-pct">
                            {monthRevenue.total > 0 ? ((monthRevenue[type.key] / monthRevenue.total) * 100).toFixed(1) : 0}% dari total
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
                            <th>Putih</th>
                            <th>Krem</th>
                            <th>BS</th>
                            <th>Fresh</th>
                            <th>Total Butir</th>
                            <th>Pendapatan</th>
                            <th>% Kontribusi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {perKandangRevenue.map((k, idx) => (
                            <tr key={k.id}>
                                <td>
                                    <span className={`keuangan-rank ${idx < 3 ? 'top' : ''}`}>
                                        {idx + 1}
                                    </span>
                                </td>
                                <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                <td>{formatNumber(k.putih)}</td>
                                <td>{formatNumber(k.krem)}</td>
                                <td>{formatNumber(k.bs)}</td>
                                <td>{formatNumber(k.fresh)}</td>
                                <td style={{ fontWeight: 600 }}>{formatNumber(k.total)}</td>
                                <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(k.revenue)}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{
                                            width: 60, height: 6, background: 'var(--gray-200)',
                                            borderRadius: 3, overflow: 'hidden'
                                        }}>
                                            <div style={{
                                                width: monthRevenue.total > 0 ? `${(k.revenue / monthRevenue.total * 100)}%` : '0%',
                                                height: '100%',
                                                background: 'var(--primary-500)',
                                                borderRadius: 3
                                            }} />
                                        </div>
                                        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                            {monthRevenue.total > 0 ? ((k.revenue / monthRevenue.total) * 100).toFixed(1) : 0}%
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr style={{ background: 'var(--gray-50)', fontWeight: 700 }}>
                            <td colSpan="6" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                            <td>{formatNumber(totalEggs)}</td>
                            <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(monthRevenue.total)}</td>
                            <td>100%</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
