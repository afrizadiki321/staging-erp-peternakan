import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ShoppingCart, Star, Search, Eye, Egg, MapPin,
    Phone, Clock, Truck, Shield, Award, ChevronUp,
    X, Plus, Minus, Heart, Filter, Leaf, ChevronRight
} from 'lucide-react';
import { ecommerceProducts, formatCurrency, formatNumber } from '../../data/mockData';

const categories = ['Semua', 'Telur', 'Ayam', 'Pupuk'];

function getCategoryForProduct(product) {
    if (product.nama.toLowerCase().includes('telur') || product.nama.toLowerCase().includes('paket')) return 'Telur';
    if (product.nama.toLowerCase().includes('ayam')) return 'Ayam';
    if (product.nama.toLowerCase().includes('pupuk')) return 'Pupuk';
    return 'Lainnya';
}

export default function GuestStoreFront() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [cart, setCart] = useState([]);
    const [showCart, setShowCart] = useState(false);
    const [showCheckout, setShowCheckout] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [scrollTop, setScrollTop] = useState(false);
    const navigate = useNavigate();

    const filtered = ecommerceProducts.filter(p => {
        const matchSearch = p.nama.toLowerCase().includes(searchTerm.toLowerCase());
        const matchCat = selectedCategory === 'Semua' || getCategoryForProduct(p) === selectedCategory;
        return matchSearch && matchCat;
    });

    const addToCart = (product, qty = 1) => {
        setCart(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + qty } : i);
            }
            return [...prev, { ...product, qty }];
        });
    };

    const updateQty = (id, delta) => {
        setCart(prev => prev.map(item =>
            item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
        ));
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const cartCount = cart.reduce((a, b) => a + b.qty, 0);
    const subtotal = cart.reduce((a, b) => a + b.harga * b.qty, 0);
    const ongkir = subtotal > 300000 ? 0 : 15000;
    const total = subtotal + ongkir;

    const placeOrder = () => {
        setOrderPlaced(true);
        setTimeout(() => {
            setCart([]);
            setOrderPlaced(false);
            setShowCheckout(false);
            setShowCart(false);
        }, 3000);
    };

    // Scroll listener for back-to-top
    if (typeof window !== 'undefined') {
        window.addEventListener('scroll', () => {
            setScrollTop(window.scrollY > 400);
        }, { passive: true });
    }

    return (
        <div className="guest-shop">
            {/* ===== TOP ANNOUNCEMENT BAR ===== */}
            <div className="guest-announcement">
                <Truck size={14} />
                <span>🎉 Gratis Ongkir untuk pembelian di atas Rp300.000!</span>
            </div>

            {/* ===== NAVBAR ===== */}
            <nav className="guest-navbar">
                <div className="guest-nav-inner">
                    <div className="guest-nav-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        <div className="guest-logo-icon"><Egg size={22} /></div>
                        <div className="guest-logo-text">
                            <h1>AyamKu</h1>
                            <span>Farm Fresh Products</span>
                        </div>
                    </div>

                    <div className="guest-nav-search">
                        <Search size={16} className="guest-search-icon" />
                        <input
                            type="text"
                            placeholder="Cari produk segar..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="guest-nav-actions">
                        <button className="guest-nav-btn" onClick={() => navigate('/login')}>
                            Masuk Admin
                        </button>
                        <button className="guest-cart-btn" onClick={() => setShowCart(true)}>
                            <ShoppingCart size={20} />
                            {cartCount > 0 && <span className="guest-cart-count">{cartCount}</span>}
                        </button>
                    </div>
                </div>
            </nav>

            {/* ===== HERO SECTION ===== */}
            <section className="guest-hero">
                <div className="guest-hero-bg">
                    <div className="hero-particle hero-p1">🥚</div>
                    <div className="hero-particle hero-p2">🐔</div>
                    <div className="hero-particle hero-p3">🌿</div>
                    <div className="hero-particle hero-p4">✨</div>
                    <div className="hero-particle hero-p5">🌱</div>
                </div>
                <div className="guest-hero-content">
                    <div className="guest-hero-badge">
                        <Leaf size={14} />
                        <span>100% Farm Fresh</span>
                    </div>
                    <h1>Produk Peternakan <br /><span>Segar & Berkualitas</span></h1>
                    <p>Langsung dari peternakan kami ke meja makan Anda. Telur segar, ayam berkualitas, dan pupuk organik dengan harga terbaik.</p>
                    <div className="guest-hero-actions">
                        <a href="#products" className="guest-hero-btn primary">
                            Belanja Sekarang <ChevronRight size={18} />
                        </a>
                        <a href="#about" className="guest-hero-btn secondary">
                            Tentang Kami
                        </a>
                    </div>
                    <div className="guest-hero-trust">
                        <div className="trust-item">
                            <Shield size={16} />
                            <span>Kualitas Terjamin</span>
                        </div>
                        <div className="trust-item">
                            <Truck size={16} />
                            <span>Pengiriman Cepat</span>
                        </div>
                        <div className="trust-item">
                            <Award size={16} />
                            <span>Rating 4.8★</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== FEATURES BAR ===== */}
            <section className="guest-features">
                <div className="guest-features-inner">
                    <div className="guest-feature-item">
                        <div className="feature-icon-box"><Truck size={22} /></div>
                        <div>
                            <strong>Pengiriman Cepat</strong>
                            <span>Sampai dalam 1-2 hari</span>
                        </div>
                    </div>
                    <div className="guest-feature-item">
                        <div className="feature-icon-box"><Shield size={22} /></div>
                        <div>
                            <strong>Kualitas Terjamin</strong>
                            <span>Fresh dari peternakan</span>
                        </div>
                    </div>
                    <div className="guest-feature-item">
                        <div className="feature-icon-box"><Award size={22} /></div>
                        <div>
                            <strong>Harga Terbaik</strong>
                            <span>Langsung produsen</span>
                        </div>
                    </div>
                    <div className="guest-feature-item">
                        <div className="feature-icon-box"><Clock size={22} /></div>
                        <div>
                            <strong>Layanan 24/7</strong>
                            <span>WhatsApp ready</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== PRODUCTS SECTION ===== */}
            <section className="guest-products" id="products">
                <div className="guest-products-inner">
                    <div className="guest-section-header">
                        <div>
                            <h2>Produk Unggulan Kami</h2>
                            <p>Pilihan terbaik langsung dari peternakan AyamKu</p>
                        </div>
                        <div className="guest-category-pills">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                                    onClick={() => setSelectedCategory(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="guest-product-grid">
                        {filtered.map(product => (
                            <div className="guest-product-card" key={product.id}>
                                {product.rating >= 4.8 && (
                                    <div className="guest-product-badge">Best Seller</div>
                                )}
                                <div className="guest-product-image">
                                    <span>{product.emoji}</span>
                                </div>
                                <div className="guest-product-body">
                                    <div className="guest-product-meta">
                                        <span className="guest-product-category">{getCategoryForProduct(product)}</span>
                                        <div className="guest-product-rating">
                                            <Star size={13} fill="var(--amber-400)" stroke="var(--amber-400)" />
                                            <span>{product.rating}</span>
                                            <span className="sold">({formatNumber(product.terjual)} terjual)</span>
                                        </div>
                                    </div>
                                    <h3>{product.nama}</h3>
                                    <p className="guest-product-desc">{product.deskripsi}</p>
                                    <div className="guest-product-bottom">
                                        <div className="guest-product-price">
                                            {formatCurrency(product.harga)}
                                            <span className="unit">/ {product.satuan}</span>
                                        </div>
                                        <div className="guest-product-stock">
                                            Stok: <strong>{product.stok}</strong>
                                        </div>
                                    </div>
                                    <div className="guest-product-actions">
                                        <button
                                            className="guest-btn-detail"
                                            onClick={() => setSelectedProduct(product)}
                                        >
                                            <Eye size={15} /> Detail
                                        </button>
                                        <button
                                            className="guest-btn-cart"
                                            onClick={() => addToCart(product)}
                                        >
                                            <ShoppingCart size={15} /> + Keranjang
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {filtered.length === 0 && (
                        <div className="guest-empty">
                            <span>🔍</span>
                            <h3>Produk tidak ditemukan</h3>
                            <p>Coba kata kunci lain atau pilih kategori berbeda</p>
                        </div>
                    )}
                </div>
            </section>

            {/* ===== ABOUT / CTA SECTION ===== */}
            <section className="guest-about" id="about">
                <div className="guest-about-inner">
                    <div className="guest-about-content">
                        <h2>Mengapa Memilih <span>AyamKu?</span></h2>
                        <p>AyamKu Farm adalah peternakan telur ayam modern yang berkomitmen menyediakan produk berkualitas tinggi langsung dari kandang ke konsumen.</p>
                        <ul className="guest-about-list">
                            <li><span className="check">✓</span> Ayam diberi pakan berkualitas premium</li>
                            <li><span className="check">✓</span> Proses produksi higienis & terstandar</li>
                            <li><span className="check">✓</span> Telur segar dikemas setiap hari</li>
                            <li><span className="check">✓</span> Gratis ongkir untuk pembelian tertentu</li>
                            <li><span className="check">✓</span> Sudah dipercaya ratusan pelanggan</li>
                        </ul>
                    </div>
                    <div className="guest-about-stats">
                        <div className="about-stat-card">
                            <span className="about-stat-emoji">🐔</span>
                            <strong>12.500+</strong>
                            <span>Ayam Terkelola</span>
                        </div>
                        <div className="about-stat-card">
                            <span className="about-stat-emoji">🥚</span>
                            <strong>10.000+</strong>
                            <span>Produksi Telur/Hari</span>
                        </div>
                        <div className="about-stat-card">
                            <span className="about-stat-emoji">⭐</span>
                            <strong>4.8</strong>
                            <span>Rating Pelanggan</span>
                        </div>
                        <div className="about-stat-card">
                            <span className="about-stat-emoji">📦</span>
                            <strong>5.000+</strong>
                            <span>Pesanan Terlayani</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== FOOTER ===== */}
            <footer className="guest-footer">
                <div className="guest-footer-inner">
                    <div className="guest-footer-brand">
                        <div className="guest-nav-logo">
                            <div className="guest-logo-icon"><Egg size={22} /></div>
                            <div className="guest-logo-text">
                                <h1>AyamKu</h1>
                                <span>Farm Fresh Products</span>
                            </div>
                        </div>
                        <p>Produk peternakan segar dan berkualitas langsung dari peternakan AyamKu Farm.</p>
                    </div>
                    <div className="guest-footer-links">
                        <h4>Produk</h4>
                        <a href="#products">Telur Segar</a>
                        <a href="#products">Ayam Afkir</a>
                        <a href="#products">Pupuk Organik</a>
                    </div>
                    <div className="guest-footer-links">
                        <h4>Informasi</h4>
                        <a href="#about">Tentang Kami</a>
                        <a href="#">Cara Pemesanan</a>
                        <a href="#">Kebijakan Pengiriman</a>
                    </div>
                    <div className="guest-footer-links">
                        <h4>Kontak</h4>
                        <div className="footer-contact">
                            <Phone size={14} /> <span>0812-3456-7890</span>
                        </div>
                        <div className="footer-contact">
                            <MapPin size={14} /> <span>Bandung, Jawa Barat</span>
                        </div>
                        <div className="footer-contact">
                            <Clock size={14} /> <span>Senin - Sabtu, 07:00 - 17:00</span>
                        </div>
                    </div>
                </div>
                <div className="guest-footer-bottom">
                    <p>© 2026 AyamKu Farm. All rights reserved. Built with ❤️ Muhammad Dicky Afriza</p>
                </div>
            </footer>

            {/* ===== FLOATING CART BUTTON (MOBILE) ===== */}
            {cartCount > 0 && (
                <button className="guest-floating-cart" onClick={() => setShowCart(true)}>
                    <ShoppingCart size={22} />
                    <span>{cartCount} item — {formatCurrency(subtotal)}</span>
                </button>
            )}

            {/* ===== BACK TO TOP ===== */}
            {scrollTop && (
                <button className="guest-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                    <ChevronUp size={20} />
                </button>
            )}

            {/* ===== PRODUCT DETAIL MODAL ===== */}
            {selectedProduct && (
                <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
                    <div className="modal guest-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
                        <div className="modal-header">
                            <h3>{selectedProduct.nama}</h3>
                            <button onClick={() => setSelectedProduct(null)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="guest-modal-image">
                                {selectedProduct.emoji}
                            </div>
                            <div className="guest-modal-rating">
                                <Star size={16} fill="var(--amber-400)" stroke="var(--amber-400)" />
                                <strong>{selectedProduct.rating}</strong>
                                <span>({formatNumber(selectedProduct.terjual)} terjual)</span>
                            </div>
                            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 16 }}>
                                {selectedProduct.deskripsi}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                <div className="product-price" style={{ fontSize: '1.4rem' }}>
                                    {formatCurrency(selectedProduct.harga)}
                                    <span className="unit" style={{ fontSize: '0.85rem' }}> / {selectedProduct.satuan}</span>
                                </div>
                                <div style={{ display: 'flex', gap: 8, fontSize: '0.85rem' }}>
                                    <span className="badge badge-green">Stok: {selectedProduct.stok}</span>
                                    <span className="badge badge-blue">Siap Kirim</span>
                                </div>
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

            {/* ===== CART SIDEBAR ===== */}
            {showCart && (
                <div className="guest-cart-overlay" onClick={() => setShowCart(false)}>
                    <div className="guest-cart-sidebar" onClick={e => e.stopPropagation()}>
                        {orderPlaced ? (
                            <div className="guest-cart-success">
                                <div className="success-icon">✅</div>
                                <h3>Pesanan Berhasil! 🎉</h3>
                                <p>Terima kasih! Pesanan Anda akan segera diproses.</p>
                                <p className="order-id">No. Pesanan: EC-2026-{String(Date.now()).slice(-3)}</p>
                            </div>
                        ) : (
                            <>
                                <div className="guest-cart-header">
                                    <h3><ShoppingCart size={20} /> Keranjang ({cartCount})</h3>
                                    <button onClick={() => setShowCart(false)}><X size={22} /></button>
                                </div>

                                {cart.length === 0 ? (
                                    <div className="guest-cart-empty">
                                        <span>🛒</span>
                                        <h4>Keranjang Kosong</h4>
                                        <p>Yuk mulai belanja!</p>
                                        <button className="btn btn-primary" onClick={() => setShowCart(false)}>
                                            Belanja Sekarang
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="guest-cart-items">
                                            {cart.map(item => (
                                                <div className="guest-cart-item" key={item.id}>
                                                    <div className="guest-cart-item-img">{item.emoji}</div>
                                                    <div className="guest-cart-item-info">
                                                        <h4>{item.nama}</h4>
                                                        <span className="guest-cart-item-price">{formatCurrency(item.harga)}</span>
                                                        <div className="guest-cart-qty">
                                                            <button onClick={() => updateQty(item.id, -1)}><Minus size={14} /></button>
                                                            <span>{item.qty}</span>
                                                            <button onClick={() => updateQty(item.id, 1)}><Plus size={14} /></button>
                                                        </div>
                                                    </div>
                                                    <div className="guest-cart-item-end">
                                                        <span className="item-total">{formatCurrency(item.harga * item.qty)}</span>
                                                        <button className="remove-item" onClick={() => removeFromCart(item.id)}>
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {!showCheckout ? (
                                            <div className="guest-cart-footer">
                                                <div className="guest-cart-summary">
                                                    <div className="summary-row">
                                                        <span>Subtotal</span>
                                                        <span>{formatCurrency(subtotal)}</span>
                                                    </div>
                                                    <div className="summary-row">
                                                        <span>Ongkir</span>
                                                        <span>{ongkir === 0 ? <span className="badge badge-green">GRATIS</span> : formatCurrency(ongkir)}</span>
                                                    </div>
                                                    {subtotal < 300000 && (
                                                        <div className="free-shipping-hint">
                                                            💡 Belanja {formatCurrency(300000 - subtotal)} lagi untuk gratis ongkir!
                                                        </div>
                                                    )}
                                                    <div className="summary-row total">
                                                        <span>Total</span>
                                                        <span>{formatCurrency(total)}</span>
                                                    </div>
                                                </div>
                                                <button className="guest-checkout-btn" onClick={() => setShowCheckout(true)}>
                                                    Checkout — {formatCurrency(total)}
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="guest-cart-footer">
                                                <div className="guest-checkout-form">
                                                    <h4>Detail Pengiriman</h4>
                                                    <div className="form-group">
                                                        <label>Nama Lengkap</label>
                                                        <input type="text" placeholder="Nama Anda" />
                                                    </div>
                                                    <div className="form-group">
                                                        <label>No. WhatsApp</label>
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
                                                            <option>E-Wallet (GoPay/OVO/Dana)</option>
                                                        </select>
                                                    </div>
                                                    <div className="checkout-btn-group">
                                                        <button className="btn btn-secondary" onClick={() => setShowCheckout(false)}>Kembali</button>
                                                        <button className="guest-checkout-btn" onClick={placeOrder}>
                                                            Bayar {formatCurrency(total)}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
