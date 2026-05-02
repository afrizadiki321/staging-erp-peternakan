import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, Save, Loader, Eye, Receipt, DollarSign, TrendingUp, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

export default function Sales() {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [orders, setOrders] = useState([]);
    const [inventoryItems, setInventoryItems] = useState([]);
    const [kandangList, setKandangList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [detailOrder, setDetailOrder] = useState(null);
    const [detailItems, setDetailItems] = useState([]);

    const [form, setForm] = useState({
        no_invoice: '', tanggal: '', pelanggan: '', status: 'Pending', metode: 'Cash', keterangan: '',
        items: [{ jenis: 'Telur', kandang_id: '', kategori_telur: '', item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
    });

    const fetchData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [ordersRes, itemsRes, kandangRes] = await Promise.all([
                supabase.from('sales_orders').select('*').order('tanggal', { ascending: false }),
                supabase.from('inventory_items').select('id, kode, nama, satuan, harga_jual, stok').order('nama'),
                supabase.from('kandang').select('id, nama').eq('is_active', true).order('nama')
            ]);
            if (ordersRes.error) throw ordersRes.error;
            if (itemsRes.error) throw itemsRes.error;
            setOrders(ordersRes.data || []);
            setInventoryItems(itemsRes.data || []);
            setKandangList(kandangRes.data || []);
        } catch (err) {
            console.error('Error fetching sales:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const generateInvoice = () => {
        const now = new Date();
        const y = now.getFullYear();
        let maxSO = 0;
        orders.forEach(o => {
            if (o.no_invoice && o.no_invoice.startsWith(`SO-${y}-`)) {
                const parts = o.no_invoice.split('-');
                if (parts.length === 3) {
                    const num = parseInt(parts[2], 10);
                    if (!isNaN(num) && num > maxSO) maxSO = num;
                }
            }
        });
        // Try to generate unique based on max + 1, and add a small random string if we suspect racing, but max+1 is usually fine for a single user ERP
        const n = (maxSO + 1).toString().padStart(3, '0');
        return `SO-${y}-${n}`;
    };

    const openAdd = () => {
        setEditingOrder(null);
        setForm({
            no_invoice: generateInvoice(),
            tanggal: new Date().toISOString().split('T')[0],
            pelanggan: '', status: 'Pending', metode: 'Cash', keterangan: '',
            items: [{ jenis: 'Telur', kandang_id: '', kategori_telur: '', item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        });
        setShowModal(true);
    };

    const openEdit = async (order) => {
        setEditingOrder(order);
        const { data: sItems } = await supabase.from('sales_items').select('*').eq('sales_order_id', order.id);
        setForm({
            no_invoice: order.no_invoice,
            tanggal: order.tanggal,
            pelanggan: order.pelanggan,
            status: order.status,
            metode: order.metode || 'Cash',
            keterangan: order.keterangan || '',
            items: (sItems && sItems.length > 0) ? sItems.map(i => ({
                jenis: i.kategori_telur ? 'Telur' : 'Lainnya',
                kandang_id: i.kandang_id ? String(i.kandang_id) : '',
                kategori_telur: i.kategori_telur || '',
                item_id: String(i.item_id || ''),
                nama_item: i.nama_item,
                jumlah: String(i.jumlah),
                satuan: i.satuan,
                harga_satuan: String(i.harga_satuan)
            })) : [{ jenis: 'Telur', kandang_id: '', kategori_telur: '', item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        });
        setShowModal(true);
    };

    const openDetail = async (order) => {
        setDetailOrder(order);
        const { data } = await supabase.from('sales_items').select('*').eq('sales_order_id', order.id);
        setDetailItems(data || []);
        setShowDetailModal(true);
    };

    const addItemRow = () => {
        setForm(f => ({
            ...f,
            items: [...f.items, { jenis: 'Telur', kandang_id: '', kategori_telur: '', item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        }));
    };

    const removeItemRow = (idx) => {
        setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
    };

    const updateItemRow = (idx, field, value) => {
        setForm(f => {
            const items = [...f.items];
            items[idx] = { ...items[idx], [field]: value };
            
            // Auto update nama_item if Telur
            if (items[idx].jenis === 'Telur') {
                const kName = kandangList.find(k => String(k.id) === items[idx].kandang_id)?.nama || 'Kandang';
                const catName = items[idx].kategori_telur || 'Telur';
                if (items[idx].kandang_id && items[idx].kategori_telur) {
                    items[idx].nama_item = `Telur ${catName} - ${kName}`;
                } else {
                    items[idx].nama_item = '';
                }
            } else if (items[idx].jenis === 'Ayam Afkir') {
                // Auto-set nama_item and satuan for Ayam Afkir
                const kName = kandangList.find(k => String(k.id) === items[idx].kandang_id)?.nama || 'Kandang';
                items[idx].satuan = 'ekor';
                if (items[idx].kandang_id) {
                    items[idx].nama_item = `Ayam Afkir - ${kName}`;
                } else {
                    items[idx].nama_item = '';
                }
            } else if (field === 'item_id' && value) {
                // If Lainnya and item selected from DB
                const inv = inventoryItems.find(i => String(i.id) === value);
                if (inv) {
                    items[idx].nama_item = inv.nama;
                    items[idx].satuan = inv.satuan;
                    items[idx].harga_satuan = String(inv.harga_jual);
                }
            } else if (field === 'jenis') {
                items[idx].nama_item = '';
                items[idx].item_id = '';
                items[idx].kandang_id = '';
                if (value === 'Telur') {
                    items[idx].satuan = 'kg';
                } else if (value === 'Ayam Afkir') {
                    items[idx].satuan = 'ekor';
                    items[idx].kategori_telur = '';
                }
            }
            return { ...f, items };
        });
    };

    const calcTotal = () => {
        return form.items.reduce((s, i) => s + ((parseFloat(i.jumlah) || 0) * (parseInt(i.harga_satuan) || 0)), 0);
    };

    const isStockReducingStatus = (status) => ['Lunas', 'Dikirim'].includes(status);

    // ===== STOCK VALIDATION =====
    const checkTelurStock = async (telurItems) => {
        if (!supabase || telurItems.length === 0) return null;

        // Group items by kandang_id + kategori_telur
        const requests = {};
        telurItems.forEach(item => {
            const key = `${item.kandang_id}_${item.kategori_telur}`;
            if (!requests[key]) {
                requests[key] = { kandang_id: parseInt(item.kandang_id), kategori: item.kategori_telur, jumlah: 0 };
            }
            requests[key].jumlah += parseFloat(item.jumlah) || 0;
        });

        const errors = [];
        for (const key in requests) {
            const { kandang_id, kategori, jumlah } = requests[key];
            if (!kandang_id || !kategori || jumlah <= 0) continue;

            const kgColumn = `kg_${kategori.toLowerCase()}`;
            const kandangName = kandangList.find(k => k.id === kandang_id)?.nama || 'Kandang';

            // Total produksi for this kandang+kategori
            const { data: prodData } = await supabase
                .from('produksi_harian')
                .select(kgColumn)
                .eq('kandang_id', kandang_id);

            const totalProduksi = (prodData || []).reduce((s, r) => s + (parseFloat(r[kgColumn]) || 0), 0);

            // Total sudah terjual (completed sales, exclude current order if editing)
            const { data: soldData } = await supabase
                .from('sales_items')
                .select('jumlah, sales_order_id')
                .eq('kandang_id', kandang_id)
                .eq('kategori_telur', kategori);

            // Get completed sales order IDs
            const { data: completedOrders } = await supabase
                .from('sales_orders')
                .select('id')
                .in('status', ['Lunas', 'Dikirim', 'Pending']);

            const completedIds = (completedOrders || []).map(o => o.id);
            let totalSold = 0;
            (soldData || []).forEach(item => {
                // Exclude current order's items when editing
                if (editingOrder && item.sales_order_id === editingOrder.id) return;
                if (completedIds.includes(item.sales_order_id)) {
                    totalSold += parseFloat(item.jumlah) || 0;
                }
            });

            const available = totalProduksi - totalSold;

            if (jumlah > available) {
                errors.push(
                    `❌ Telur ${kategori} dari ${kandangName}: stock tersedia ${available.toFixed(1)} KG, diminta ${jumlah.toFixed(1)} KG`
                );
            }
        }
        return errors.length > 0 ? errors : null;
    };

    const handleSave = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!form.pelanggan) return alert('Pelanggan wajib diisi.');
        if (form.items.length === 0 || !form.items[0].nama_item) return alert('Minimal 1 item.');
        setSaving(true);
        try {
            // Validate telur stock before saving
            const telurItems = form.items.filter(i => i.jenis === 'Telur' && i.kandang_id && i.kategori_telur && parseFloat(i.jumlah) > 0);
            const stockErrors = await checkTelurStock(telurItems);
            if (stockErrors) {
                alert('⚠️ Stock tidak cukup!\n\n' + stockErrors.join('\n'));
                setSaving(false);
                return;
            }

            const total = calcTotal();
            const orderPayload = {
                no_invoice: form.no_invoice,
                tanggal: form.tanggal,
                pelanggan: form.pelanggan,
                total,
                status: form.status,
                metode: form.metode,
                keterangan: form.keterangan || null
            };

            let orderId;
            if (editingOrder) {
                const { error } = await supabase.from('sales_orders').update(orderPayload).eq('id', editingOrder.id);
                if (error) throw error;
                orderId = editingOrder.id;
                await supabase.from('sales_items').delete().eq('sales_order_id', orderId);
                // Reverse old stock transactions
                if (isStockReducingStatus(editingOrder.status)) {
                    await supabase.from('inventory_transactions').delete().eq('referensi', `sale-${orderId}`);
                }
            } else {
                const { data, error } = await supabase.from('sales_orders').insert([orderPayload]).select('id').single();
                if (error) throw error;
                orderId = data.id;
            }

            const itemPayloads = form.items.filter(i => i.nama_item).map(i => ({
                sales_order_id: orderId,
                item_id: (i.jenis === 'Lainnya' && i.item_id) ? parseInt(i.item_id) : null,
                kandang_id: (i.jenis === 'Telur' && i.kandang_id) ? parseInt(i.kandang_id) : null,
                kategori_telur: i.jenis === 'Telur' ? i.kategori_telur : null,
                nama_item: i.nama_item,
                jumlah: parseFloat(i.jumlah) || 0,
                satuan: i.satuan,
                harga_satuan: parseInt(i.harga_satuan) || 0,
                subtotal: (parseFloat(i.jumlah) || 0) * (parseInt(i.harga_satuan) || 0)
            }));
            if (itemPayloads.length > 0) {
                const { error: iErr } = await supabase.from('sales_items').insert(itemPayloads);
                if (iErr) throw iErr;
            }

            // If status reduces stock, create inventory transactions
            if (isStockReducingStatus(form.status)) {
                const stockTx = itemPayloads.filter(i => i.item_id).map(i => ({
                    item_id: i.item_id,
                    tanggal: form.tanggal,
                    tipe: 'keluar',
                    jumlah: i.jumlah,
                    harga_satuan: i.harga_satuan,
                    referensi: `sale-${orderId}`,
                    keterangan: `Penjualan ${form.no_invoice}`
                }));
                if (stockTx.length > 0) {
                    const { error: txErr } = await supabase.from('inventory_transactions').insert(stockTx);
                    if (txErr) throw txErr;
                }
            }

            setShowModal(false);
            await fetchData();
        } catch (err) {
            alert('Gagal menyimpan: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (order) => {
        if (!confirm(`Hapus penjualan ${order.no_invoice}?`)) return;
        try {
            await supabase.from('inventory_transactions').delete().eq('referensi', `sale-${order.id}`);
            await supabase.from('sales_items').delete().eq('sales_order_id', order.id);
            const { error } = await supabase.from('sales_orders').delete().eq('id', order.id);
            if (error) throw error;
            await fetchData();
        } catch (err) {
            alert('Gagal menghapus: ' + err.message);
        }
    };

    const filtered = orders.filter(o => {
        const matchSearch = (o.pelanggan || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (o.no_invoice || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const totalPenjualan = orders.reduce((a, b) => a + (b.total || 0), 0);
    const lunas = orders.filter(o => o.status === 'Lunas').reduce((a, b) => a + (b.total || 0), 0);
    const pending = orders.filter(o => o.status === 'Pending').reduce((a, b) => a + (b.total || 0), 0);

    const getStatusBadge = (status) => {
        const map = { 'Lunas': 'badge-green', 'Pending': 'badge-amber', 'Dikirim': 'badge-blue', 'Batal': 'badge-red' };
        return map[status] || 'badge-gray';
    };

    const formatDate = (d) => {
        if (!d) return '-';
        const dt = new Date(d + 'T00:00:00');
        return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
    };

    if (loading) {
        return (
            <div style={{ padding: 80, textAlign: 'center', color: 'var(--gray-400)' }}>
                <Loader size={32} className="spin" style={{ margin: '0 auto 16px', display: 'block' }} />
                <p style={{ fontSize: '0.95rem' }}>Memuat data penjualan...</p>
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
                        <h2>Penjualan</h2>
                        <p>Kelola penjualan telur dan produk peternakan.</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Buat Penjualan</button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Penjualan</div>
                        <div className="stat-value">{formatCurrency(totalPenjualan)}</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Receipt size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Sudah Lunas</div>
                        <div className="stat-value">{formatCurrency(lunas)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><TrendingUp size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Belum Dibayar</div>
                        <div className="stat-value">{formatCurrency(pending)}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Daftar Penjualan</h3>
                    <div className="filter-bar" style={{ marginBottom: 0 }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                            <input type="text" placeholder="Cari..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 180 }} />
                        </div>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 140 }}>
                            <option value="all">Semua Status</option>
                            <option value="Lunas">Lunas</option>
                            <option value="Pending">Pending</option>
                            <option value="Dikirim">Dikirim</option>
                            <option value="Batal">Batal</option>
                        </select>
                    </div>
                </div>
                {filtered.length === 0 ? (
                    <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data penjualan.</div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No. Invoice</th>
                                <th>Tanggal</th>
                                <th>Pelanggan</th>
                                <th>Total</th>
                                <th>Metode</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(order => (
                                <tr key={order.id}>
                                    <td style={{ fontWeight: 600 }}>{order.no_invoice}</td>
                                    <td>{formatDate(order.tanggal)}</td>
                                    <td>{order.pelanggan}</td>
                                    <td style={{ fontWeight: 700 }}>{formatCurrency(order.total)}</td>
                                    <td><span className="badge badge-gray">{order.metode}</span></td>
                                    <td><span className={`badge ${getStatusBadge(order.status)}`}>{order.status}</span></td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 4 }}>
                                            <button className="btn btn-sm btn-secondary" onClick={() => openDetail(order)}><Eye size={14} /></button>
                                            <button className="btn btn-sm btn-secondary" onClick={() => openEdit(order)}><Edit2 size={14} /></button>
                                            <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)' }} onClick={() => handleDelete(order)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* ===== DETAIL MODAL ===== */}
            {showDetailModal && detailOrder && (
                <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
                        <div className="modal-header">
                            <h3>Detail {detailOrder.no_invoice}</h3>
                            <button onClick={() => setShowDetailModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                                <div><strong>Pelanggan:</strong> {detailOrder.pelanggan}</div>
                                <div><strong>Tanggal:</strong> {formatDate(detailOrder.tanggal)}</div>
                                <div><strong>Status:</strong> <span className={`badge ${getStatusBadge(detailOrder.status)}`}>{detailOrder.status}</span></div>
                                <div><strong>Metode:</strong> {detailOrder.metode}</div>
                                <div><strong>Total:</strong> {formatCurrency(detailOrder.total)}</div>
                            </div>
                            <table className="data-table">
                                <thead><tr><th>Item</th><th>Jumlah</th><th>Harga</th><th>Subtotal</th></tr></thead>
                                <tbody>
                                    {detailItems.map(i => (
                                        <tr key={i.id}>
                                            <td>{i.nama_item}</td>
                                            <td>{i.jumlah} {i.satuan}</td>
                                            <td>{formatCurrency(i.harga_satuan)}</td>
                                            <td style={{ fontWeight: 600 }}>{formatCurrency(i.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Tutup</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== CREATE/EDIT MODAL ===== */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 640, maxHeight: '90vh', overflow: 'auto' }}>
                        <div className="modal-header">
                            <h3>{editingOrder ? 'Edit Penjualan' : 'Buat Penjualan Baru'}</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>No. Invoice</label>
                                    <input type="text" value={form.no_invoice} onChange={e => setForm(f => ({ ...f, no_invoice: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Tanggal</label>
                                    <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Pelanggan</label>
                                <input type="text" placeholder="Nama pelanggan..." value={form.pelanggan} onChange={e => setForm(f => ({ ...f, pelanggan: e.target.value }))} />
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
                                        <option value="Pending">Pending</option>
                                        <option value="Lunas">Lunas</option>
                                        <option value="Dikirim">Dikirim</option>
                                        <option value="Batal">Batal</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ marginTop: 16, marginBottom: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Item Penjualan</label>
                                    <button className="btn btn-sm btn-secondary" onClick={addItemRow}><Plus size={14} /> Tambah Item</button>
                                </div>
                                {form.items.map((item, idx) => (
                                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 8, marginBottom: 8, padding: 12, background: 'var(--gray-50)', borderRadius: 8 }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, gridColumn: '1 / span 1' }}>
                                            <div className="form-group" style={{ marginBottom: 0 }}>
                                                <label style={{ fontSize: '0.75rem' }}>Jenis</label>
                                                <select value={item.jenis} onChange={e => updateItemRow(idx, 'jenis', e.target.value)}>
                                                    <option value="Telur">Telur (Dari Kandang)</option>
                                                    <option value="Ayam Afkir">🐔 Ayam Afkir</option>
                                                    <option value="Lainnya">Barang Lainnya</option>
                                                </select>
                                            </div>
                                            {item.jenis === 'Telur' ? (
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                                                        <select value={item.kandang_id} onChange={e => updateItemRow(idx, 'kandang_id', e.target.value)}>
                                                            <option value="">-- Pilih Kandang --</option>
                                                            {kandangList.map(k => <option key={k.id} value={String(k.id)}>{k.nama}</option>)}
                                                        </select>
                                                    </div>
                                                    <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                                                        <select value={item.kategori_telur} onChange={e => updateItemRow(idx, 'kategori_telur', e.target.value)}>
                                                            <option value="">-- Kategori --</option>
                                                            <option value="Kantong">Kantong</option>
                                                            <option value="Krem">Krem</option>
                                                            <option value="BS">BS</option>
                                                            <option value="Fresh">Fresh</option>
                                                        </select>
                                                    </div>
                                                </div>
                                            ) : item.jenis === 'Ayam Afkir' ? (
                                                <div className="form-group" style={{ marginBottom: 0 }}>
                                                    <select value={item.kandang_id} onChange={e => updateItemRow(idx, 'kandang_id', e.target.value)}>
                                                        <option value="">-- Pilih Kandang Asal --</option>
                                                        {kandangList.map(k => <option key={k.id} value={String(k.id)}>{k.nama}</option>)}
                                                    </select>
                                                </div>
                                            ) : (
                                                <div className="form-group" style={{ marginBottom: 0 }}>
                                                    <select value={item.item_id} onChange={e => updateItemRow(idx, 'item_id', e.target.value)}>
                                                        <option value="">-- Variasi Item --</option>
                                                        {inventoryItems.map(inv => (
                                                            <option key={inv.id} value={String(inv.id)}>
                                                                {inv.nama} ({inv.kode}) — Stok: {inv.stok}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {!item.item_id && (
                                                        <input type="text" placeholder="Atau ketik manual..." value={item.nama_item} onChange={e => updateItemRow(idx, 'nama_item', e.target.value)} style={{ marginTop: 4 }} />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem' }}>{item.jenis === 'Telur' ? 'Jumlah (KG)' : 'Jumlah'}</label>
                                            <input type="number" placeholder="0" value={item.jumlah} onChange={e => updateItemRow(idx, 'jumlah', e.target.value)} />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem' }}>Harga Jual</label>
                                            <input type="number" placeholder="0" value={item.harga_satuan} onChange={e => updateItemRow(idx, 'harga_satuan', e.target.value)} />
                                        </div>
                                        {form.items.length > 1 && (
                                            <button className="btn btn-sm btn-secondary" style={{ color: 'var(--red-500)', alignSelf: 'flex-end', marginBottom: 2 }} onClick={() => removeItemRow(idx)}>
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div style={{ padding: '12px 16px', background: '#ecfdf5', borderRadius: 8, fontWeight: 700, textAlign: 'right', fontSize: '1rem', color: '#15803d' }}>
                                Total: {formatCurrency(calcTotal())}
                            </div>

                            {isStockReducingStatus(form.status) && (
                                <div style={{ padding: '8px 12px', background: '#fef2f2', borderRadius: 8, marginTop: 8, fontSize: '0.82rem', color: '#b91c1c' }}>
                                    📦 Status "{form.status}" akan otomatis mengurangi stok inventori untuk item yang terhubung.
                                </div>
                            )}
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
