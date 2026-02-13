import { useState } from 'react';
import { ShoppingCart, Star, Search, Filter, Eye, Plus, Minus } from 'lucide-react';
import { ecommerceProducts, formatCurrency, formatNumber } from '../../data/mockData';

export default function StoreFront({ cart, setCart }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);

    const filtered = ecommerceProducts.filter(p =>
        p.nama.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const addToCart = (product, qty = 1) => {
        setCart(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + qty } : i);
            }
            return [...prev, { ...product, qty }];
        });
    };

    const cartCount = cart.reduce((a, b) => a + b.qty, 0);

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>🛒 Toko Online</h2>
                        <p>Katalog produk telur dan peternakan untuk pelanggan.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                            <input
                                type="text"
                                placeholder="Cari produk..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                style={{ paddingLeft: 32, width: 220 }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <div className="stat-card green">
                    <div className="stat-icon green"><ShoppingCart size={20} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Produk</div>
                        <div className="stat-value">{ecommerceProducts.length}</div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Star size={20} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Rating Rata-rata</div>
                        <div className="stat-value">4.7 ⭐</div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><ShoppingCart size={20} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Terjual</div>
                        <div className="stat-value">{formatNumber(ecommerceProducts.reduce((a, b) => a + b.terjual, 0))}</div>
                    </div>
                </div>
            </div>

            <div className="product-grid">
                {filtered.map(product => (
                    <div className="product-card" key={product.id}>
                        <div className="product-image">
                            <span>{product.emoji}</span>
                        </div>
                        <div className="product-info">
                            <h4>{product.nama}</h4>
                            <p className="product-desc">{product.deskripsi}</p>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                                <div className="product-price">
                                    {formatCurrency(product.harga)} <span className="unit">/ {product.satuan}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--amber-500)' }}>
                                    <Star size={13} fill="var(--amber-400)" stroke="var(--amber-400)" /> {product.rating}
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                                <span>Stok: {product.stok}</span>
                                <span>Terjual: {formatNumber(product.terjual)}</span>
                            </div>
                        </div>
                        <div className="product-actions">
                            <button className="btn btn-sm btn-secondary" style={{ flex: 1, justifyContent: 'center' }}
                                onClick={() => setSelectedProduct(product)}>
                                <Eye size={14} /> Detail
                            </button>
                            <button className="btn btn-sm btn-primary" style={{ flex: 1, justifyContent: 'center' }}
                                onClick={() => addToCart(product)}>
                                <ShoppingCart size={14} /> Keranjang
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {selectedProduct && (
                <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
                        <div className="modal-header">
                            <h3>{selectedProduct.nama}</h3>
                            <button onClick={() => setSelectedProduct(null)} style={{ fontSize: 20 }}>×</button>
                        </div>
                        <div className="modal-body">
                            <div style={{
                                width: '100%', height: 180, borderRadius: 'var(--radius-md)',
                                background: 'linear-gradient(135deg, var(--primary-50), var(--gray-100))',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '4rem', marginBottom: 20
                            }}>
                                {selectedProduct.emoji}
                            </div>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>{selectedProduct.deskripsi}</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                <div className="product-price" style={{ fontSize: '1.4rem' }}>
                                    {formatCurrency(selectedProduct.harga)}
                                    <span className="unit" style={{ fontSize: '0.85rem' }}> / {selectedProduct.satuan}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.9rem' }}>
                                    <Star size={16} fill="var(--amber-400)" stroke="var(--amber-400)" />
                                    <strong>{selectedProduct.rating}</strong>
                                    <span style={{ color: 'var(--text-secondary)' }}>({formatNumber(selectedProduct.terjual)} terjual)</span>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, fontSize: '0.85rem', marginBottom: 16 }}>
                                <span className="badge badge-green">Stok: {selectedProduct.stok}</span>
                                <span className="badge badge-blue">Siap Kirim</span>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setSelectedProduct(null)}>Tutup</button>
                            <button className="btn btn-primary" onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}>
                                <ShoppingCart size={16} /> Tambah ke Keranjang
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
