import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Plus, Trash2, X, Save, Loader, Scissors, DollarSign,
    TrendingUp, Bird, ChevronLeft, ChevronRight, Eye
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

const BULAN_LIST = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDate(d) {
    if (!d) return '-';
    const dt = new Date(d + 'T00:00:00');
    return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
}

export default function AfkirAyam() {
    const [kandangList, setKandangList] = useState([]);
    const [afkirList, setAfkirList] = useState([]);   // sales_orders yang tipe Afkir
    const [produksiAfkir, setProduksiAfkir] = useState([]);  // produksi_harian.afkir
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailItem, setDetailItem] = useState(null);
    const [editingId, setEditingId] = useState(null);

    const [bulan, setBulan] = useState(new Date().getMonth());
    const [tahun, setTahun] = useState(new Date().getFullYear());

    const emptyForm = {
        tanggal: new Date().toISOString().split('T')[0],
        kandang_id: '',
        jumlah_ekor: '',
        harga_per_ekor: '',
        pelanggan: '',
        keterangan: '',
        metode: 'Cash',
        status: 'Lunas',
    };
    const [form, setForm] = useState({ ...emptyForm });

    // ===== FETCH =====
    const fetchData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [kandangRes, salesRes, produksiRes] = await Promise.all([
                supabase.from('kandang').select('id, nama').eq('is_active', true).order('nama'),
                supabase
                    .from('sales_orders')
                    .select('*, sales_items(*)')
                    .order('tanggal', { ascending: false }),
                supabase
                    .from('produksi_harian')
                    .select('kandang_id, afkir, tanggal')
                    .gt('afkir', 0)
            ]);
            setKandangList(kandangRes.data || []);
            setProduksiAfkir(produksiRes.data || []);
            const afkirSales = (salesRes.data || []).filter(order =>
                (order.sales_items || []).some(item =>
                    (item.nama_item || '').toLowerCase().includes('afkir')
                )
            );
            setAfkirList(afkirSales);
        } catch (err) {
            console.error('Error fetching afkir:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ===== FILTER BULAN =====
    const filteredList = useMemo(() => {
        return afkirList.filter(o => {
            if (!o.tanggal) return false;
            const d = new Date(o.tanggal + 'T00:00:00');
            return d.getMonth() === bulan && d.getFullYear() === tahun;
        });
    }, [afkirList, bulan, tahun]);

    // ===== STATS =====
    // Afkir ekor bulan ini: dari produksi_harian (sumber utama)
    const totalEkorBulanIni = useMemo(() =>
        produksiAfkir.filter(p => {
            const d = new Date((p.tanggal || '').split('T')[0] + 'T00:00:00');
            return d.getMonth() === bulan && d.getFullYear() === tahun;
        }).reduce((s, p) => s + (p.afkir || 0), 0)
    , [produksiAfkir, bulan, tahun]);

    // Total afkir all-time: dari produksi_harian
    const totalEkorAllTime = useMemo(() =>
        produksiAfkir.reduce((s, p) => s + (p.afkir || 0), 0)
    , [produksiAfkir]);

    // Pendapatan: dari sales (Lunas/Dikirim) bulan ini
    const totalNilaiBulanIni = useMemo(() =>
        filteredList
            .filter(o => ['Lunas', 'Dikirim'].includes(o.status))
            .reduce((sum, o) => sum + (o.total || 0), 0)
    , [filteredList]);

    // Jumlah ekor yang sudah terjual bulan ini (untuk sub-info card)
    const totalTerjualBulanIni = useMemo(() =>
        filteredList.reduce((sum, o) => {
            const items = (o.sales_items || []).filter(i => (i.nama_item || '').toLowerCase().includes('afkir'));
            return sum + items.reduce((s, i) => s + (parseFloat(i.jumlah) || 0), 0);
        }, 0)
    , [filteredList]);

    // ===== REKAP PER KANDANG: produksi vs terjual =====
    const rekapPerKandang = useMemo(() => {
        return kandangList.map(k => {
            // Total afkir tercatat di produksi (bulan ini)
            const tercatat = produksiAfkir
                .filter(p => {
                    if (p.kandang_id !== k.id) return false;
                    const d = new Date((p.tanggal || '').split('T')[0] + 'T00:00:00');
                    return d.getMonth() === bulan && d.getFullYear() === tahun;
                })
                .reduce((s, p) => s + (p.afkir || 0), 0);

            // Total afkir terjual dari sales bulan ini (ambil kandang_id dari sales_items)
            const terjual = filteredList
                .filter(o => ['Lunas', 'Dikirim', 'Pending'].includes(o.status))
                .reduce((sum, o) => {
                    const items = (o.sales_items || []).filter(i =>
                        (i.nama_item || '').toLowerCase().includes('afkir') &&
                        i.kandang_id === k.id
                    );
                    return sum + items.reduce((s, i) => s + (parseFloat(i.jumlah) || 0), 0);
                }, 0);

            const nilai = filteredList
                .filter(o => ['Lunas', 'Dikirim'].includes(o.status))
                .reduce((sum, o) => {
                    const items = (o.sales_items || []).filter(i =>
                        (i.nama_item || '').toLowerCase().includes('afkir') &&
                        i.kandang_id === k.id
                    );
                    return sum + items.reduce((s, i) => s + (i.subtotal || 0), 0);
                }, 0);

            return { kandang: k.nama, tercatat, terjual, belumTerjual: Math.max(0, tercatat - terjual), nilai };
        }).filter(r => r.tercatat > 0 || r.terjual > 0);
    }, [kandangList, produksiAfkir, filteredList, bulan, tahun]);

    // ===== GENERATE INVOICE =====
    const generateInvoice = () => {
        const now = new Date();
        const y = now.getFullYear();
        let maxNo = 0;
        afkirList.forEach(o => {
            if (o.no_invoice && o.no_invoice.startsWith(`AFKIR-${y}-`)) {
                const parts = o.no_invoice.split('-');
                const num = parseInt(parts[parts.length - 1], 10);
                if (!isNaN(num) && num > maxNo) maxNo = num;
            }
        });
        return `AFKIR-${y}-${String(maxNo + 1).padStart(3, '0')}`;
    };

    // ===== OPEN MODAL =====
    const openAdd = () => {
        setEditingId(null);
        setForm({ ...emptyForm });
        setShowModal(true);
    };

    const openEdit = (order) => {
        setEditingId(order.id);
        const item = (order.sales_items || []).find(i => (i.nama_item || '').toLowerCase().includes('afkir'));
        const kandangId = item?.kandang_id ? String(item.kandang_id) : '';
        setForm({
            tanggal: order.tanggal,
            kandang_id: kandangId,
            jumlah_ekor: item ? String(item.jumlah) : '',
            harga_per_ekor: item ? String(item.harga_satuan) : '',
            pelanggan: order.pelanggan || '',
            keterangan: order.keterangan || '',
            metode: order.metode || 'Cash',
            status: order.status || 'Lunas',
        });
        setShowModal(true);
    };

    const openDetail = (order) => {
        setDetailItem(order);
        setShowDetailModal(true);
    };

    // ===== SAVE =====
    const handleSave = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!form.kandang_id) return alert('Pilih kandang terlebih dahulu.');
        if (!form.jumlah_ekor || parseFloat(form.jumlah_ekor) <= 0) return alert('Jumlah ekor harus diisi.');
        if (!form.harga_per_ekor || parseFloat(form.harga_per_ekor) <= 0) return alert('Harga per ekor harus diisi.');
        if (!form.pelanggan.trim()) return alert('Nama pembeli harus diisi.');

        setSaving(true);
        try {
            const jumlah = parseFloat(form.jumlah_ekor);
            const harga = parseFloat(form.harga_per_ekor);
            const total = jumlah * harga;
            const kandangNama = kandangList.find(k => String(k.id) === form.kandang_id)?.nama || 'Kandang';

            const orderPayload = {
                no_invoice: editingId ? undefined : generateInvoice(),
                tanggal: form.tanggal,
                pelanggan: form.pelanggan.trim(),
                total,
                status: form.status,
                metode: form.metode,
                keterangan: form.keterangan || null,
            };

            let orderId;
            if (editingId) {
                const { id: _, no_invoice: __, ...updatePayload } = orderPayload;
                const { error } = await supabase.from('sales_orders').update(updatePayload).eq('id', editingId);
                if (error) throw error;
                orderId = editingId;
                await supabase.from('sales_items').delete().eq('sales_order_id', orderId);
            } else {
                const { data, error } = await supabase.from('sales_orders').insert([orderPayload]).select('id').single();
                if (error) throw error;
                orderId = data.id;
            }

            const itemPayload = {
                sales_order_id: orderId,
                kandang_id: parseInt(form.kandang_id),
                nama_item: `Ayam Afkir - ${kandangNama}`,
                jumlah,
                satuan: 'ekor',
                harga_satuan: harga,
                subtotal: total,
                kategori_telur: null,
                item_id: null,
            };
            const { error: itemErr } = await supabase.from('sales_items').insert([itemPayload]);
            if (itemErr) throw itemErr;

            setShowModal(false);
            await fetchData();
        } catch (err) {
            alert('Gagal menyimpan: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    // ===== DELETE =====
    const handleDelete = async (order) => {
        if (!confirm(`Hapus transaksi afkir ${order.no_invoice}?`)) return;
        try {
            await supabase.from('sales_items').delete().eq('sales_order_id', order.id);
            await supabase.from('sales_orders').delete().eq('id', order.id);
            await fetchData();
        } catch (err) {
            alert('Gagal menghapus: ' + err.message);
        }
    };

    const getStatusBadge = (status) => {
        const map = { 'Lunas': 'badge-green', 'Pending': 'badge-amber', 'Dikirim': 'badge-blue', 'Batal': 'badge-red' };
        return map[status] || 'badge-gray';
    };

    const liveTotal = (parseFloat(form.jumlah_ekor) || 0) * (parseFloat(form.harga_per_ekor) || 0);

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <Loader size={32} className="spin" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data afkir...</p>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>
            </div>
        );
    }

    return (
        <div>
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>

            {/* ===== HEADER ===== */}
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>✂️ Penjualan Afkir Ayam</h2>
                        <p>Catat penjualan ayam afkir (seleksi) beserta harga dan pembeli.</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={16} /> Catat Afkir
                    </button>
                </div>
            </div>

            {/* ===== BULAN NAV ===== */}
            <div className="produksi-month-nav">
                <button className="btn btn-secondary btn-sm" onClick={() => {
                    if (bulan === 0) { setTahun(t => t - 1); setBulan(11); }
                    else setBulan(b => b - 1);
                }}><ChevronLeft size={16} /></button>
                <div className="produksi-month-label">
                    <span>{BULAN_LIST[bulan]} {tahun}</span>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => {
                    if (bulan === 11) { setTahun(t => t + 1); setBulan(0); }
                    else setBulan(b => b + 1);
                }}><ChevronRight size={16} /></button>
            </div>

            {/* ===== STAT CARDS ===== */}
            <div className="stats-grid">
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Scissors size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Afkir Tercatat (Produksi)</div>
                        <div className="stat-value">{formatNumber(totalEkorBulanIni)} ekor</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--gray-500)', marginTop: 2 }}>
                            Terjual: {formatNumber(totalTerjualBulanIni)} ekor
                        </div>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pendapatan Afkir</div>
                        <div className="stat-value">{formatCurrency(totalNilaiBulanIni)}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--gray-500)', marginTop: 2 }}>
                            Dari penjualan Lunas/Dikirim
                        </div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Bird size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Afkir (All Time)</div>
                        <div className="stat-value">{formatNumber(totalEkorAllTime)} ekor</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--gray-500)', marginTop: 2 }}>
                            Dari Produksi Kandang
                        </div>
                    </div>
                </div>
                <div className="stat-card purple">
                    <div className="stat-icon purple"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Transaksi Bulan Ini</div>
                        <div className="stat-value">{filteredList.length} transaksi</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--gray-500)', marginTop: 2 }}>
                            Penjualan afkir tercatat
                        </div>
                    </div>
                </div>
            </div>

            {/* ===== REKAP PER KANDANG ===== */}
            {rekapPerKandang.length > 0 && (
                <div className="data-table-card" style={{ marginBottom: 20 }}>
                    <div className="data-table-header">
                        <h3>📊 Rekap Afkir Per Kandang — {BULAN_LIST[bulan]} {tahun}</h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>
                            Berdasarkan data input di Produksi Kandang
                        </span>
                    </div>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Kandang</th>
                                <th style={{ textAlign: 'right' }}>Tercatat di Produksi</th>
                                <th style={{ textAlign: 'right' }}>Sudah Dijual</th>
                                <th style={{ textAlign: 'right', background: '#fef2f2', color: '#b91c1c' }}>Belum Dijual</th>
                                <th style={{ textAlign: 'right' }}>Nilai Terjual</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rekapPerKandang.map((r, i) => (
                                <tr key={i}>
                                    <td style={{ fontWeight: 600 }}>
                                        <span style={{ background: '#fff7ed', color: '#c2410c', padding: '2px 8px', borderRadius: 4, fontSize: '0.82rem' }}>
                                            {r.kandang}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatNumber(r.tercatat)} ekor</td>
                                    <td style={{ textAlign: 'right', color: '#15803d', fontWeight: 600 }}>{formatNumber(r.terjual)} ekor</td>
                                    <td style={{ textAlign: 'right', fontWeight: 700, color: r.belumTerjual > 0 ? '#b91c1c' : 'var(--gray-400)', background: r.belumTerjual > 0 ? '#fef2f2' : '' }}>
                                        {r.belumTerjual > 0 ? `${formatNumber(r.belumTerjual)} ekor` : '✓ Semua terjual'}
                                    </td>
                                    <td style={{ textAlign: 'right', color: 'var(--primary-600)', fontWeight: 600 }}>
                                        {r.nilai > 0 ? formatCurrency(r.nilai) : '-'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td style={{ fontWeight: 700 }}>TOTAL</td>
                                <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatNumber(rekapPerKandang.reduce((s, r) => s + r.tercatat, 0))} ekor</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: '#15803d' }}>{formatNumber(rekapPerKandang.reduce((s, r) => s + r.terjual, 0))} ekor</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: '#b91c1c' }}>{formatNumber(rekapPerKandang.reduce((s, r) => s + r.belumTerjual, 0))} ekor</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(rekapPerKandang.reduce((s, r) => s + r.nilai, 0))}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}

            {/* ===== TABLE ===== */}
            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>🐔 Riwayat Penjualan Afkir — {BULAN_LIST[bulan]} {tahun}</h3>
                    <span className="badge badge-green">{filteredList.length} transaksi</span>
                </div>
                {filteredList.length === 0 ? (
                    <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>
                        Belum ada transaksi afkir bulan ini. Klik <b>"Catat Afkir"</b> untuk memulai.
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No. Invoice</th>
                                <th>Tanggal</th>
                                <th>Kandang</th>
                                <th>Pembeli</th>
                                <th>Jumlah (Ekor)</th>
                                <th>Harga/Ekor</th>
                                <th>Total</th>
                                <th>Metode</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredList.map(order => {
                                const afkirItem = (order.sales_items || []).find(i => (i.nama_item || '').toLowerCase().includes('afkir'));
                                return (
                                    <tr key={order.id}>
                                        <td style={{ fontWeight: 600 }}>{order.no_invoice}</td>
                                        <td>{formatDate(order.tanggal)}</td>
                                        <td>
                                            <span style={{ fontSize: '0.82rem', background: '#fff7ed', color: '#c2410c', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                                                {afkirItem ? afkirItem.nama_item?.replace('Ayam Afkir - ', '') : '-'}
                                            </span>
                                        </td>
                                        <td>{order.pelanggan}</td>
                                        <td style={{ textAlign: 'right', fontWeight: 700 }}>
                                            {afkirItem ? formatNumber(afkirItem.jumlah) : '-'}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            {afkirItem ? formatCurrency(afkirItem.harga_satuan) : '-'}
                                        </td>
                                        <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(order.total)}</td>
                                        <td><span className="badge badge-gray">{order.metode}</span></td>
                                        <td><span className={`badge ${getStatusBadge(order.status)}`}>{order.status}</span></td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-sm btn-secondary" onClick={() => openDetail(order)} title="Detail"><Eye size={13} /></button>
                                                <button className="btn btn-sm btn-secondary" onClick={() => openEdit(order)} title="Edit">✏️</button>
                                                <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => handleDelete(order)} title="Hapus"><Trash2 size={13} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan="4" style={{ textAlign: 'right', fontWeight: 700 }}>TOTAL BULAN INI</td>
                                <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatNumber(totalEkorBulanIni)} ekor</td>
                                <td></td>
                                <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(totalNilaiBulanIni)}</td>
                                <td colSpan="3"></td>
                            </tr>
                        </tfoot>
                    </table>
                )}
            </div>

            {/* ===== DETAIL MODAL ===== */}
            {showDetailModal && detailItem && (
                <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
                        <div className="modal-header">
                            <h3>Detail {detailItem.no_invoice}</h3>
                            <button onClick={() => setShowDetailModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                                <div><strong>Tanggal:</strong><br />{formatDate(detailItem.tanggal)}</div>
                                <div><strong>Pembeli:</strong><br />{detailItem.pelanggan}</div>
                                <div><strong>Status:</strong><br /><span className={`badge ${getStatusBadge(detailItem.status)}`}>{detailItem.status}</span></div>
                                <div><strong>Metode:</strong><br />{detailItem.metode}</div>
                                {detailItem.keterangan && <div style={{ gridColumn: '1/-1' }}><strong>Keterangan:</strong><br />{detailItem.keterangan}</div>}
                            </div>
                            <table className="data-table">
                                <thead><tr><th>Item</th><th>Jumlah</th><th>Harga</th><th>Subtotal</th></tr></thead>
                                <tbody>
                                    {(detailItem.sales_items || []).map(i => (
                                        <tr key={i.id}>
                                            <td>{i.nama_item}</td>
                                            <td style={{ textAlign: 'right' }}>{formatNumber(i.jumlah)} {i.satuan}</td>
                                            <td style={{ textAlign: 'right' }}>{formatCurrency(i.harga_satuan)}</td>
                                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(i.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="3" style={{ textAlign: 'right', fontWeight: 700 }}>TOTAL</td>
                                        <td style={{ fontWeight: 700, color: '#15803d' }}>{formatCurrency(detailItem.total)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Tutup</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== ADD / EDIT MODAL ===== */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
                        <div className="modal-header">
                            <h3>{editingId ? '✏️ Edit Afkir' : '✂️ Catat Penjualan Afkir'}</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">

                            {/* Info */}
                            <div style={{ padding: '10px 14px', background: '#fff7ed', borderRadius: 8, fontSize: '0.82rem', color: '#92400e', marginBottom: 16 }}>
                                🐔 Ayam afkir adalah ayam yang dikeluarkan dari kandang karena sudah tidak produktif dan dijual. Pencatatan ini akan tercatat di Penjualan dan Keuangan secara otomatis.
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Tanggal</label>
                                    <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Kandang</label>
                                    <select value={form.kandang_id} onChange={e => setForm(f => ({ ...f, kandang_id: e.target.value }))}>
                                        <option value="">-- Pilih Kandang --</option>
                                        {kandangList.map(k => <option key={k.id} value={String(k.id)}>{k.nama}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Jumlah Ekor</label>
                                    <input type="number" placeholder="Contoh: 50" value={form.jumlah_ekor}
                                        onChange={e => setForm(f => ({ ...f, jumlah_ekor: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Harga per Ekor (Rp)</label>
                                    <input type="number" placeholder="Contoh: 50000" value={form.harga_per_ekor}
                                        onChange={e => setForm(f => ({ ...f, harga_per_ekor: e.target.value }))} />
                                </div>
                            </div>

                            {/* Live Total */}
                            {liveTotal > 0 && (
                                <div style={{ padding: '10px 14px', background: '#ecfdf5', borderRadius: 8, fontWeight: 700, textAlign: 'center', color: '#15803d', fontSize: '1rem', marginBottom: 12 }}>
                                    💰 Total: {formatCurrency(liveTotal)}
                                    <span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#6b7280', marginLeft: 8 }}>
                                        ({formatNumber(parseFloat(form.jumlah_ekor) || 0)} ekor × {formatCurrency(parseFloat(form.harga_per_ekor) || 0)})
                                    </span>
                                </div>
                            )}

                            <div className="form-group">
                                <label>Nama Pembeli</label>
                                <input type="text" placeholder="Nama pembeli / pengepul..." value={form.pelanggan}
                                    onChange={e => setForm(f => ({ ...f, pelanggan: e.target.value }))} />
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Metode Pembayaran</label>
                                    <select value={form.metode} onChange={e => setForm(f => ({ ...f, metode: e.target.value }))}>
                                        <option value="Cash">Cash</option>
                                        <option value="Transfer">Transfer</option>
                                        <option value="Tempo 30hr">Tempo 30hr</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                                        <option value="Lunas">Lunas</option>
                                        <option value="Pending">Pending</option>
                                        <option value="Dikirim">Dikirim</option>
                                        <option value="Batal">Batal</option>
                                    </select>
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Keterangan (opsional)</label>
                                <input type="text" placeholder="Catatan tambahan..." value={form.keterangan}
                                    onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                                {saving ? <Loader size={15} className="spin" /> : <Save size={15} />}
                                {saving ? ' Menyimpan...' : ' Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
