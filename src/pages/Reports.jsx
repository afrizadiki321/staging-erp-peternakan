import { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart3, FileDown, Calendar, Loader, RefreshCw } from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'];

function getMonthName(idx) {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][idx];
}

export default function Reports() {
    const [activeReport, setActiveReport] = useState('produksi');
    const [loading, setLoading] = useState(true);

    const [kandangData, setKandangData] = useState([]);
    const [produksiData, setProduksiData] = useState([]);
    const [ransumData, setRansumData] = useState([]);
    const [jualBeliData, setJualBeliData] = useState([]);
    const [pengeluaranLain, setPengeluaranLain] = useState([]);
    const [salesData, setSalesData] = useState([]);
    const [purchasesData, setPurchasesData] = useState([]);

    const fetchAllData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [kandangRes, prodRes, ransumRes, jbRes, plRes, salesRes, purchasesRes] = await Promise.all([
                supabase.from('kandang').select('*').eq('is_active', true),
                supabase.from('produksi_harian').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_ransum').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_jual_beli').select('*').order('tanggal', { ascending: true }),
                supabase.from('pengeluaran').select('*'),
                supabase.from('sales_orders').select('*').order('tanggal', { ascending: true }),
                supabase.from('purchase_orders').select('*').order('tanggal', { ascending: true }),
            ]);
            setKandangData(kandangRes.data || []);
            setProduksiData(prodRes.data || []);
            setRansumData(ransumRes.data || []);
            setJualBeliData(jbRes.data || []);
            setPengeluaranLain(plRes.data || []);
            setSalesData(salesRes.data || []);
            setPurchasesData(purchasesRes.data || []);
        } catch (err) {
            console.error('Error fetching reports:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAllData(); }, [fetchAllData]);

    // ===== PRODUCTION DATA =====
    const productionByMonth = useMemo(() => {
        const monthMap = {};
        produksiData.forEach(p => {
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), produksi: 0 };
            monthMap[key].produksi += p.butir || 0;
        });
        return Object.values(monthMap);
    }, [produksiData]);

    const totalProduksi = useMemo(() => produksiData.reduce((a, p) => a + (p.butir || 0), 0), [produksiData]);
    const avgProduksi = useMemo(() => productionByMonth.length > 0 ? Math.round(totalProduksi / productionByMonth.length) : 0, [totalProduksi, productionByMonth]);

    // ===== REVENUE DATA =====
    const revenueByMonth = useMemo(() => {
        const monthMap = {};
        // Pemasukan
        jualBeliData.forEach(j => {
            const d = new Date(j.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0, sort: key };
            monthMap[key].pendapatan += (j.jumlah || 0) * (j.h_jual || 0);
        });
        salesData.forEach(s => {
            const d = new Date(s.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0, sort: key };
            monthMap[key].pendapatan += s.total || 0;
        });
        // Pengeluaran dari ransum (mengkombinasikan produksi pakan dan harga)
        const ransumMap = {};
        produksiData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            if (!t) return;
            const kid = r.kandang_id;
            const subkey = kid ? `${kid}_${t}` : `all_${t}`;
            if (!ransumMap[subkey]) ransumMap[subkey] = { tanggal: t, pakan_kg: 0, harga: 0 };
            ransumMap[subkey].pakan_kg += (parseFloat(r.pakan) || 0);
        });
        ransumData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            if (!t) return;
            const kid = r.kandang_id;
            const subkey = kid ? `${kid}_${t}` : `all_${t}`;
            if (!ransumMap[subkey]) ransumMap[subkey] = { tanggal: t, pakan_kg: 0, harga: 0 };
            ransumMap[subkey].harga = (r.harga || 0);
        });

        Object.values(ransumMap).forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0, sort: key };
            monthMap[key].pengeluaran += (r.pakan_kg || 0) * (r.harga || 0);
        });

        purchasesData.forEach(p => {
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0, sort: key };
            monthMap[key].pengeluaran += p.total || 0;
        });

        // Spread pengeluaran lain across months
        pengeluaranLain.forEach(p => {
            if (!p.tanggal) return;
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0, sort: key };
            monthMap[key].pengeluaran += (p.jumlah || 1) * (p.biaya || p.nominal || 0);
        });

        const entries = Object.values(monthMap);
        return entries.sort((a, b) => (a.sort || '').localeCompare(b.sort || ''));
    }, [jualBeliData, salesData, ransumData, purchasesData, pengeluaranLain, produksiData]);

    // ===== FLOCK PIE CHART (using kandang + produksi) =====
    const produksiByKandang = useMemo(() => {
        // Summarize production by kandang from produksi_harian
        const map = {};
        produksiData.forEach(p => {
            const kid = p.kandang_id;
            if (!kid) return;
            if (!map[kid]) map[kid] = { butir: 0, kg: 0 };
            map[kid].butir += p.butir || 0;
            map[kid].kg += parseFloat(p.kg) || 0;
        });
        return kandangData.map(k => ({
            name: k.nama,
            value: map[k.id]?.butir || 0,
            kg: map[k.id]?.kg || 0,
        })).filter(f => f.value > 0);
    }, [kandangData, produksiData]);

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <Loader size={32} className="spin" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data laporan...</p>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>
            </div>
        );
    }

    // ===== EXPORT CSV =====
    const exportCSV = () => {
        let csvContent = '';
        let filename = '';

        if (activeReport === 'produksi') {
            filename = 'laporan_produksi.csv';
            csvContent = 'Bulan,Total Produksi (butir)\n';
            productionByMonth.forEach(r => {
                csvContent += `${r.bulan},${r.produksi}\n`;
            });
            csvContent += `\nTotal,${totalProduksi}\n`;
            csvContent += `Rata-rata/Bulan,${avgProduksi}\n`;
        } else if (activeReport === 'keuangan') {
            filename = 'laporan_keuangan.csv';
            csvContent = 'Bulan,Pendapatan,Pengeluaran,Laba,Margin (%)\n';
            revenueByMonth.forEach(r => {
                const laba = r.pendapatan - r.pengeluaran;
                const margin = r.pendapatan > 0 ? ((laba / r.pendapatan) * 100).toFixed(1) : '0.0';
                csvContent += `${r.bulan},${r.pendapatan},${r.pengeluaran},${laba},${margin}\n`;
            });
            const totP = revenueByMonth.reduce((a, r) => a + r.pendapatan, 0);
            const totE = revenueByMonth.reduce((a, r) => a + r.pengeluaran, 0);
            csvContent += `\nTotal,${totP},${totE},${totP - totE}\n`;
        } else {
            filename = 'laporan_per_kandang.csv';
            csvContent = 'Kandang,Strain,Populasi,Total Produksi (butir)\n';
            kandangData.forEach(k => {
                const summary = produksiByKandang.find(p => p.name === k.nama);
                csvContent += `${k.nama},${k.strain || '-'},${k.jumlah || 0},${summary?.value || 0}\n`;
            });
        }

        // BOM for Excel compatibility with Indonesian characters
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        URL.revokeObjectURL(link.href);
    };

    const exportPrint = () => {
        window.print();
    };

    return (
        <div>
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Laporan</h2>
                        <p>Analisis dan laporan operasional peternakan.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary" onClick={fetchAllData}><RefreshCw size={16} /> Refresh</button>
                        <button className="btn btn-secondary" onClick={exportPrint}><FileDown size={16} /> Print</button>
                        <button className="btn btn-primary" onClick={exportCSV}><FileDown size={16} /> Export CSV</button>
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
                                <div className="stat-label">Total Produksi</div>
                                <div className="stat-value">{formatNumber(totalProduksi)}</div>
                            </div>
                        </div>
                        <div className="stat-card amber">
                            <div className="stat-icon amber"><BarChart3 size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Rata-rata / Bulan</div>
                                <div className="stat-value">{formatNumber(avgProduksi)}</div>
                            </div>
                        </div>
                        <div className="stat-card blue">
                            <div className="stat-icon blue"><BarChart3 size={22} /></div>
                            <div className="stat-content">
                                <div className="stat-label">Total Periode</div>
                                <div className="stat-value">{productionByMonth.length} bulan</div>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header">
                            <h3>Tren Produksi Bulanan</h3>
                        </div>
                        <div className="chart-container" style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                {productionByMonth.length > 0 ? (
                                    <LineChart data={productionByMonth}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} />
                                        <Tooltip />
                                        <Legend />
                                        <Line type="monotone" dataKey="produksi" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} name="Produksi Aktual" />
                                    </LineChart>
                                ) : (
                                    <BarChart data={[{ bulan: '-', produksi: 0 }]}>
                                        <XAxis dataKey="bulan" />
                                        <YAxis />
                                        <Bar dataKey="produksi" fill="#10b981" />
                                    </BarChart>
                                )}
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
                                {revenueByMonth.length > 0 ? (
                                    <BarChart data={revenueByMonth}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} tickFormatter={(v) => `${v / 1000000}jt`} />
                                        <Tooltip formatter={(v) => formatCurrency(v)} />
                                        <Legend />
                                        <Bar dataKey="pendapatan" fill="#10b981" radius={[4, 4, 0, 0]} name="Pendapatan" />
                                        <Bar dataKey="pengeluaran" fill="#f87171" radius={[4, 4, 0, 0]} name="Pengeluaran" />
                                    </BarChart>
                                ) : (
                                    <BarChart data={[{ bulan: '-', pendapatan: 0, pengeluaran: 0 }]}>
                                        <XAxis dataKey="bulan" />
                                        <YAxis />
                                        <Bar dataKey="pendapatan" fill="#10b981" name="Pendapatan" />
                                    </BarChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>Ringkasan Keuangan</h3>
                        </div>
                        {revenueByMonth.length === 0 ? (
                            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data keuangan.</div>
                        ) : (
                            <table className="data-table">
                                <thead>
                                    <tr><th>Bulan</th><th>Pendapatan</th><th>Pengeluaran</th><th>Laba</th><th>Margin</th></tr>
                                </thead>
                                <tbody>
                                    {revenueByMonth.map(r => {
                                        const laba = r.pendapatan - r.pengeluaran;
                                        const margin = r.pendapatan > 0 ? ((laba / r.pendapatan) * 100).toFixed(1) : '0.0';
                                        return (
                                            <tr key={r.bulan + (r.sort || '')}>
                                                <td style={{ fontWeight: 600 }}>{r.bulan}</td>
                                                <td style={{ color: 'var(--primary-600)' }}>{formatCurrency(r.pendapatan)}</td>
                                                <td style={{ color: 'var(--red-500)' }}>{formatCurrency(r.pengeluaran)}</td>
                                                <td style={{ fontWeight: 700 }}>{formatCurrency(laba)}</td>
                                                <td><span className={`badge ${parseFloat(margin) > 0 ? 'badge-green' : 'badge-red'}`}>{margin}%</span></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td style={{ fontWeight: 700 }}>TOTAL</td>
                                        <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(revenueByMonth.reduce((a, r) => a + r.pendapatan, 0))}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--red-500)' }}>{formatCurrency(revenueByMonth.reduce((a, r) => a + r.pengeluaran, 0))}</td>
                                        <td style={{ fontWeight: 700 }}>{formatCurrency(revenueByMonth.reduce((a, r) => a + (r.pendapatan - r.pengeluaran), 0))}</td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            </table>
                        )}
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
                                {produksiByKandang.length > 0 ? (
                                    <PieChart>
                                        <Pie data={produksiByKandang} cx="50%" cy="50%" innerRadius={60} outerRadius={110} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                                            {produksiByKandang.map((_, i) => (
                                                <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                ) : (
                                    <BarChart data={[{ name: '-', value: 0 }]}>
                                        <XAxis dataKey="name" />
                                        <YAxis />
                                        <Bar dataKey="value" fill="#3b82f6" />
                                    </BarChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="data-table-card">
                        <div className="data-table-header">
                            <h3>Detail per Kandang</h3>
                        </div>
                        {kandangData.length === 0 ? (
                            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data kandang.</div>
                        ) : (
                            <table className="data-table">
                                <thead>
                                    <tr><th>Kandang</th><th>Strain</th><th>Populasi</th><th>Total Produksi</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {kandangData.map(k => {
                                        const summary = produksiByKandang.find(p => p.name === k.nama);
                                        return (
                                            <tr key={k.id}>
                                                <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                                <td>{k.strain || '-'}</td>
                                                <td>{formatNumber(parseInt(k.jumlah) || 0)}</td>
                                                <td>{formatNumber(summary?.value || 0)} butir</td>
                                                <td><span className={`badge ${k.status === 'Aktif' ? 'badge-green' : k.status === 'Pullet' ? 'badge-blue' : 'badge-red'}`}>{k.status || 'Aktif'}</span></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
