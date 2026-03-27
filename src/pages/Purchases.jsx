import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, Save, Loader, ClipboardList, DollarSign, Truck, ArrowDownRight, Eye } from 'lucide-react';
import { formatCurrency } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';

export default function Purchases() {
    const [searchTerm, setSearchTerm] = useState('');
    const [orders, setOrders] = useState([]);
    const [inventoryItems, setInventoryItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [detailOrder, setDetailOrder] = useState(null);
    const [detailItems, setDetailItems] = useState([]);

    const [form, setForm] = useState({
        no_po: '', tanggal: '', supplier: '', status: 'Pending', keterangan: '',
        items: [{ item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
    });

    const fetchData = useCallback(async () => {
        if (!supabase) { setLoading(false); return; }
        try {
            setLoading(true);
            const [ordersRes, itemsRes] = await Promise.all([
                supabase.from('purchase_orders').select('*').order('tanggal', { ascending: false }),
                supabase.from('inventory_items').select('id, kode, nama, satuan, harga_pokok').order('nama')
            ]);
            if (ordersRes.error) throw ordersRes.error;
            if (itemsRes.error) throw itemsRes.error;
            setOrders(ordersRes.data || []);
            setInventoryItems(itemsRes.data || []);
        } catch (err) {
            console.error('Error fetching purchases:', err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const generatePO = () => {
        const now = new Date();
        const y = now.getFullYear();
        const n = (orders.length + 1).toString().padStart(3, '0');
        return `PO-${y}-${n}`;
    };

    const openAdd = () => {
        setEditingOrder(null);
        setForm({
            no_po: generatePO(),
            tanggal: new Date().toISOString().split('T')[0],
            supplier: '', status: 'Pending', keterangan: '',
            items: [{ item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        });
        setShowModal(true);
    };

    const openEdit = async (order) => {
        setEditingOrder(order);
        // Fetch purchase items
        const { data: pItems } = await supabase.from('purchase_items').select('*').eq('purchase_order_id', order.id);
        setForm({
            no_po: order.no_po,
            tanggal: order.tanggal,
            supplier: order.supplier,
            status: order.status,
            keterangan: order.keterangan || '',
            items: (pItems && pItems.length > 0) ? pItems.map(i => ({
                item_id: String(i.item_id || ''),
                nama_item: i.nama_item,
                jumlah: String(i.jumlah),
                satuan: i.satuan,
                harga_satuan: String(i.harga_satuan)
            })) : [{ item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        });
        setShowModal(true);
    };

    const openDetail = async (order) => {
        setDetailOrder(order);
        const { data } = await supabase.from('purchase_items').select('*').eq('purchase_order_id', order.id);
        setDetailItems(data || []);
        setShowDetailModal(true);
    };

    const addItemRow = () => {
        setForm(f => ({
            ...f,
            items: [...f.items, { item_id: '', nama_item: '', jumlah: '', satuan: 'kg', harga_satuan: '' }]
        }));
    };

    const removeItemRow = (idx) => {
        setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
    };

    const updateItemRow = (idx, field, value) => {
        setForm(f => {
            const items = [...f.items];
            items[idx] = { ...items[idx], [field]: value };
            // Auto-fill dari inventory item
            if (field === 'item_id' && value) {
                const inv = inventoryItems.find(i => String(i.id) === value);
                if (inv) {
                    items[idx].nama_item = inv.nama;
                    items[idx].satuan = inv.satuan;
                    items[idx].harga_satuan = String(inv.harga_pokok);
                }
            }
            return { ...f, items };
        });
    };

    const calcTotal = () => {
        return form.items.reduce((s, i) => s + ((parseFloat(i.jumlah) || 0) * (parseInt(i.harga_satuan) || 0)), 0);
    };

    const handleSave = async () => {
        if (!supabase) return alert('Supabase belum dikonfigurasi.');
        if (!form.supplier) return alert('Supplier wajib diisi.');
        if (form.items.length === 0 || !form.items[0].nama_item) return alert('Minimal 1 item.');
        setSaving(true);
        try {
            const total = calcTotal();
            const orderPayload = {
                no_po: form.no_po,
                tanggal: form.tanggal,
                supplier: form.supplier,
                total,
                status: form.status,
                keterangan: form.keterangan || null
            };

            let orderId;
            if (editingOrder) {
                const { error } = await supabase.from('purchase_orders').update(orderPayload).eq('id', editingOrder.id);
                if (error) throw error;
                orderId = editingOrder.id;
                // Delete old items
                await supabase.from('purchase_items').delete().eq('purchase_order_id', orderId);
                // If was "Diterima", reverse the stock transactions
                if (editingOrder.status === 'Diterima') {
                    await supabase.from('inventory_transactions').delete().eq('referensi', `purchase-${orderId}`);
                }
            } else {
                const { data, error } = await supabase.from('purchase_orders').insert([orderPayload]).select('id').single();
                if (error) throw error;
                orderId = data.id;
            }

            // Insert purchase items
            const itemPayloads = form.items.filter(i => i.nama_item).map(i => ({
                purchase_order_id: orderId,
                item_id: i.item_id ? parseInt(i.item_id) : null,
                nama_item: i.nama_item,
                jumlah: parseFloat(i.jumlah) || 0,
                satuan: i.satuan,
                harga_satuan: parseInt(i.harga_satuan) || 0,
                subtotal: (parseFloat(i.jumlah) || 0) * (parseInt(i.harga_satuan) || 0)
            }));
            if (itemPayloads.length > 0) {
                const { error: iErr } = await supabase.from('purchase_items').insert(itemPayloads);
                if (iErr) throw iErr;
            }

            // If status is "Diterima", create inventory transactions (stock increase)
            if (form.status === 'Diterima') {
                const stockTx = itemPayloads.filter(i => i.item_id).map(i => ({
                    item_id: i.item_id,
                    tanggal: form.tanggal,
                    tipe: 'masuk',
                    jumlah: i.jumlah,
                    harga_satuan: i.harga_satuan,
                    referensi: `purchase-${orderId}`,
                    keterangan: `Pembelian ${form.no_po}`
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
        if (!confirm(`Hapus pembelian ${order.no_po}?`)) return;
        try {
            // Remove stock transactions first
            await supabase.from('inventory_transactions').delete().eq('referensi', `purchase-${order.id}`);
            await supabase.from('purchase_items').delete().eq('purchase_order_id', order.id);
            const { error } = await supabase.from('purchase_orders').delete().eq('id', order.id);
            if (error) throw error;
            await fetchData();
        } catch (err) {
            alert('Gagal menghapus: ' + err.message);
        }
    };

    const filtered = orders.filter(o =>
        (o.supplier || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.no_po || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalPembelian = orders.reduce((a, b) => a + (b.total || 0), 0);
    const diterima = orders.filter(o => o.status === 'Diterima').reduce((a, b) => a + (b.total || 0), 0);

    const getStatusBadge = (status) => {
        const map = { 'Diterima': 'badge-green', 'Pending': 'badge-amber', 'Dikirim': 'badge-blue' };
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
                <p style={{ fontSize: '0.95rem' }}>Memuat data pembelian...</p>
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
                        <h2>Pembelian</h2>
                        <p>Kelola pembelian pakan, obat, dan kebutuhan peternakan.</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Buat Pembelian</button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card blue">
                    <div className="stat-icon blue"><DollarSign size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Pembelian</div>
                        <div className="stat-value">{formatCurrency(totalPembelian)}</div>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green"><ClipboardList size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Sudah Diterima</div>
                        <div className="stat-value">{formatCurrency(diterima)}</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Truck size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Dalam Pengiriman</div>
                        <div className="stat-value">{orders.filter(o => o.status === 'Dikirim').length}</div>
                    </div>
                </div>
            </div>

            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Daftar Pembelian</h3>
                    <div style={{ position: 'relative' }}>
                        <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                        <input type="text" placeholder="Cari..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ paddingLeft: 32, width: 220 }} />
                    </div>
                </div>
                {filtered.length === 0 ? (
                    <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>Belum ada data pembelian.</div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No. PO</th>
                                <th>Tanggal</th>
                                <th>Supplier</th>
                                <th>Total</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(order => (
                                <tr key={order.id}>
                                    <td style={{ fontWeight: 600 }}>{order.no_po}</td>
                                    <td>{formatDate(order.tanggal)}</td>
                                    <td>{order.supplier}</td>
                                    <td style={{ fontWeight: 700 }}>{formatCurrency(order.total)}</td>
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
                            <h3>Detail {detailOrder.no_po}</h3>
                            <button onClick={() => setShowDetailModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                                <div><strong>Supplier:</strong> {detailOrder.supplier}</div>
                                <div><strong>Tanggal:</strong> {formatDate(detailOrder.tanggal)}</div>
                                <div><strong>Status:</strong> <span className={`badge ${getStatusBadge(detailOrder.status)}`}>{detailOrder.status}</span></div>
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
                            <h3>{editingOrder ? 'Edit Pembelian' : 'Buat Pembelian Baru'}</h3>
                            <button onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>No. PO</label>
                                    <input type="text" value={form.no_po} onChange={e => setForm(f => ({ ...f, no_po: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Tanggal</label>
                                    <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} />
                                </div>
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Supplier</label>
                                    <input type="text" placeholder="Nama supplier..." value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                                        <option value="Pending">Pending</option>
                                        <option value="Dikirim">Dikirim</option>
                                        <option value="Diterima">Diterima</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ marginTop: 16, marginBottom: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Item Pembelian</label>
                                    <button className="btn btn-sm btn-secondary" onClick={addItemRow}><Plus size={14} /> Tambah Item</button>
                                </div>
                                {form.items.map((item, idx) => (
                                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 8, marginBottom: 8, padding: 12, background: 'var(--gray-50)', borderRadius: 8 }}>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem' }}>Item</label>
                                            <select value={item.item_id} onChange={e => updateItemRow(idx, 'item_id', e.target.value)}>
                                                <option value="">-- Pilih Item --</option>
                                                {inventoryItems.map(inv => (
                                                    <option key={inv.id} value={String(inv.id)}>{inv.nama} ({inv.kode})</option>
                                                ))}
                                            </select>
                                            {!item.item_id && (
                                                <input type="text" placeholder="Atau ketik manual..." value={item.nama_item} onChange={e => updateItemRow(idx, 'nama_item', e.target.value)} style={{ marginTop: 4 }} />
                                            )}
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem' }}>Jumlah</label>
                                            <input type="number" placeholder="0" value={item.jumlah} onChange={e => updateItemRow(idx, 'jumlah', e.target.value)} />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem' }}>Harga Satuan</label>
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

                            <div style={{ padding: '12px 16px', background: '#eff6ff', borderRadius: 8, fontWeight: 700, textAlign: 'right', fontSize: '1rem', color: '#2563eb' }}>
                                Total: {formatCurrency(calcTotal())}
                            </div>

                            {form.status === 'Diterima' && (
                                <div style={{ padding: '8px 12px', background: '#ecfdf5', borderRadius: 8, marginTop: 8, fontSize: '0.82rem', color: '#15803d' }}>
                                    ✅ Status "Diterima" akan otomatis menambah stok inventori untuk item yang terhubung.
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
