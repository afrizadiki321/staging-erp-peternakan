import { useState } from 'react';
import {
    Bird, Egg, TrendingUp, Wheat, Activity, AlertTriangle,
    ArrowUpRight, ArrowDownRight, ShoppingCart, Plus
} from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import {
    dashboardStats, productionData, revenueData, recentTransactions,
    formatCurrency, formatNumber
} from '../data/mockData';

export default function Dashboard() {
    const [chartType, setChartType] = useState('produksi');

    const stats = [
        { label: 'Total Ayam', value: formatNumber(dashboardStats.totalAyam), icon: Bird, color: 'green', change: '+250', up: true },
        { label: 'Produksi Telur / Hari', value: formatNumber(dashboardStats.produksiTelur), icon: Egg, color: 'amber', change: '+5.2%', up: true },
        { label: 'Pendapatan Bulan Ini', value: formatCurrency(dashboardStats.pendapatan), icon: TrendingUp, color: 'blue', change: '+12.8%', up: true },
        { label: 'Stok Pakan (kg)', value: formatNumber(dashboardStats.stokPakan), icon: Wheat, color: 'purple', change: '-15%', up: false },
        { label: 'Tingkat Mortalitas', value: dashboardStats.mortalitas + '%', icon: Activity, color: 'red', change: '-0.3%', up: true },
        { label: 'Feed Conversion Ratio', value: dashboardStats.feedConversion, icon: AlertTriangle, color: 'orange', change: '-0.1', up: true },
    ];

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Dashboard</h2>
                        <p>Selamat datang kembali! Berikut ringkasan peternakan Anda.</p>
                    </div>
                    <button className="btn btn-primary">
                        <Plus size={16} /> Catat Produksi
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                {stats.map((stat, i) => (
                    <div className={`stat-card ${stat.color}`} key={i}>
                        <div className={`stat-icon ${stat.color}`}>
                            <stat.icon size={22} />
                        </div>
                        <div className="stat-content">
                            <div className="stat-label">{stat.label}</div>
                            <div className="stat-value">{stat.value}</div>
                            <span className={`stat-change ${stat.up ? 'up' : 'down'}`}>
                                {stat.up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                                {stat.change}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid-2" style={{ marginBottom: 24 }}>
                <div className="card">
                    <div className="card-header">
                        <h3>📈 Grafik Produksi Telur</h3>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button className={`btn btn-sm ${chartType === 'produksi' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChartType('produksi')}>Produksi</button>
                            <button className={`btn btn-sm ${chartType === 'revenue' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChartType('revenue')}>Pendapatan</button>
                        </div>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            {chartType === 'produksi' ? (
                                <AreaChart data={productionData}>
                                    <defs>
                                        <linearGradient id="produksiGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} />
                                    <Tooltip />
                                    <Legend />
                                    <Area type="monotone" dataKey="produksi" stroke="#10b981" strokeWidth={2.5} fill="url(#produksiGrad)" name="Produksi" />
                                    <Line type="monotone" dataKey="target" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" name="Target" dot={false} />
                                </AreaChart>
                            ) : (
                                <BarChart data={revenueData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                    <Tooltip formatter={(v) => formatCurrency(v)} />
                                    <Legend />
                                    <Bar dataKey="pendapatan" fill="#10b981" radius={[4, 4, 0, 0]} name="Pendapatan" />
                                    <Bar dataKey="pengeluaran" fill="#f87171" radius={[4, 4, 0, 0]} name="Pengeluaran" />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>💰 Transaksi Terbaru</h3>
                        <button className="btn btn-sm btn-secondary">Lihat Semua</button>
                    </div>
                    <div>
                        {recentTransactions.map((tx) => (
                            <div key={tx.id} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '12px 0', borderBottom: '1px solid var(--gray-100)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <div style={{
                                        width: 38, height: 38, borderRadius: '50%',
                                        background: tx.tipe === 'masuk' ? 'var(--primary-50)' : '#fef2f2',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        {tx.tipe === 'masuk'
                                            ? <ArrowUpRight size={16} color="var(--primary-600)" />
                                            : <ArrowDownRight size={16} color="var(--red-500)" />
                                        }
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>{tx.deskripsi}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{tx.tanggal}</div>
                                    </div>
                                </div>
                                <div style={{
                                    fontWeight: 700, fontSize: '0.9rem',
                                    color: tx.tipe === 'masuk' ? 'var(--primary-600)' : 'var(--red-500)'
                                }}>
                                    {tx.tipe === 'masuk' ? '+' : '-'}{formatCurrency(tx.jumlah)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <h3>🛒 Quick Actions</h3>
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary"><Egg size={16} /> Catat Produksi Telur</button>
                    <button className="btn btn-secondary"><ShoppingCart size={16} /> Buat Penjualan</button>
                    <button className="btn btn-secondary"><Wheat size={16} /> Input Pakan Masuk</button>
                    <button className="btn btn-secondary"><Bird size={16} /> Update Data Ternak</button>
                </div>
            </div>
        </div>
    );
}
