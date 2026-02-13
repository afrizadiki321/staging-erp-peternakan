import { useState } from 'react';
import { BarChart3, FileDown, Calendar } from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { productionData, revenueData, flocks, formatCurrency, formatNumber } from '../data/mockData';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444'];

export default function Reports() {
    const [activeReport, setActiveReport] = useState('produksi');

    const produksiByKandang = flocks.map(f => ({
        name: f.kandang,
        value: parseInt(f.produksi),
    }));

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Laporan</h2>
                        <p>Analisis dan laporan operasional peternakan.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary"><Calendar size={16} /> Periode</button>
                        <button className="btn btn-primary"><FileDown size={16} /> Export PDF</button>
                    </div>
                </div>
            </div>

            <div className="tabs">
                <button className={`tab-btn ${activeReport === 'produksi' ? 'active' : ''}`} onClick={() => setActiveReport('produksi')}>📈 Produksi</button>
                <button className={`tab-btn ${activeReport === 'keuangan' ? 'active' : ''}`} onClick={() => setActiveReport('keuangan')}>💰 Keuangan</button>
                <button className={`tab-btn ${activeReport === 'kandang' ? 'active' : ''}`} onClick={() => setActiveReport('kandang')}>🏠 Per Kandang</button>
            </div>

            {activeReport === 'produksi' && (
                <div>
                    <div className="stats-grid">
                        <div className="stat-card green">
                            <div className="stat-icon green"><BarChart3 size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Total Produksi (7 bulan)</div>
                                <div className="stat-value">{formatNumber(productionData.reduce((a, b) => a + b.produksi, 0))}</div>
                            </div>
                        </div>
                        <div className="stat-card amber">
                            <div className="stat-icon amber"><BarChart3 size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Rata-rata / Bulan</div>
                                <div className="stat-value">{formatNumber(Math.round(productionData.reduce((a, b) => a + b.produksi, 0) / productionData.length))}</div>
                            </div>
                        </div>
                        <div className="stat-card blue">
                            <div className="stat-icon blue"><BarChart3 size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Pencapaian Target</div>
                                <div className="stat-value">96.5%</div>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header">
                            <h3>Tren Produksi vs Target</h3>
                        </div>
                        <div className="chart-container" style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={productionData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} />
                                    <Tooltip />
                                    <Legend />
                                    <Line type="monotone" dataKey="produksi" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} name="Produksi Aktual" />
                                    <Line type="monotone" dataKey="target" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Target" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            )}

            {activeReport === 'keuangan' && (
                <div>
                    <div className="card" style={{ marginBottom: 24 }}>
                        <div className="card-header">
                            <h3>Pendapatan vs Pengeluaran</h3>
                        </div>
                        <div className="chart-container" style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={revenueData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="bulan" fontSize={12} />
                                    <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                    <Tooltip formatter={(v) => formatCurrency(v)} />
                                    <Legend />
                                    <Bar dataKey="pendapatan" fill="#10b981" radius={[4, 4, 0, 0]} name="Pendapatan" />
                                    <Bar dataKey="pengeluaran" fill="#f87171" radius={[4, 4, 0, 0]} name="Pengeluaran" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>Ringkasan Keuangan</h3>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr><th>Bulan</th><th>Pendapatan</th><th>Pengeluaran</th><th>Laba</th><th>Margin</th></tr>
                            </thead>
                            <tbody>
                                {revenueData.map(r => {
                                    const laba = r.pendapatan - r.pengeluaran;
                                    const margin = ((laba / r.pendapatan) * 100).toFixed(1);
                                    return (
                                        <tr key={r.bulan}>
                                            <td style={{ fontWeight: 600 }}>{r.bulan}</td>
                                            <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(r.pendapatan)}</td>
                                            <td style={{ color: 'var(--red-500)' }}>{formatCurrency(r.pengeluaran)}</td>
                                            <td style={{ fontWeight: 700 }}>{formatCurrency(laba)}</td>
                                            <td><span className="badge badge-green">{margin}%</span></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeReport === 'kandang' && (
                <div className="grid-2">
                    <div className="card">
                        <div className="card-header">
                            <h3>Persentase Produksi per Kandang</h3>
                        </div>
                        <div className="chart-container" style={{ height: 300 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={produksiByKandang} cx="50%" cy="50%" innerRadius={60} outerRadius={110} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                                        {produksiByKandang.map((_, i) => (
                                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>Detail per Kandang</h3>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr><th>Kandang</th><th>Strain</th><th>Populasi</th><th>Produksi</th><th>Mortalitas</th></tr>
                            </thead>
                            <tbody>
                                {flocks.map(f => (
                                    <tr key={f.id}>
                                        <td style={{ fontWeight: 600 }}>{f.kandang}</td>
                                        <td>{f.strain}</td>
                                        <td>{formatNumber(f.jumlah)}</td>
                                        <td><span className={`badge ${parseInt(f.produksi) > 80 ? 'badge-green' : parseInt(f.produksi) > 50 ? 'badge-amber' : 'badge-red'}`}>{f.produksi}</span></td>
                                        <td>{f.mortalitas}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
