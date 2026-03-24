import { useState } from 'react';
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { revenueData, journalEntries, formatCurrency } from '../data/mockData';

export default function Finance() {
    const [activeTab, setActiveTab] = useState('overview');

    const totalPendapatan = revenueData[revenueData.length - 1].pendapatan;
    const totalPengeluaran = revenueData[revenueData.length - 1].pengeluaran;
    const labaRugi = totalPendapatan - totalPengeluaran;

    // --- MOCK DATA FOR EXCEL VIEW ---
    const ransumData = [
        { no: 1, tanggal: '1/1/2026', hendy: 463, harga: 7350 },
        { no: 2, tanggal: '1/2/2026', hendy: 463, harga: 7350 },
        { no: 3, tanggal: '1/3/2026', hendy: 463, harga: 7350 },
        { no: 4, tanggal: '1/4/2026', hendy: 463, harga: 7350 },
        { no: 5, tanggal: '1/5/2026', hendy: 462, harga: 7350 },
        { no: 6, tanggal: '1/6/2026', hendy: 462, harga: 7350 },
        { no: 7, tanggal: '1/7/2026', hendy: 462, harga: 7350 },
        { no: 8, tanggal: '1/8/2026', hendy: 462, harga: 7350 },
        { no: 9, tanggal: '1/9/2026', hendy: 462, harga: 7350 },
        { no: 10, tanggal: '1/10/2026', hendy: 462, harga: 7350 },
    ];

    const jualBeliData = [
        { tanggal: '3/1/2026', nama: 'Pur', siaran: 26300, jumlah: 240, hJual: 25300 },
        { tanggal: '4/1/2026', nama: 'Pur', siaran: 26300, jumlah: 440, hJual: 25300 },
        { tanggal: '7/1/2026', nama: 'Pur', siaran: 25800, jumlah: 390, hJual: 24800 },
        { tanggal: '11/1/2026', nama: 'Pur', siaran: 25500, jumlah: 430, hJual: 24500 },
        { tanggal: '15/1/2026', nama: 'Pur', siaran: 24700, jumlah: 10, hJual: 23700 },
        { tanggal: '17/1/2026', nama: 'Pur', siaran: 24700, jumlah: 990, hJual: 23700 },
        { tanggal: '3/1/2026', nama: 'Alex', siaran: 26300, jumlah: 15, hJual: 19300 },
        { tanggal: '5/1/2026', nama: 'Alex', siaran: 26000, jumlah: 10, hJual: 19000 },
        { tanggal: '6/1/2026', nama: 'Alex', siaran: 25800, jumlah: 15, hJual: 18800 },
        { tanggal: '8/1/2026', nama: 'Alex', siaran: 25800, jumlah: 15, hJual: 18800 },
    ];

    const totalRansum = 105140200; // Hardcoded based on image
    const totalJualBeli = 110168500; // Hardcoded based on image
    const pemasukanTelor = 110168500;
    const pengeluaranRansum = 105340200;
    const pengeluaranPpn = 10000000;

    return (
        <div>
            <div className="page-header">
                <h2>Keuangan</h2>
                <p>Ringkasan keuangan dan pembukuan harian peternakan.</p>
            </div>

            <div className="tabs">
                <button 
                    className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview & Grafik
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'excel' ? 'active' : ''}`}
                    onClick={() => setActiveTab('excel')}
                >
                    Buku Kas Harian (Spreadsheet)
                </button>
            </div>

            {activeTab === 'overview' && (
                <>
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
                </>
            )}

            {activeTab === 'excel' && (
                <div>
                    <style>{`
                        .excel-dashboard {
                            font-family: 'Arial', sans-serif;
                        }
                        .excel-panel {
                            background: white;
                            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                        }
                        .excel-table {
                            width: 100%;
                            border-collapse: collapse;
                            font-size: 11px;
                        }
                        .excel-table th, .excel-table td {
                            border: 1px solid #d1d5db;
                            padding: 6px 8px;
                            text-align: center;
                        }
                        .excel-table th {
                            color: white;
                            font-weight: 600;
                        }
                        .excel-table.green-theme th { background: #15803d; }
                        .excel-table.blue-theme th { background: #3b82f6; }
                        .excel-table.red-theme th { background: #b91c1c; }
                        .excel-table tfoot td {
                            background: #eab308;
                            color: black;
                            font-weight: bold;
                        }
                        .excel-table tbody tr:nth-child(even) { background: #f9fafb; }
                    `}</style>

                    <div className="excel-dashboard" style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(400px, 1.3fr) 300px', gap: '12px', alignItems: 'start', overflowX: 'auto', paddingBottom: '20px' }}>
                        {/* RANSUM TABLE */}
                        <div className="excel-panel">
                            <table className="excel-table green-theme">
                                <thead>
                                    <tr>
                                        <th colSpan="5" style={{ background: '#14532d', padding: '6px', textAlign: 'left' }}>RANSUM ⬇️</th>
                                    </tr>
                                    <tr>
                                        <th>NO</th>
                                        <th>TANGGAL</th>
                                        <th>HENDY</th>
                                        <th>HARGA</th>
                                        <th>TOTAL</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ransumData.map((row) => (
                                        <tr key={row.no}>
                                            <td>{row.no}</td>
                                            <td>{row.tanggal}</td>
                                            <td>{row.hendy}</td>
                                            <td>{formatCurrency(row.harga)}</td>
                                            <td>{formatCurrency(row.hendy * row.harga)}</td>
                                        </tr>
                                    ))}
                                    {/* Empty rows to match height */}
                                    <tr><td colSpan={5} style={{height: 25}}></td></tr>
                                    <tr><td colSpan={5} style={{height: 25}}></td></tr>
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="4" style={{ textAlign: 'center' }}>TOTAL</td>
                                        <td>{formatCurrency(totalRansum)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        {/* JUAL BELI TABLE */}
                        <div className="excel-panel">
                            <table className="excel-table blue-theme">
                                <thead>
                                    <tr>
                                        <th colSpan="6" style={{ background: '#1e3a8a', padding: '6px', textAlign: 'left' }}>JUAL BELI ⬇️ 📄</th>
                                    </tr>
                                    <tr>
                                        <th>TANGGAL</th>
                                        <th>NAMA</th>
                                        <th>SIARAN</th>
                                        <th>JUMLAH</th>
                                        <th>H. JUAL</th>
                                        <th>TOTAL</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jualBeliData.map((row, idx) => (
                                        <tr key={idx}>
                                            <td>{row.tanggal}</td>
                                            <td>{row.nama}</td>
                                            <td>{formatCurrency(row.siaran)}</td>
                                            <td>{row.jumlah}</td>
                                            <td>{formatCurrency(row.hJual)}</td>
                                            <td>{formatCurrency(row.jumlah * row.hJual)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: 'center' }}>TOTAL</td>
                                        <td>{formatCurrency(totalJualBeli)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        {/* SUMMARIES TABLE */}
                        <div className="excel-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: 10, background: 'transparent', boxShadow: 'none' }}>
                            {/* PEMASUKAN */}
                            <div style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                <h4 style={{ textAlign: 'center', margin: '8px 0', fontSize: '13px' }}>PEMASUKAN</h4>
                                <table className="excel-table red-theme">
                                    <thead>
                                        <tr><th colSpan="2" style={{ background: '#b91c1c', textAlign: 'left' }}>MASUK ⬇️</th></tr>
                                        <tr><th>NAMA</th><th>NOMINAL</th></tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>SALDO</td><td></td></tr>
                                        <tr><td>TELOR</td><td>{formatCurrency(pemasukanTelor)}</td></tr>
                                        <tr><td style={{height: 25}}></td><td></td></tr>
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td style={{ textAlign: 'center' }}>TOTAL</td>
                                            <td>{formatCurrency(pemasukanTelor)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* PENGELUARAN */}
                            <div style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                <h4 style={{ textAlign: 'center', margin: '8px 0', fontSize: '13px' }}>PENGELUARAN</h4>
                                <table className="excel-table red-theme">
                                    <thead>
                                        <tr><th colSpan="2" style={{ background: '#b91c1c', textAlign: 'left' }}>KELUAR ⬇️</th></tr>
                                        <tr><th>NAMA</th><th>NOMINAL</th></tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>RANSUM</td><td>{formatCurrency(pengeluaranRansum)}</td></tr>
                                        <tr><td>PPN</td><td>{formatCurrency(pengeluaranPpn)}</td></tr>
                                        <tr><td style={{height: 25}}></td><td></td></tr>
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td style={{ textAlign: 'center' }}>TOTAL</td>
                                            <td>{formatCurrency(pengeluaranRansum + pengeluaranPpn)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* KEUANGAN */}
                            <div style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                <h4 style={{ textAlign: 'center', margin: '8px 0', fontSize: '13px' }}>KEUANGAN</h4>
                                <table className="excel-table red-theme">
                                    <thead>
                                        <tr><th colSpan="2" style={{ background: '#b91c1c', textAlign: 'left' }}>UANG ⬇️</th></tr>
                                        <tr><th>NAMA</th><th>NOMINAL</th></tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>MASUK</td><td>{formatCurrency(pemasukanTelor)}</td></tr>
                                        <tr><td>KELUAR</td><td>{formatCurrency(pengeluaranRansum + pengeluaranPpn)}</td></tr>
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td style={{ textAlign: 'center' }}>TOTAL</td>
                                            <td>{formatCurrency(pemasukanTelor - (pengeluaranRansum + pengeluaranPpn))}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
