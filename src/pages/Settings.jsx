import { Settings as SettingsIcon, Building, Users, Bell, Shield, Database } from 'lucide-react';

export default function Settings() {
    return (
        <div>
            <div className="page-header">
                <h2>Pengaturan</h2>
                <p>Kelola profil peternakan dan konfigurasi sistem.</p>
            </div>

            <div className="grid-2">
                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Building size={18} /> Profil Peternakan
                        </h3>
                    </div>
                    <div className="form-group">
                        <label>Nama Peternakan</label>
                        <input type="text" defaultValue="Peternakan Ayam Sejahtera" />
                    </div>
                    <div className="form-group">
                        <label>Alamat</label>
                        <textarea rows={2} defaultValue="Jl. Peternakan No. 45, Desa Sukamaju, Kec. Ciamis, Jawa Barat 46211" />
                    </div>
                    <div className="grid-2">
                        <div className="form-group">
                            <label>Telepon</label>
                            <input type="text" defaultValue="0265-123456" />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input type="email" defaultValue="info@ayamsejahtera.co.id" />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>NPWP</label>
                        <input type="text" defaultValue="12.345.678.9-012.345" />
                    </div>
                    <button className="btn btn-primary" style={{ marginTop: 8 }}>Simpan Perubahan</button>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Users size={18} /> Manajemen Pengguna
                        </h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[
                            { name: 'Dicky Peternak', role: 'Administrator', email: 'dicky@ayamsejahtera.co.id', initials: 'AP' },
                            { name: 'Budi Hartono', role: 'Operator', email: 'budi@ayamsejahtera.co.id', initials: 'BH' },
                            { name: 'Siti Rahayu', role: 'Kasir', email: 'siti@ayamsejahtera.co.id', initials: 'SR' },
                            { name: 'Dedi Supriadi', role: 'Petugas Kandang', email: 'dedi@ayamsejahtera.co.id', initials: 'DS' },
                        ].map((user, i) => (
                            <div key={i} style={{
                                display: 'flex', alignItems: 'center', gap: 14,
                                padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--gray-200)', transition: 'all var(--transition-fast)'
                            }}>
                                <div className="user-avatar">{user.initials}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.name}</div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{user.email}</div>
                                </div>
                                <span className={`badge ${user.role === 'Administrator' ? 'badge-purple' : 'badge-blue'}`}>{user.role}</span>
                            </div>
                        ))}
                    </div>
                    <button className="btn btn-secondary" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}>
                        <Users size={16} /> Tambah Pengguna
                    </button>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Bell size={18} /> Notifikasi
                        </h3>
                    </div>
                    {[
                        { label: 'Stok Pakan Rendah', desc: 'Notifikasi saat stok pakan di bawah batas minimum', checked: true },
                        { label: 'Pesanan Online Baru', desc: 'Notifikasi saat ada pesanan baru dari e-commerce', checked: true },
                        { label: 'Mortalitas Tinggi', desc: 'Alert saat tingkat mortalitas melebihi threshold', checked: true },
                        { label: 'Laporan Harian', desc: 'Kirim laporan ringkasan harian via email', checked: false },
                        { label: 'Pembayaran Jatuh Tempo', desc: 'Pengingat pembayaran yang akan jatuh tempo', checked: true },
                    ].map((item, i) => (
                        <div key={i} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '14px 0', borderBottom: i < 4 ? '1px solid var(--gray-100)' : 'none'
                        }}>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.label}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                            </div>
                            <label style={{ position: 'relative', width: 44, height: 24, cursor: 'pointer' }}>
                                <input type="checkbox" defaultChecked={item.checked} style={{
                                    position: 'absolute', opacity: 0, width: 0, height: 0
                                }} />
                                <span style={{
                                    position: 'absolute', inset: 0, borderRadius: 12,
                                    background: item.checked ? 'var(--primary-500)' : 'var(--gray-300)',
                                    transition: 'all 0.2s'
                                }}>
                                    <span style={{
                                        position: 'absolute', top: 2, left: item.checked ? 22 : 2,
                                        width: 20, height: 20, borderRadius: '50%', background: 'white',
                                        transition: 'all 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                    }} />
                                </span>
                            </label>
                        </div>
                    ))}
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Database size={18} /> Informasi Sistem
                        </h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {[
                            { label: 'Versi Aplikasi', value: 'v2.1.0' },
                            { label: 'Database', value: 'PostgreSQL 15.4' },
                            { label: 'Terakhir Backup', value: '12 Feb 2026, 06:00 WIB' },
                            { label: 'Kapasitas Storage', value: '2.4 GB / 10 GB' },
                            { label: 'Lisensi', value: 'Enterprise (aktif s/d 2027)' },
                        ].map((item, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{item.label}</span>
                                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.value}</span>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                        <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                            <Database size={16} /> Backup Data
                        </button>
                        <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                            <Shield size={16} /> Keamanan
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
