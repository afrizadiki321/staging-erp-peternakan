import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Package, Egg, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight,
    ChevronLeft, ChevronRight, Calendar, RefreshCw, Scale, ShoppingCart,
    Factory, AlertTriangle, Search
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const TAHUN_DEFAULT = 2026;

const TELUR_CATEGORIES = [
    { key: 'putih', label: 'Putih', emoji: '⚪', color: '#6b7280', bgColor: '#f3f4f6' },
    { key: 'krem', label: 'Krem', emoji: '🥚', color: '#d97706', bgColor: '#fffbeb' },
    { key: 'fresh', label: 'Fresh', emoji: '🟢', color: '#16a34a', bgColor: '#f0fdf4' },
    { key: 'rusak', label: 'Rusak', emoji: '🟤', color: '#8b5cf6', bgColor: '#f5eacb' },
];

const PIE_COLORS = ['#6b7280', '#d97706', '#ef4444', '#16a34a'];

function formatKg(v) {
    return (parseFloat(v) || 0).toFixed(1);
}

function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export default function StockTelur() {
    const [loading, setLoading] = useState(true);
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('summary'); // 'summary' | 'detail'

    // Data
    const [produksiData, setProduksiData] = useState([]);

    const [salesData, setSalesData] = useState([]);
    const [salesItems, setSalesItems] = useState([]);
    const [jualBeliData, setJualBeliData] = useState([]);
    const [kandangList, setKandangList] = useState([]);

    // Fetch all data
    const fetchData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [prodRes, salesRes, salesItemsRes, jbRes, kandangRes] = await Promise.all([
                supabase.from('produksi_harian').select('tanggal, kg, kg_putih, kg_krem, kg_bs, kg_fresh, kg_rusak, kandang_id').order('tanggal'),
                supabase.from('sales_orders').select('id, tanggal, total, status, pelanggan').order('tanggal'),
                supabase.from('sales_items').select('sales_order_id, nama_item, jumlah, satuan, harga_satuan, subtotal, kandang_id, kategori_telur'),
                supabase.from('finance_jual_beli').select('tanggal, jumlah, jenis, nama, h_jual').order('tanggal'),
                supabase.from('kandang').select('id, nama').eq('is_active', true).order('id'),
            ]);
            setProduksiData(prodRes.data || []);
            setSalesData(salesRes.data || []);
            setSalesItems(salesItemsRes.data || []);
            setJualBeliData(jbRes.data || []);
            setKandangList(kandangRes.data || []);
        } catch (err) {
            console.error('Error fetching stock data:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ===== CALCULATE STOCK =====
    // Stock IN = from produksi_harian (kg_putih, kg_krem, kg_bs, kg_fresh) 
    // AND from egg_entries (putih, krem, bs, fresh)
    // Stock OUT = from sales (completed orders with telur items) and jual_beli data

    // Monthly IN from produksi
    const monthlyStockIn = useMemo(() => {
        const result = {};
        // From produksi_harian
        produksiData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            const m = d.getMonth();
            const y = d.getFullYear();
            if (y !== TAHUN_DEFAULT) return;
            if (!result[m]) result[m] = { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 };
            result[m].putih += parseFloat(r.kg_putih) || 0;
            result[m].krem += parseFloat(r.kg_krem) || 0;
            result[m].bs += parseFloat(r.kg_bs) || 0;
            result[m].fresh += parseFloat(r.kg_fresh) || 0;
            result[m].rusak += parseFloat(r.kg_rusak) || 0;
        });
        // Calc totals
        Object.keys(result).forEach(m => {
            result[m].total_produksi = result[m].putih + result[m].krem + result[m].bs + result[m].fresh;
            result[m].total = result[m].total_produksi + result[m].rusak;
        });
        return result;
    }, [produksiData]);

    // Monthly OUT from sales
    const monthlyStockOut = useMemo(() => {
        const result = {};
        // From sales_orders (completed: Lunas or Dikirim)
        const completedSales = salesData.filter(s => ['Lunas', 'Dikirim'].includes(s.status));
        completedSales.forEach(s => {
            const d = new Date(s.tanggal + 'T00:00:00');
            const m = d.getMonth();
            const y = d.getFullYear();
            if (y !== TAHUN_DEFAULT) return;
            if (!result[m]) result[m] = { total_kg: 0, total_rp: 0, count: 0 };
            // Find items for this sale
            const items = salesItems.filter(i => i.sales_order_id === s.id);
            items.forEach(item => {
                if (item.satuan === 'kg') {
                    result[m].total_kg += parseFloat(item.jumlah) || 0;
                }
            });
            result[m].total_rp += s.total || 0;
            result[m].count += 1;
        });
        // From finance_jual_beli
        jualBeliData.forEach(j => {
            const d = new Date(j.tanggal + 'T00:00:00');
            const m = d.getMonth();
            const y = d.getFullYear();
            if (y !== TAHUN_DEFAULT) return;
            if (!result[m]) result[m] = { total_kg: 0, total_rp: 0, count: 0 };
            result[m].total_kg += parseFloat(j.jumlah) || 0;
            result[m].total_rp += (parseFloat(j.jumlah) || 0) * (parseFloat(j.h_jual) || 0);
            result[m].count += 1;
        });
        return result;
    }, [salesData, salesItems, jualBeliData]);

    // Cumulative stock (all months up to and including current month)
    const cumulativeStock = useMemo(() => {
        let totalIn = { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 };
        let totalOut = 0;
        for (let m = 0; m <= bulan; m++) {
            const inData = monthlyStockIn[m];
            if (inData) {
                totalIn.putih += inData.putih;
                totalIn.krem += inData.krem;
                totalIn.bs += inData.bs;
                totalIn.fresh += inData.fresh;
                totalIn.rusak += inData.rusak;
                totalIn.total_produksi += inData.total_produksi;
                totalIn.total += inData.total;
            }
            const outData = monthlyStockOut[m];
            if (outData) {
                totalOut += outData.total_kg;
            }
        }
        return {
            in: totalIn,
            out: totalOut,
            remaining: totalIn.total - totalOut,
        };
    }, [monthlyStockIn, monthlyStockOut, bulan]);

    // Current month data
    const currentMonthIn = monthlyStockIn[bulan] || { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 };
    const currentMonthOut = monthlyStockOut[bulan] || { total_kg: 0, total_rp: 0, count: 0 };

    // Daily stock movement for current month
    const dailyMovements = useMemo(() => {
        const map = {};
        // IN from produksi
        produksiData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            if (d.getMonth() !== bulan || d.getFullYear() !== TAHUN_DEFAULT) return;
            const dateStr = r.tanggal;
            if (!map[dateStr]) map[dateStr] = { tanggal: dateStr, masuk: { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 }, keluar: { total_kg: 0, total_rp: 0, details: [] } };
            map[dateStr].masuk.putih += parseFloat(r.kg_putih) || 0;
            map[dateStr].masuk.krem += parseFloat(r.kg_krem) || 0;
            map[dateStr].masuk.bs += parseFloat(r.kg_bs) || 0;
            map[dateStr].masuk.fresh += parseFloat(r.kg_fresh) || 0;
            map[dateStr].masuk.rusak += parseFloat(r.kg_rusak) || 0;
        });
        // OUT from sales
        const completedSales = salesData.filter(s => ['Lunas', 'Dikirim'].includes(s.status));
        completedSales.forEach(s => {
            const d = new Date(s.tanggal + 'T00:00:00');
            if (d.getMonth() !== bulan || d.getFullYear() !== TAHUN_DEFAULT) return;
            const dateStr = s.tanggal;
            if (!map[dateStr]) map[dateStr] = { tanggal: dateStr, masuk: { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 }, keluar: { total_kg: 0, total_rp: 0, details: [] } };
            const items = salesItems.filter(i => i.sales_order_id === s.id);
            let kgOut = 0;
            items.forEach(item => {
                if (item.satuan === 'kg') kgOut += parseFloat(item.jumlah) || 0;
            });
            map[dateStr].keluar.total_kg += kgOut;
            map[dateStr].keluar.total_rp += s.total || 0;
            map[dateStr].keluar.details.push({ pelanggan: s.pelanggan, kg: kgOut, rp: s.total });
        });
        // OUT from jual_beli
        jualBeliData.forEach(j => {
            const d = new Date(j.tanggal + 'T00:00:00');
            if (d.getMonth() !== bulan || d.getFullYear() !== TAHUN_DEFAULT) return;
            const dateStr = j.tanggal;
            if (!map[dateStr]) map[dateStr] = { tanggal: dateStr, masuk: { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 }, keluar: { total_kg: 0, total_rp: 0, details: [] } };
            const kg = parseFloat(j.jumlah) || 0;
            map[dateStr].keluar.total_kg += kg;
            map[dateStr].keluar.total_rp += kg * (parseFloat(j.h_jual) || 0);
            map[dateStr].keluar.details.push({ pelanggan: j.nama || 'Jual Beli', kg, rp: kg * (parseFloat(j.h_jual) || 0) });
        });
        // Calculate totals for masuk
        Object.values(map).forEach(d => {
            d.masuk.total_produksi = d.masuk.putih + d.masuk.krem + d.masuk.bs + d.masuk.fresh;
            d.masuk.total = d.masuk.total_produksi + d.masuk.rusak;
        });
        return Object.values(map).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    }, [produksiData, salesData, salesItems, jualBeliData, bulan]);

    // Filtered daily movements
    const filteredMovements = useMemo(() => {
        if (!searchQuery) return dailyMovements;
        return dailyMovements.filter(d =>
            d.tanggal.includes(searchQuery) ||
            d.keluar.details.some(det => det.pelanggan?.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }, [dailyMovements, searchQuery]);

    // Monthly chart data
    const monthlyChart = useMemo(() => {
        return Array.from({ length: 12 }, (_, m) => {
            const inData = monthlyStockIn[m] || { total: 0 };
            const outData = monthlyStockOut[m] || { total_kg: 0 };
            return {
                bulan: BULAN_SHORT[m],
                masuk: parseFloat(inData.total.toFixed(1)),
                keluar: parseFloat(outData.total_kg.toFixed(1)),
            };
        });
    }, [monthlyStockIn, monthlyStockOut]);

    // Pie data for current month IN
    const pieData = useMemo(() => {
        return TELUR_CATEGORIES.map(cat => ({
            name: cat.label,
            value: parseFloat((currentMonthIn[cat.key] || 0).toFixed(1)),
        }));
    }, [currentMonthIn]);

    // Stock per kandang
    const stockPerKandang = useMemo(() => {
        const map = {};
        kandangList.forEach(k => { map[k.id] = { ...k, putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total_produksi: 0, total: 0 }; });
        
        // Stock IN from Produksi
        produksiData.forEach(r => {
            const d = new Date(r.tanggal + 'T00:00:00');
            if (d.getMonth() !== bulan || d.getFullYear() !== TAHUN_DEFAULT) return;
            const kid = r.kandang_id;
            if (map[kid]) {
                map[kid].putih += parseFloat(r.kg_putih) || 0;
                map[kid].krem += parseFloat(r.kg_krem) || 0;
                map[kid].bs += parseFloat(r.kg_bs) || 0;
                map[kid].fresh += parseFloat(r.kg_fresh) || 0;
                map[kid].rusak += parseFloat(r.kg_rusak) || 0;
            }
        });

        // Stock OUT from Sales
        const completedSalesIds = salesData
            .filter(s => {
                const d = new Date(s.tanggal + 'T00:00:00');
                return d.getMonth() === bulan && d.getFullYear() === TAHUN_DEFAULT && ['Lunas', 'Dikirim'].includes(s.status);
            })
            .map(s => s.id);

        salesItems.forEach(item => {
            if (completedSalesIds.includes(item.sales_order_id) && item.kandang_id) {
                const kid = item.kandang_id;
                if (map[kid]) {
                    const deduction = parseFloat(item.jumlah) || 0;
                    const cat = (item.kategori_telur || '').toLowerCase();
                    if (cat === 'putih') map[kid].putih -= deduction;
                    else if (cat === 'krem') map[kid].krem -= deduction;
                    else if (cat === 'bs') map[kid].bs -= deduction;
                    else if (cat === 'fresh') map[kid].fresh -= deduction;
                    // fallback if somehow category is absent but kandang is present
                    else map[kid].putih -= deduction; 
                }
            }
        });

        Object.values(map).forEach(k => { 
            k.putih = Math.max(0, k.putih);
            k.krem = Math.max(0, k.krem);
            k.bs = Math.max(0, k.bs);
            k.fresh = Math.max(0, k.fresh);
            k.rusak = Math.max(0, k.rusak);
            k.total_produksi = k.putih + k.krem + k.bs + k.fresh;
            k.total = k.total_produksi + k.rusak; 
        });
        return Object.values(map).sort((a, b) => b.total - a.total);
    }, [produksiData, kandangList, salesData, salesItems, bulan]);

    // Warning: low stock
    const isLowStock = cumulativeStock.remaining < 50;

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <RefreshCw size={28} className="spin-icon" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data stock telur...</p>
            </div>
        );
    }

    return (
        <div className="stock-telur-page">
            {/* Header */}
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>📦 Stock Telur</h2>
                        <p>Monitoring stock telur terintegrasi dengan produksi dan penjualan</p>
                    </div>
                    <div className="page-header-actions">
                        <div className="keuangan-view-toggle">
                            <button className={`keuangan-view-btn ${viewMode === 'summary' ? 'active' : ''}`} onClick={() => setViewMode('summary')}>Ringkasan</button>
                            <button className={`keuangan-view-btn ${viewMode === 'detail' ? 'active' : ''}`} onClick={() => setViewMode('detail')}>Detail Harian</button>
                        </div>
                        <button className="btn btn-secondary" onClick={fetchData}>
                            <RefreshCw size={15} /> Refresh
                        </button>
                    </div>
                </div>
            </div>

            {/* Month Nav */}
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
                <div className={`stat-card ${isLowStock ? 'red' : 'green'}`}>
                    <div className={`stat-icon ${isLowStock ? 'red' : 'green'}`}><Package size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Stock Saat Ini</div>
                        <div className="stat-value">{formatKg(cumulativeStock.remaining)} KG</div>
                        {isLowStock && (
                            <span className="stat-change down">
                                <AlertTriangle size={13} /> Stock rendah!
                            </span>
                        )}
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Factory size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Masuk Bulan Ini</div>
                        <div className="stat-value">{formatKg(currentMonthIn.total)} KG</div>
                        <span className="stat-change up">
                            <ArrowUpRight size={13} /> Dari produksi
                        </span>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><ShoppingCart size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Keluar Bulan Ini</div>
                        <div className="stat-value">{formatKg(currentMonthOut.total_kg)} KG</div>
                        <span className="stat-change down">
                            <ArrowDownRight size={13} /> {currentMonthOut.count} transaksi
                        </span>
                    </div>
                </div>
                <div className="stat-card purple">
                    <div className="stat-icon purple"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Nilai Penjualan</div>
                        <div className="stat-value" style={{ fontSize: '1.2rem' }}>{formatCurrency(currentMonthOut.total_rp)}</div>
                    </div>
                </div>
            </div>

            {/* Stock Category Cards */}
            <div className="stock-category-cards">
                {TELUR_CATEGORIES.map(cat => {
                    const masuk = currentMonthIn[cat.key] || 0;
                    const pctOfTotal = currentMonthIn.total > 0 ? ((masuk / currentMonthIn.total) * 100).toFixed(1) : '0';
                    return (
                        <div className="stock-category-card" key={cat.key} style={{ borderLeftColor: cat.color }}>
                            <div className="stock-cat-header">
                                <span className="stock-cat-emoji">{cat.emoji}</span>
                                <span className="stock-cat-name">{cat.label}</span>
                            </div>
                            <div className="stock-cat-value">{formatKg(masuk)} KG</div>
                            <div className="stock-cat-bar">
                                <div className="stock-cat-bar-fill" style={{
                                    width: `${pctOfTotal}%`,
                                    background: cat.color,
                                }} />
                            </div>
                            <div className="stock-cat-pct">{pctOfTotal}% dari produksi</div>
                        </div>
                    );
                })}
            </div>

            {/* Flow Summary */}
            <div className="stock-flow-summary">
                <div className="stock-flow-item in">
                    <div className="stock-flow-icon"><ArrowUpRight size={20} /></div>
                    <div>
                        <div className="stock-flow-label">Total Masuk (Produksi)</div>
                        <div className="stock-flow-value">{formatKg(cumulativeStock.in.total)} KG</div>
                    </div>
                </div>
                <div className="stock-flow-arrow">→</div>
                <div className="stock-flow-item stock">
                    <div className="stock-flow-icon"><Package size={20} /></div>
                    <div>
                        <div className="stock-flow-label">Stock Tersisa</div>
                        <div className="stock-flow-value">{formatKg(cumulativeStock.remaining)} KG</div>
                    </div>
                </div>
                <div className="stock-flow-arrow">→</div>
                <div className="stock-flow-item out">
                    <div className="stock-flow-icon"><ArrowDownRight size={20} /></div>
                    <div>
                        <div className="stock-flow-label">Total Keluar (Penjualan)</div>
                        <div className="stock-flow-value">{formatKg(cumulativeStock.out)} KG</div>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid-2">
                <div className="card">
                    <div className="card-header"><h3>📊 Arus Stock Bulanan ({TAHUN_DEFAULT})</h3></div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyChart}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="bulan" fontSize={11} />
                                <YAxis fontSize={11} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="masuk" fill="#10b981" radius={[4, 4, 0, 0]} name="Masuk (KG)" />
                                <Bar dataKey="keluar" fill="#ef4444" radius={[4, 4, 0, 0]} name="Keluar (KG)" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="card">
                    <div className="card-header"><h3>🥧 Komposisi Produksi — {BULAN_LIST[bulan]}</h3></div>
                    <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {currentMonthIn.total > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={3} dataKey="value"
                                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                        {pieData.map((_, idx) => (
                                            <Cell key={idx} fill={PIE_COLORS[idx]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(v) => `${v} KG`} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ color: 'var(--gray-400)', fontSize: '0.9rem' }}>
                                Belum ada data produksi bulan ini.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Produksi per Kandang */}
            {viewMode === 'summary' && (
                <div className="data-table-card" style={{ marginTop: 20 }}>
                    <div className="data-table-header">
                        <h3>🏠 Produksi Per Kandang — {BULAN_LIST[bulan]}</h3>
                        <span className="badge badge-green">{stockPerKandang.length} kandang</span>
                    </div>
                    {stockPerKandang.length === 0 ? (
                        <div className="empty-table-msg">Belum ada data produksi bulan ini.</div>
                    ) : (
                        <div className="table-scroll">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>No</th>
                                        <th>Kandang</th>
                                        <th style={{ background: '#f8f8f8' }}>⚪ Putih</th>
                                        <th style={{ background: '#fffbeb' }}>🥚 Krem</th>
                                        <th style={{ background: '#fef2f2' }}>🔴 BS</th>
                                        <th style={{ background: '#f0fdf4' }}>🟢 Fresh</th>
                                        <th style={{ background: '#f5eacb' }}>🟤 Rusak (SO)</th>
                                        <th>Total Produksi</th>
                                        <th>Total Keseluruhan</th>
                                        <th>% Kontribusi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stockPerKandang.map((k, idx) => (
                                        <tr key={k.id}>
                                            <td>{idx + 1}</td>
                                            <td style={{ fontWeight: 600 }}>{k.nama}</td>
                                            <td style={{ background: '#fafafa' }}>{formatKg(k.putih)}</td>
                                            <td style={{ background: '#fffef5' }}>{formatKg(k.krem)}</td>
                                            <td style={{ background: '#fff8f8' }}>{formatKg(k.bs)}</td>
                                            <td style={{ background: '#f5fff8' }}>{formatKg(k.fresh)}</td>
                                            <td style={{ background: '#f5eacb' }}>{formatKg(k.rusak)}</td>
                                            <td style={{ fontWeight: 600 }}>{formatKg(k.total_produksi)}</td>
                                            <td style={{ fontWeight: 700, color: 'var(--green-600)' }}>{formatKg(k.total)}</td>
                                            <td>
                                                <div className="progress-cell">
                                                    <div className="progress-bar-bg">
                                                        <div className="progress-bar-fill" style={{
                                                            width: currentMonthIn.total > 0 ? `${(k.total / currentMonthIn.total * 100)}%` : '0%',
                                                            background: '#10b981'
                                                        }} />
                                                    </div>
                                                    <span className="progress-label">
                                                        {currentMonthIn.total > 0 ? ((k.total / currentMonthIn.total) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="table-summary-row">
                                        <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                        <td style={{ background: '#f0f0f0' }}>{formatKg(currentMonthIn.putih)}</td>
                                        <td style={{ background: '#fef9e0' }}>{formatKg(currentMonthIn.krem)}</td>
                                        <td style={{ background: '#fce8e8' }}>{formatKg(currentMonthIn.bs)}</td>
                                        <td style={{ background: '#e8fce8' }}>{formatKg(currentMonthIn.fresh)}</td>
                                        <td style={{ background: '#f8efd0' }}>{formatKg(currentMonthIn.rusak)}</td>
                                        <td style={{ fontWeight: 600 }}>{formatKg(currentMonthIn.total_produksi)}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--green-600)' }}>{formatKg(currentMonthIn.total)}</td>
                                        <td>100%</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Daily Detail */}
            {viewMode === 'detail' && (
                <div className="data-table-card" style={{ marginTop: 20 }}>
                    <div className="data-table-header">
                        <h3>📋 Detail Harian — {BULAN_LIST[bulan]}</h3>
                        <div className="data-table-actions">
                            <div className="search-input-wrap">
                                <Search size={15} className="search-icon" />
                                <input type="text" placeholder="Cari..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="search-input" />
                            </div>
                            <span className="badge badge-green">{filteredMovements.length} hari</span>
                        </div>
                    </div>
                    {filteredMovements.length === 0 ? (
                        <div className="empty-table-msg">Belum ada data pergerakan stock bulan ini.</div>
                    ) : (
                        <div className="table-scroll">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>No</th>
                                        <th>Tanggal</th>
                                        <th style={{ background: '#f0fdf4' }}>⬆ Masuk (KG)</th>
                                        <th style={{ background: '#f8f8f8' }}>⚪ Ptih</th>
                                        <th style={{ background: '#fffbeb' }}>🥚 Krem</th>
                                        <th style={{ background: '#fef2f2' }}>🔴 BS</th>
                                        <th style={{ background: '#f0fdf4' }}>🟢 Fresh</th>
                                        <th style={{ background: '#f5eacb' }}>🟤 Rusak</th>
                                        <th>Total Prod</th>
                                        <th>Total Keseluruhan</th>
                                        <th style={{ background: '#fef2f2' }}>⬇ Keluar (KG)</th>
                                        <th>Nilai Jual</th>
                                        <th>Selisih</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredMovements.map((day, idx) => {
                                        const selisih = day.masuk.total - day.keluar.total_kg;
                                        return (
                                            <tr key={day.tanggal}>
                                                <td>{idx + 1}</td>
                                                <td style={{ fontWeight: 500 }}>{formatDateShort(day.tanggal)}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--green-600, #16a34a)', background: '#f0fdf4' }}>
                                                    {day.masuk.total > 0 ? `+${formatKg(day.masuk.total)}` : '-'}
                                                </td>
                                                <td style={{ background: '#fafafa' }}>{day.masuk.putih > 0 ? formatKg(day.masuk.putih) : '-'}</td>
                                                <td style={{ background: '#fffef5' }}>{day.masuk.krem > 0 ? formatKg(day.masuk.krem) : '-'}</td>
                                                <td style={{ background: '#fff8f8' }}>{day.masuk.bs > 0 ? formatKg(day.masuk.bs) : '-'}</td>
                                                <td style={{ background: '#f5fff8' }}>{day.masuk.fresh > 0 ? formatKg(day.masuk.fresh) : '-'}</td>
                                                <td style={{ background: '#f5eacb' }}>{day.masuk.rusak > 0 ? formatKg(day.masuk.rusak) : '-'}</td>
                                                <td style={{ fontWeight: 600 }}>{formatKg(day.masuk.total_produksi)}</td>
                                                <td style={{ fontWeight: 700 }}>{formatKg(day.masuk.total)}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--red-500)', background: '#fef2f2' }}>
                                                    {day.keluar.total_kg > 0 ? `-${formatKg(day.keluar.total_kg)}` : '-'}
                                                </td>
                                                <td style={{ fontWeight: 600 }}>
                                                    {day.keluar.total_rp > 0 ? formatCurrency(day.keluar.total_rp) : '-'}
                                                </td>
                                                <td style={{
                                                    fontWeight: 700,
                                                    color: selisih >= 0 ? 'var(--green-600, #16a34a)' : 'var(--red-500)'
                                                }}>
                                                    {selisih >= 0 ? '+' : ''}{formatKg(selisih)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr className="table-summary-row">
                                        <td colSpan="2" style={{ textAlign: 'right', paddingRight: 16 }}>TOTAL</td>
                                        <td style={{ color: 'var(--green-600, #16a34a)', background: '#e8fce8' }}>+{formatKg(currentMonthIn.total)}</td>
                                        <td style={{ background: '#f0f0f0' }}>{formatKg(currentMonthIn.putih)}</td>
                                        <td style={{ background: '#fef9e0' }}>{formatKg(currentMonthIn.krem)}</td>
                                        <td style={{ background: '#fce8e8' }}>{formatKg(currentMonthIn.bs)}</td>
                                        <td style={{ background: '#e8fce8' }}>{formatKg(currentMonthIn.fresh)}</td>
                                        <td style={{ color: 'var(--red-500)', background: '#fce8e8' }}>-{formatKg(currentMonthOut.total_kg)}</td>
                                        <td style={{ fontWeight: 700 }}>{formatCurrency(currentMonthOut.total_rp)}</td>
                                        <td style={{
                                            fontWeight: 700,
                                            color: (currentMonthIn.total - currentMonthOut.total_kg) >= 0 ? 'var(--green-600, #16a34a)' : 'var(--red-500)'
                                        }}>
                                            {(currentMonthIn.total - currentMonthOut.total_kg) >= 0 ? '+' : ''}
                                            {formatKg(currentMonthIn.total - currentMonthOut.total_kg)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
