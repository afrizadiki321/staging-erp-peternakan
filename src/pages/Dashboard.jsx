import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Bird, Egg, TrendingUp, TrendingDown, Activity, AlertTriangle,
    ArrowUpRight, ArrowDownRight, ShoppingCart, Plus, Loader, RefreshCw, Package, Scissors
} from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

function getMonthName(idx) {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][idx];
}

function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export default function Dashboard() {
    const navigate = useNavigate();
    const [chartType, setChartType] = useState('produksi');
    const [loading, setLoading] = useState(true);

    // Dynamic data
    const [kandangData, setKandangData] = useState([]);
    const [produksiData, setProduksiData] = useState([]);
    const [ransumData, setRansumData] = useState([]);
    const [jualBeliData, setJualBeliData] = useState([]);
    const [salesData, setSalesData] = useState([]);
    const [salesItemsData, setSalesItemsData] = useState([]);
    const [purchasesData, setPurchasesData] = useState([]);
    const [pengeluaranLain, setPengeluaranLain] = useState([]);

    const fetchAllData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [kandangRes, prodRes, ransumRes, jbRes, salesRes, salesItemsRes, purchasesRes, pengeluaranRes] = await Promise.all([
                supabase.from('kandang').select('*').eq('is_active', true),
                supabase.from('produksi_harian').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_ransum').select('*').order('tanggal', { ascending: true }),
                supabase.from('finance_jual_beli').select('*').order('tanggal', { ascending: true }),
                supabase.from('sales_orders').select('*').order('tanggal', { ascending: false }),
                supabase.from('sales_items').select('*'),
                supabase.from('purchase_orders').select('*').order('tanggal', { ascending: false }).limit(10),
                supabase.from('pengeluaran').select('*').order('tanggal', { ascending: false }),
            ]);

            setKandangData(kandangRes.data || []);
            setProduksiData(prodRes.data || []);
            setRansumData(ransumRes.data || []);
            setJualBeliData(jbRes.data || []);
            setSalesData(salesRes.data || []);
            setSalesItemsData(salesItemsRes.data || []);
            setPurchasesData(purchasesRes.data || []);
            setPengeluaranLain(pengeluaranRes.data || []);
        } catch (err) {
            console.error('Error fetching dashboard:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAllData(); }, [fetchAllData]);

    // ===== CALCULATED STATS =====
    const totalAyam = useMemo(() => {
        let total = 0;
        kandangData.forEach(k => {
            const kandangProduksi = produksiData
                .filter(p => p.kandang_id === k.id)
                .sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
            let currentPop = parseInt(k.jumlah_awal) || parseInt(k.jumlah) || 0;
            // Kalkulasi murni: kurangi mati + afkir secara kumulatif dari jumlah_awal
            kandangProduksi.forEach(p => {
                currentPop -= (p.mati || 0) + (p.afkir || 0);
            });
            total += Math.max(0, currentPop);
        });
        return total;
    }, [kandangData, produksiData]);
    const totalKandang = kandangData.length;

    // Total Afkir all-time
    const totalAfkirAllTime = useMemo(() => {
        return produksiData.reduce((a, p) => a + (p.afkir || 0), 0);
    }, [produksiData]);

    // Total Afkir bulan ini
    const totalAfkirBulanIni = useMemo(() => {
        const now = new Date();
        return produksiData
            .filter(p => {
                const d = new Date(p.tanggal + 'T00:00:00');
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            })
            .reduce((a, p) => a + (p.afkir || 0), 0);
    }, [produksiData]);

    // Produksi Telur - latest day's production in KG
    const totalProduksi = useMemo(() => {
        if (produksiData.length === 0) return { kg: 0, butir: 0, tanggal: '' };
        const latestDate = produksiData[produksiData.length - 1]?.tanggal;
        const latestData = produksiData.filter(p => p.tanggal === latestDate);
        return {
            kg: latestData.reduce((a, p) => a + (parseFloat(p.kg) || 0), 0),
            butir: latestData.reduce((a, p) => a + (p.butir || 0), 0),
            tanggal: latestDate
        };
    }, [produksiData]);

    // Stock Telur = total produksi KG - total terjual KG
    const stockTelur = useMemo(() => {
        // Total IN from produksi (all time)
        const totalIn = produksiData.reduce((a, p) => {
            const kgKantong = parseFloat(p.kg_kantong) || 0;
            const kgKrem = parseFloat(p.kg_krem) || 0;
            const kgBs = parseFloat(p.kg_bs) || 0;
            const kgFresh = parseFloat(p.kg_fresh) || 0;
            return a + kgKantong + kgKrem + kgBs + kgFresh;
        }, 0);

        // Total OUT from sales (Lunas/Dikirim)
        const completedSales = salesData.filter(s => ['Lunas', 'Dikirim'].includes(s.status));
        const completedSalesIds = completedSales.map(s => s.id);
        let salesOut = 0;
        salesItemsData.forEach(item => {
            if (completedSalesIds.includes(item.sales_order_id) && item.satuan === 'kg') {
                salesOut += parseFloat(item.jumlah) || 0;
            }
        });

        // Total OUT from finance_jual_beli
        const jbOut = jualBeliData.reduce((a, j) => a + (parseFloat(j.jumlah) || 0), 0);

        return Math.max(0, totalIn - salesOut - jbOut);
    }, [produksiData, salesData, salesItemsData, jualBeliData]);

    const totalPendapatan = useMemo(() => {
        return jualBeliData.reduce((a, j) => a + ((j.jumlah || 0) * (j.h_jual || 0)), 0) +
            salesData.reduce((a, s) => a + (s.total || 0), 0);
    }, [jualBeliData, salesData]);

    const combinedRansumData = useMemo(() => {
        const map = {};
        produksiData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            const kid = r.kandang_id;
            if (!t) return;
            const key = kid ? `${kid}_${t}` : `all_${t}`;
            if (!map[key]) map[key] = { id: key, tanggal: t, kandang_id: kid, pakan_kg: 0, harga: 0 };
            map[key].pakan_kg += (parseFloat(r.pakan) || 0);
        });
        ransumData.forEach(r => {
            const t = r.tanggal ? r.tanggal.slice(0, 10) : null;
            const kid = r.kandang_id;
            if (!t) return;
            const key = kid ? `${kid}_${t}` : `all_${t}`;
            if (!map[key]) map[key] = { id: key, tanggal: t, kandang_id: kid, pakan_kg: 0, harga: 0 };
            map[key].harga = (r.harga || 0);
        });
        return Object.values(map).filter(r => r.pakan_kg > 0 || r.harga > 0);
    }, [produksiData, ransumData]);

    const totalPengeluaran = useMemo(() => {
        const pTotal = pengeluaranLain.reduce((a, p) => a + ((p.jumlah || 1) * (p.biaya || p.nominal || 0)), 0);
        const rTotal = combinedRansumData.reduce((a, r) => a + (r.pakan_kg * r.harga), 0);
        const puTotal = purchasesData.reduce((a, p) => a + (p.total || 0), 0);
        return pTotal + rTotal + puTotal;
    }, [pengeluaranLain, combinedRansumData, purchasesData]);

    const pendapatanBersih = totalPendapatan - totalPengeluaran;

    // Mortalitas from actual production data (total deaths this month / total population)
    const mortalitas = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const totalMati = produksiData
            .filter(p => {
                const d = new Date(p.tanggal + 'T00:00:00');
                return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            })
            .reduce((a, p) => a + (p.mati || 0), 0);
        if (totalAyam <= 0) return '0';
        return ((totalMati / totalAyam) * 100).toFixed(1);
    }, [produksiData, totalAyam]);

    // ===== PRODUCTION CHART DATA =====
    const productionChartData = useMemo(() => {
        const monthMap = {};
        produksiData.forEach(p => {
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), produksi: 0 };
            monthMap[key].produksi += p.butir || 0;
        });
        return Object.values(monthMap);
    }, [produksiData]);

    // ===== REVENUE CHART DATA =====
    const revenueChartData = useMemo(() => {
        const monthMap = {};
        // Pemasukan from jual beli
        jualBeliData.forEach(j => {
            const d = new Date(j.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0 };
            monthMap[key].pendapatan += (j.jumlah || 0) * (j.h_jual || 0);
        });
        // Pemasukan from sales orders
        salesData.forEach(s => {
            const d = new Date(s.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0 };
            monthMap[key].pendapatan += s.total || 0;
        });
        // Pengeluaran from ransum
        combinedRansumData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0 };
            monthMap[key].pengeluaran += r.pakan_kg * r.harga;
        });
        // Pengeluaran from purchases
        purchasesData.forEach(p => {
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0 };
            monthMap[key].pengeluaran += p.total || 0;
        });
        // Pengeluaran from pengeluaran lain
        pengeluaranLain.forEach(p => {
            const d = new Date(p.tanggal + 'T00:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { bulan: getMonthName(d.getMonth()), pendapatan: 0, pengeluaran: 0 };
            monthMap[key].pengeluaran += (p.jumlah || 1) * (p.biaya || p.nominal || 0);
        });
        return Object.values(monthMap);
    }, [jualBeliData, salesData, combinedRansumData, purchasesData, pengeluaranLain]);

    // ===== RECENT TRANSACTIONS =====
    const recentTransactions = useMemo(() => {
        const items = [];
        // From finance jual beli
        jualBeliData.slice(-5).forEach(j => {
            items.push({
                id: 'jb-' + j.id,
                deskripsi: `Jual telur ke ${j.nama}`,
                jumlah: (j.jumlah || 0) * (j.h_jual || 0),
                tipe: 'masuk',
                tanggal: j.tanggal,
            });
        });
        // From sales orders
        salesData.slice(0, 5).forEach(s => {
            items.push({
                id: 'so-' + s.id,
                deskripsi: `Penjualan ke ${s.pelanggan}`,
                jumlah: s.total || 0,
                tipe: 'masuk',
                tanggal: s.tanggal,
            });
        });
        // From ransum 
        combinedRansumData.slice(-3).forEach(r => {
            items.push({
                id: 'rs-' + r.id,
                deskripsi: `Pemakaian Ransum (${r.pakan_kg} KG)`,
                jumlah: r.pakan_kg * r.harga,
                tipe: 'keluar',
                tanggal: r.tanggal,
            });
        });
        // From purchase orders
        purchasesData.slice(0, 3).forEach(p => {
            items.push({
                id: 'po-' + p.id,
                deskripsi: `Pembelian dari ${p.supplier}`,
                jumlah: p.total || 0,
                tipe: 'keluar',
                tanggal: p.tanggal,
            });
        });
        // From pengeluaran lain
        pengeluaranLain.slice(0, 3).forEach(p => {
            items.push({
                id: 'pl-' + p.id,
                deskripsi: p.nama || p.keterangan || 'Pengeluaran',
                jumlah: (p.jumlah || 1) * (p.biaya || p.nominal || 0),
                tipe: 'keluar',
                tanggal: p.tanggal,
            });
        });
        return items.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')).slice(0, 8);
    }, [jualBeliData, salesData, combinedRansumData, purchasesData, pengeluaranLain]);

    const stats = [
        { label: 'Total Ayam', value: formatNumber(totalAyam), icon: Bird, color: 'green', change: `${totalKandang} kandang`, up: true, route: '/ternak' },
        { label: 'Produksi Telur', value: totalProduksi.kg > 0 ? `${totalProduksi.kg.toFixed(1)} KG` : formatNumber(totalProduksi.butir), icon: Egg, color: 'amber', change: totalProduksi.tanggal ? `Terakhir: ${formatDateShort(totalProduksi.tanggal)}` : '-', up: true, route: '/produksi' },
        { label: 'Stock Telur', value: `${stockTelur.toFixed(1)} KG`, icon: Package, color: stockTelur < 50 ? 'red' : 'blue', change: stockTelur < 50 ? '⚠ Stock rendah!' : 'Tersedia', up: stockTelur >= 50, route: '/stock-telur' },
        { label: 'Afkir Bulan Ini', value: formatNumber(totalAfkirBulanIni) + ' ekor', icon: Scissors, color: totalAfkirBulanIni > 0 ? 'amber' : 'green', change: `Total: ${formatNumber(totalAfkirAllTime)} ekor`, up: totalAfkirBulanIni === 0, route: '/afkir-ayam' },
        { label: 'Pendapatan Kotor', value: formatCurrency(totalPendapatan), icon: TrendingUp, color: 'purple', change: 'Total Pemasukan', up: true, route: '/keuangan-telur' },
        { label: 'Total Pengeluaran', value: formatCurrency(totalPengeluaran), icon: TrendingDown, color: 'red', change: 'Total Biaya & Pakan', up: false, route: '/pengeluaran' },
        { label: 'Pendapatan Bersih', value: formatCurrency(pendapatanBersih), icon: Activity, color: pendapatanBersih >= 0 ? 'green' : 'red', change: 'Profit Margin', up: pendapatanBersih >= 0, route: '/keuangan' },
        { label: 'Mortalitas (Kematian)', value: mortalitas + '%', icon: AlertTriangle, color: parseFloat(mortalitas) >= 2 ? 'red' : 'orange', change: 'Bulan ini', up: parseFloat(mortalitas) < 2, route: '/ternak' },
    ];

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <Loader size={32} className="spin" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat dashboard...</p>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>
            </div>
        );
    }

    return (
        <div>
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>

            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Dashboard</h2>
                        <p>Selamat datang kembali! Berikut ringkasan peternakan Anda.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary" onClick={fetchAllData}>
                            <RefreshCw size={15} /> Refresh
                        </button>
                        <button className="btn btn-primary" onClick={() => navigate('/produksi')}>
                            <Plus size={16} /> Catat Produksi
                        </button>
                    </div>
                </div>
            </div>

            <div className="stats-grid">
                {stats.map((stat, i) => (
                    <div className={`stat-card ${stat.color} stat-card-clickable`} key={i}
                        onClick={() => stat.route && navigate(stat.route)}
                        style={{ cursor: stat.route ? 'pointer' : 'default' }}
                        title={stat.route ? `Buka ${stat.label}` : ''}
                    >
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
                        <h3>📈 Grafik Data</h3>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button className={`btn btn-sm ${chartType === 'produksi' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChartType('produksi')}>Produksi</button>
                            <button className={`btn btn-sm ${chartType === 'revenue' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChartType('revenue')}>Pendapatan</button>
                        </div>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            {chartType === 'produksi' ? (
                                productionChartData.length > 0 ? (
                                    <AreaChart data={productionChartData}>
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
                                    </AreaChart>
                                ) : (
                                    <BarChart data={[{ bulan: '-', produksi: 0 }]}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} />
                                        <Bar dataKey="produksi" fill="#10b981" name="Produksi" />
                                    </BarChart>
                                )
                            ) : (
                                revenueChartData.length > 0 ? (
                                    <BarChart data={revenueChartData}>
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
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="bulan" fontSize={12} />
                                        <YAxis fontSize={12} />
                                        <Bar dataKey="pendapatan" fill="#10b981" name="Pendapatan" />
                                    </BarChart>
                                )
                            )}
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>💰 Transaksi Terbaru</h3>
                        <button className="btn btn-sm btn-secondary" onClick={fetchAllData}>Refresh</button>
                    </div>
                    <div>
                        {recentTransactions.length === 0 ? (
                            <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada transaksi.</div>
                        ) : (
                            recentTransactions.map((tx) => (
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
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatDateShort(tx.tanggal)}</div>
                                        </div>
                                    </div>
                                    <div style={{
                                        fontWeight: 700, fontSize: '0.9rem',
                                        color: tx.tipe === 'masuk' ? 'var(--primary-600)' : 'var(--red-500)'
                                    }}>
                                        {tx.tipe === 'masuk' ? '+' : '-'}{formatCurrency(tx.jumlah)}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <h3>🛒 Quick Actions</h3>
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={() => navigate('/produksi')}><Egg size={16} /> Catat Produksi Telur</button>
                    <button className="btn btn-secondary" onClick={() => navigate('/penjualan')}><ShoppingCart size={16} /> Buat Penjualan</button>
                    <button className="btn btn-secondary" onClick={() => navigate('/pengeluaran')}><Activity size={16} /> Kelola Pengeluaran</button>
                    <button className="btn btn-secondary" onClick={() => navigate('/ternak')}><Bird size={16} /> Update Data Ternak</button>
                </div>
            </div>
        </div>
    );
}
