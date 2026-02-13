import { useState } from 'react';
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, CreditCard, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../../data/mockData';

export default function Cart({ cart, setCart }) {
    const [showCheckout, setShowCheckout] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);

    const updateQty = (id, delta) => {
        setCart(prev => prev.map(item =>
            item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
        ));
    };

    const removeItem = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const subtotal = cart.reduce((a, b) => a + b.harga * b.qty, 0);
    const ongkir = subtotal > 300000 ? 0 : 15000;
    const total = subtotal + ongkir;

    const placeOrder = () => {
        setOrderPlaced(true);
        setTimeout(() => {
            setCart([]);
            setOrderPlaced(false);
            setShowCheckout(false);
        }, 3000);
    };

    if (orderPlaced) {
        return (
            <div>
                <div className="empty-state" style={{ padding: '100px 20px' }}>
                    <div style={{ fontSize: '4rem', marginBottom: 20 }}>
                        <CheckCircle size={64} color="var(--primary-500)" />
                    </div>
                    <h3 style={{ fontSize: '1.4rem', color: 'var(--primary-600)' }}>Pesanan Berhasil! 🎉</h3>
                    <p style={{ marginTop: 8 }}>Terima kasih atas pesanan Anda. Pesanan akan segera diproses.</p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>No. Pesanan: EC-2026-{String(Date.now()).slice(-3)}</p>
                </div>
            </div>
        );
    }

    if (cart.length === 0) {
        return (
            <div>
                <div className="page-header">
                    <h2>🛒 Keranjang Belanja</h2>
                    <p>Keranjang belanja Anda.</p>
                </div>
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-icon">🛒</div>
                        <h3>Keranjang Kosong</h3>
                        <p>Belum ada produk di keranjang. Yuk belanja!</p>
                        <Link to="/toko" className="btn btn-primary" style={{ marginTop: 16 }}>
                            <ShoppingCart size={16} /> Belanja Sekarang
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🛒 Keranjang Belanja</h2>
                        <p>{cart.length} produk dalam keranjang</p>
                    </div>
                    <Link to="/toko" className="btn btn-secondary">
                        <ArrowLeft size={16} /> Lanjut Belanja
                    </Link>
                </div>
            </div>

            <div className="grid-2" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
                <div className="card">
                    <div className="card-header">
                        <h3>Produk</h3>
                    </div>
                    {cart.map(item => (
                        <div className="cart-item" key={item.id}>
                            <div className="cart-item-image">{item.emoji}</div>
                            <div className="cart-item-details">
                                <h4>{item.nama}</h4>
                                <p>{formatCurrency(item.harga)} / {item.satuan}</p>
                            </div>
                            <div className="cart-qty">
                                <button onClick={() => updateQty(item.id, -1)}><Minus size={14} /></button>
                                <span>{item.qty}</span>
                                <button onClick={() => updateQty(item.id, 1)}><Plus size={14} /></button>
                            </div>
                            <div className="cart-item-price">{formatCurrency(item.harga * item.qty)}</div>
                            <button onClick={() => removeItem(item.id)} style={{ color: 'var(--red-500)', padding: 4 }}>
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>

                <div className="card" style={{ height: 'fit-content', position: 'sticky', top: 'calc(var(--header-height) + 28px)' }}>
                    <div className="card-header">
                        <h3>Ringkasan</h3>
                    </div>
                    <div className="cart-summary" style={{ background: 'transparent', padding: 0 }}>
                        <div className="cart-summary-row">
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        <div className="cart-summary-row">
                            <span>Ongkos Kirim</span>
                            <span>{ongkir === 0 ? <span className="badge badge-green">GRATIS</span> : formatCurrency(ongkir)}</span>
                        </div>
                        {subtotal < 300000 && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--primary-600)', background: 'var(--primary-50)', padding: '6px 10px', borderRadius: 'var(--radius-sm)', marginTop: 4 }}>
                                💡 Belanja {formatCurrency(300000 - subtotal)} lagi untuk gratis ongkir!
                            </div>
                        )}
                        <div className="cart-summary-row total">
                            <span>Total</span>
                            <span>{formatCurrency(total)}</span>
                        </div>
                    </div>

                    {!showCheckout ? (
                        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}
                            onClick={() => setShowCheckout(true)}>
                            <CreditCard size={16} /> Checkout
                        </button>
                    ) : (
                        <div style={{ marginTop: 16 }}>
                            <div className="form-group">
                                <label>Nama Lengkap</label>
                                <input type="text" placeholder="Nama Anda" />
                            </div>
                            <div className="form-group">
                                <label>No. Telepon</label>
                                <input type="text" placeholder="08xx-xxxx-xxxx" />
                            </div>
                            <div className="form-group">
                                <label>Alamat Pengiriman</label>
                                <textarea rows={2} placeholder="Alamat lengkap..." />
                            </div>
                            <div className="form-group">
                                <label>Metode Pembayaran</label>
                                <select>
                                    <option>Transfer Bank</option>
                                    <option>COD (Bayar di Tempat)</option>
                                    <option>E-Wallet</option>
                                </select>
                            </div>
                            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                                onClick={placeOrder}>
                                <CheckCircle size={16} /> Bayar {formatCurrency(total)}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
