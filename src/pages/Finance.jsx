import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { revenueData, journalEntries, formatCurrency } from '../data/mockData';

export default function Finance() {
    const totalPendapatan = revenueData[revenueData.length - 1].pendapatan;
    const totalPengeluaran = revenueData[revenueData.length - 1].pengeluaran;
    const labaRugi = totalPendapatan - totalPengeluaran;

    return (
        <div>
            <div className="page-header">
                <h2>Keuangan</h2>
                <p>Ringkasan keuangan dan jurnal umum peternakan.</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pendapatan</div>
                        <div className="stat-value">{formatCurrency(totalPendapatan)}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> +12.8%</span>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><TrendingDown size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pengeluaran</div>
                        <div className="stat-value">{formatCurrency(totalPengeluaran)}</div>
                        <span className="stat-change down"><ArrowDownRight size={13} /> +7.4%</span>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Laba Bersih</div>
                        <div className="stat-value">{formatCurrency(labaRugi)}</div>
                        <span className="stat-change up"><ArrowUpRight size={13} /> +18.2%</span>
                    </div>
                </div>
            </div>

            <div className="grid-2" style={{ marginBottom: 24 }}>
                <div className="card">
                    <div className="card-header">
                        <h3>📊 Arus Kas</h3>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={revenueData}>
                                <defs>
                                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f87171" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="bulan" fontSize={12} />
                                <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                <Tooltip formatter={(v) => formatCurrency(v)} />
                                <Legend />
                                <Area type="monotone" dataKey="pendapatan" stroke="#10b981" strokeWidth={2} fill="url(#incGrad)" name="Pendapatan" />
                                <Area type="monotone" dataKey="pengeluaran" stroke="#f87171" strokeWidth={2} fill="url(#expGrad)" name="Pengeluaran" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>💰 Laba / Rugi per Bulan</h3>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={revenueData.map(r => ({ ...r, laba: r.pendapatan - r.pengeluaran }))}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="bulan" fontSize={12} />
                                <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                <Tooltip formatter={(v) => formatCurrency(v)} />
                                <Bar dataKey="laba" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Laba Bersih" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>📋 Jurnal Umum</h3>
                    <button className="btn btn-sm btn-secondary">Export</button>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>No. Jurnal</th>
                            <th>Tanggal</th>
                            <th>Deskripsi</th>
                            <th>Akun Debit</th>
                            <th>Akun Kredit</th>
                            <th>Jumlah</th>
                        </tr>
                    </thead>
                    <tbody>
                        {journalEntries.map(entry => (
                            <tr key={entry.id}>
                                <td style={{ fontWeight: 600 }}>{entry.id}</td>
                                <td>{entry.tanggal}</td>
                                <td>{entry.deskripsi}</td>
                                <td><span className="badge badge-green">{entry.debit}</span></td>
                                <td><span className="badge badge-red">{entry.kredit}</span></td>
                                <td style={{ fontWeight: 700 }}>{formatCurrency(entry.jumlah)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
