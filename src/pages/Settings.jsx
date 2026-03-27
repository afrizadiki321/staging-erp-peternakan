import { useState, useEffect, useCallback } from 'react';
import { Settings as SettingsIcon, Building, Users, Bell, Shield, Database, Download, Upload, X, Check, AlertTriangle, Clock, Key, Smartphone, FileText, RefreshCw, Trash2, Eye, EyeOff, LogOut, History } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

// All Supabase tables to backup
const BACKUP_TABLES = [
    'flocks', 'kandang', 'produksi_harian', 'egg_entries', 'harga_telur',
    'finance_ransum', 'finance_jual_beli', 'finance_pengeluaran_lain', 'finance_settings',
    'inventory_items', 'inventory_transactions',
    'purchase_orders', 'purchase_items',
    'sales_orders', 'sales_items',
    'app_settings', 'backup_logs', 'security_logs'
];

export default function Settings() {
    const [activeModal, setActiveModal] = useState(null); // 'backup' | 'security' | null
    const [farmProfile, setFarmProfile] = useState({
        farm_name: 'Peternakan Ayam Sejahtera',
        farm_address: 'Jl. Peternakan No. 45, Desa Sukamaju, Kec. Ciamis, Jawa Barat 46211',
        farm_phone: '0265-123456',
        farm_email: 'info@ayamsejahtera.co.id',
        farm_npwp: '12.345.678.9-012.345'
    });
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileSaved, setProfileSaved] = useState(false);

    // Backup state
    const [backupProgress, setBackupProgress] = useState(0);
    const [backupStatus, setBackupStatus] = useState('idle'); // idle, exporting, importing, success, error
    const [backupMessage, setBackupMessage] = useState('');
    const [backupLogs, setBackupLogs] = useState([]);
    const [importFile, setImportFile] = useState(null);

    // Security state
    const [securitySettings, setSecuritySettings] = useState({
        admin_password: '',
        auto_logout_minutes: '0',
        two_factor_enabled: 'false'
    });
    const [passwordForm, setPasswordForm] = useState({ old: '', new: '', confirm: '' });
    const [showPasswords, setShowPasswords] = useState({ old: false, new: false, confirm: false });
    const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
    const [savingSecurity, setSavingSecurity] = useState(false);
    const [securityLogs, setSecurityLogs] = useState([]);

    // Notification toggles
    const [notifications, setNotifications] = useState({
        stok_pakan: true,
        pesanan_online: true,
        mortalitas: true,
        laporan_harian: false,
        pembayaran: true
    });

    // Load settings from Supabase
    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        if (!supabase) return;
        try {
            const { data } = await supabase.from('app_settings').select('*');
            if (data && data.length > 0) {
                const settings = {};
                data.forEach(row => { settings[row.key] = row.value; });

                setFarmProfile(prev => ({
                    farm_name: settings.farm_name || prev.farm_name,
                    farm_address: settings.farm_address || prev.farm_address,
                    farm_phone: settings.farm_phone || prev.farm_phone,
                    farm_email: settings.farm_email || prev.farm_email,
                    farm_npwp: settings.farm_npwp || prev.farm_npwp
                }));

                setSecuritySettings({
                    admin_password: settings.admin_password || 'admin123',
                    auto_logout_minutes: settings.auto_logout_minutes || '0',
                    two_factor_enabled: settings.two_factor_enabled || 'false'
                });

                // Load notification settings
                if (settings.notifications) {
                    try {
                        setNotifications(JSON.parse(settings.notifications));
                    } catch (e) { /* keep defaults */ }
                }
            }
        } catch (err) {
            console.error('Failed to load settings:', err);
        }
    };

    // Save farm profile
    const saveProfile = async () => {
        setSavingProfile(true);
        try {
            if (supabase) {
                for (const [key, value] of Object.entries(farmProfile)) {
                    await supabase.from('app_settings').upsert({ key, value }, { onConflict: 'key' });
                }
            }
            setProfileSaved(true);
            setTimeout(() => setProfileSaved(false), 3000);
        } catch (err) {
            console.error('Failed to save profile:', err);
        }
        setSavingProfile(false);
    };

    // Save notification settings
    const saveNotifications = async (newNotifs) => {
        setNotifications(newNotifs);
        if (supabase) {
            await supabase.from('app_settings').upsert(
                { key: 'notifications', value: JSON.stringify(newNotifs) },
                { onConflict: 'key' }
            );
        }
    };

    // ============ BACKUP FUNCTIONS ============

    const loadBackupLogs = async () => {
        if (!supabase) return;
        const { data } = await supabase.from('backup_logs').select('*').order('created_at', { ascending: false }).limit(10);
        if (data) setBackupLogs(data);
    };

    const exportData = async () => {
        setBackupStatus('exporting');
        setBackupProgress(0);
        setBackupMessage('Mempersiapkan export...');

        try {
            const backupData = {
                version: '2.1.0',
                app: 'AyamKu ERP',
                exported_at: new Date().toISOString(),
                tables: {}
            };

            let totalRecords = 0;

            for (let i = 0; i < BACKUP_TABLES.length; i++) {
                const table = BACKUP_TABLES[i];
                setBackupMessage(`Mengambil data ${table}...`);
                setBackupProgress(Math.round(((i + 1) / BACKUP_TABLES.length) * 90));

                try {
                    const { data, error } = await supabase.from(table).select('*');
                    if (!error && data) {
                        backupData.tables[table] = data;
                        totalRecords += data.length;
                    } else {
                        backupData.tables[table] = [];
                    }
                } catch {
                    backupData.tables[table] = [];
                }
            }

            setBackupProgress(95);
            setBackupMessage('Membuat file backup...');

            const jsonStr = JSON.stringify(backupData, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const dateStr = new Date().toISOString().split('T')[0];
            a.href = url;
            a.download = `ayamku_backup_${dateStr}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            // Format file size
            const sizeKB = (blob.size / 1024).toFixed(1);
            const sizeStr = blob.size > 1048576 ? `${(blob.size / 1048576).toFixed(1)} MB` : `${sizeKB} KB`;

            // Log to Supabase
            if (supabase) {
                await supabase.from('backup_logs').insert({
                    tipe: 'export',
                    ukuran: sizeStr,
                    total_records: totalRecords,
                    tabel_count: BACKUP_TABLES.length,
                    status: 'success',
                    keterangan: `Export ${BACKUP_TABLES.length} tabel, ${totalRecords} records`
                });
                await supabase.from('security_logs').insert({
                    action: 'export_data',
                    detail: `Exported ${totalRecords} records from ${BACKUP_TABLES.length} tables (${sizeStr})`
                });
            }

            setBackupProgress(100);
            setBackupStatus('success');
            setBackupMessage(`Berhasil! ${totalRecords} data dari ${BACKUP_TABLES.length} tabel (${sizeStr})`);
            loadBackupLogs();

        } catch (err) {
            setBackupStatus('error');
            setBackupMessage(`Gagal export: ${err.message}`);

            if (supabase) {
                await supabase.from('backup_logs').insert({
                    tipe: 'export', status: 'failed', keterangan: err.message
                });
            }
        }
    };

    const importData = async () => {
        if (!importFile) return;

        setBackupStatus('importing');
        setBackupProgress(0);
        setBackupMessage('Membaca file backup...');

        try {
            const text = await importFile.text();
            const backupData = JSON.parse(text);

            // Validate
            if (!backupData.app || !backupData.tables) {
                throw new Error('Format file backup tidak valid');
            }

            const tables = Object.keys(backupData.tables);
            let totalRecords = 0;
            let importedTables = 0;

            for (let i = 0; i < tables.length; i++) {
                const table = tables[i];
                const rows = backupData.tables[table];

                setBackupMessage(`Mengimpor ${table} (${rows.length} data)...`);
                setBackupProgress(Math.round(((i + 1) / tables.length) * 90));

                if (rows.length > 0 && supabase) {
                    try {
                        // Clean rows: remove id and created_at so Supabase generates them
                        const cleanRows = rows.map(row => {
                            const { id, created_at, ...rest } = row;
                            return rest;
                        });

                        // Delete existing data first, then insert
                        await supabase.from(table).delete().neq('id', 0);
                        
                        // Insert in batches of 100
                        for (let j = 0; j < cleanRows.length; j += 100) {
                            const batch = cleanRows.slice(j, j + 100);
                            await supabase.from(table).insert(batch);
                        }

                        totalRecords += rows.length;
                        importedTables++;
                    } catch (err) {
                        console.warn(`Skipped table ${table}:`, err.message);
                    }
                }
            }

            // Log
            if (supabase) {
                await supabase.from('backup_logs').insert({
                    tipe: 'import',
                    ukuran: `${(importFile.size / 1024).toFixed(1)} KB`,
                    total_records: totalRecords,
                    tabel_count: importedTables,
                    status: 'success',
                    keterangan: `Import ${importedTables} tabel, ${totalRecords} records dari ${backupData.exported_at || 'unknown'}`
                });
                await supabase.from('security_logs').insert({
                    action: 'import_data',
                    detail: `Imported ${totalRecords} records into ${importedTables} tables`
                });
            }

            setBackupProgress(100);
            setBackupStatus('success');
            setBackupMessage(`Berhasil import ${totalRecords} data ke ${importedTables} tabel!`);
            setImportFile(null);
            loadBackupLogs();

        } catch (err) {
            setBackupStatus('error');
            setBackupMessage(`Gagal import: ${err.message}`);
        }
    };

    // ============ SECURITY FUNCTIONS ============

    const loadSecurityLogs = async () => {
        if (!supabase) return;
        const { data } = await supabase.from('security_logs').select('*').order('created_at', { ascending: false }).limit(10);
        if (data) setSecurityLogs(data);
    };

    const changePassword = async () => {
        setPasswordStatus({ type: '', message: '' });

        if (!passwordForm.old || !passwordForm.new || !passwordForm.confirm) {
            setPasswordStatus({ type: 'error', message: 'Semua field harus diisi' });
            return;
        }

        if (passwordForm.old !== securitySettings.admin_password) {
            setPasswordStatus({ type: 'error', message: 'Password lama salah' });
            return;
        }

        if (passwordForm.new.length < 6) {
            setPasswordStatus({ type: 'error', message: 'Password baru minimal 6 karakter' });
            return;
        }

        if (passwordForm.new !== passwordForm.confirm) {
            setPasswordStatus({ type: 'error', message: 'Konfirmasi password tidak cocok' });
            return;
        }

        setSavingSecurity(true);
        try {
            if (supabase) {
                await supabase.from('app_settings').upsert(
                    { key: 'admin_password', value: passwordForm.new },
                    { onConflict: 'key' }
                );
                await supabase.from('security_logs').insert({
                    action: 'change_password',
                    detail: 'Password admin berhasil diubah'
                });
            }

            setSecuritySettings(prev => ({ ...prev, admin_password: passwordForm.new }));
            setPasswordForm({ old: '', new: '', confirm: '' });
            setPasswordStatus({ type: 'success', message: 'Password berhasil diubah!' });
            loadSecurityLogs();
        } catch (err) {
            setPasswordStatus({ type: 'error', message: `Gagal: ${err.message}` });
        }
        setSavingSecurity(false);
    };

    const saveAutoLogout = async (minutes) => {
        setSecuritySettings(prev => ({ ...prev, auto_logout_minutes: minutes }));
        if (supabase) {
            await supabase.from('app_settings').upsert(
                { key: 'auto_logout_minutes', value: minutes },
                { onConflict: 'key' }
            );
        }
    };

    const toggleTwoFactor = async () => {
        const newVal = securitySettings.two_factor_enabled === 'true' ? 'false' : 'true';
        setSecuritySettings(prev => ({ ...prev, two_factor_enabled: newVal }));
        if (supabase) {
            await supabase.from('app_settings').upsert(
                { key: 'two_factor_enabled', value: newVal },
                { onConflict: 'key' }
            );
        }
    };

    // Open modals
    const openBackupModal = () => {
        setActiveModal('backup');
        setBackupStatus('idle');
        setBackupProgress(0);
        setBackupMessage('');
        setImportFile(null);
        loadBackupLogs();
    };

    const openSecurityModal = () => {
        setActiveModal('security');
        setPasswordForm({ old: '', new: '', confirm: '' });
        setPasswordStatus({ type: '', message: '' });
        loadSecurityLogs();
    };

    // Format date
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const getActionLabel = (action) => {
        const map = {
            login: 'Login', logout: 'Logout', change_password: 'Ganti Password',
            export_data: 'Export Data', import_data: 'Import Data'
        };
        return map[action] || action;
    };

    return (
        <div>
            <div className="page-header">
                <h2>Pengaturan</h2>
                <p>Kelola profil peternakan dan konfigurasi sistem.</p>
            </div>

            <div className="grid-2">
                {/* ===== PROFIL PETERNAKAN ===== */}
                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Building size={18} /> Profil Peternakan
                        </h3>
                    </div>
                    <div className="form-group">
                        <label>Nama Peternakan</label>
                        <input type="text" value={farmProfile.farm_name}
                            onChange={e => setFarmProfile(p => ({ ...p, farm_name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                        <label>Alamat</label>
                        <textarea rows={2} value={farmProfile.farm_address}
                            onChange={e => setFarmProfile(p => ({ ...p, farm_address: e.target.value }))} />
                    </div>
                    <div className="grid-2">
                        <div className="form-group">
                            <label>Telepon</label>
                            <input type="text" value={farmProfile.farm_phone}
                                onChange={e => setFarmProfile(p => ({ ...p, farm_phone: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input type="email" value={farmProfile.farm_email}
                                onChange={e => setFarmProfile(p => ({ ...p, farm_email: e.target.value }))} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>NPWP</label>
                        <input type="text" value={farmProfile.farm_npwp}
                            onChange={e => setFarmProfile(p => ({ ...p, farm_npwp: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary" style={{ marginTop: 8 }}
                        onClick={saveProfile} disabled={savingProfile}>
                        {profileSaved ? <><Check size={16} /> Tersimpan!</> :
                            savingProfile ? <><RefreshCw size={16} className="spin-icon" /> Menyimpan...</> :
                                'Simpan Perubahan'}
                    </button>
                </div>

                {/* ===== MANAJEMEN PENGGUNA ===== */}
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

                {/* ===== NOTIFIKASI ===== */}
                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Bell size={18} /> Notifikasi
                        </h3>
                    </div>
                    {[
                        { key: 'stok_pakan', label: 'Stok Pakan Rendah', desc: 'Notifikasi saat stok pakan di bawah batas minimum' },
                        { key: 'pesanan_online', label: 'Pesanan Online Baru', desc: 'Notifikasi saat ada pesanan baru dari e-commerce' },
                        { key: 'mortalitas', label: 'Mortalitas Tinggi', desc: 'Alert saat tingkat mortalitas melebihi threshold' },
                        { key: 'laporan_harian', label: 'Laporan Harian', desc: 'Kirim laporan ringkasan harian via email' },
                        { key: 'pembayaran', label: 'Pembayaran Jatuh Tempo', desc: 'Pengingat pembayaran yang akan jatuh tempo' },
                    ].map((item, i) => (
                        <div key={i} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '14px 0', borderBottom: i < 4 ? '1px solid var(--gray-100)' : 'none'
                        }}>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.label}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                            </div>
                            <label className="settings-toggle">
                                <input type="checkbox" checked={notifications[item.key]}
                                    onChange={() => {
                                        const newNotifs = { ...notifications, [item.key]: !notifications[item.key] };
                                        saveNotifications(newNotifs);
                                    }} />
                                <span className="settings-toggle-slider"></span>
                            </label>
                        </div>
                    ))}
                </div>

                {/* ===== INFORMASI SISTEM ===== */}
                <div className="card">
                    <div className="card-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Database size={18} /> Informasi Sistem
                        </h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {[
                            { label: 'Versi Aplikasi', value: 'v2.1.0' },
                            { label: 'Database', value: 'Supabase (PostgreSQL)' },
                            { label: 'Terakhir Backup', value: backupLogs[0] ? formatDate(backupLogs[0].created_at) : 'Belum pernah' },
                            { label: 'Total Tabel', value: `${BACKUP_TABLES.length} tabel` },
                            { label: 'Lisensi', value: 'Enterprise (aktif s/d 2027)' },
                        ].map((item, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{item.label}</span>
                                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.value}</span>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                        <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}
                            onClick={openBackupModal}>
                            <Database size={16} /> Backup Data
                        </button>
                        <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}
                            onClick={openSecurityModal}>
                            <Shield size={16} /> Keamanan
                        </button>
                    </div>
                </div>
            </div>

            {/* ============================================================ */}
            {/* MODAL: BACKUP DATA                                            */}
            {/* ============================================================ */}
            {activeModal === 'backup' && (
                <div className="modal-overlay" onClick={() => backupStatus !== 'exporting' && backupStatus !== 'importing' && setActiveModal(null)}>
                    <div className="modal settings-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 620 }}>
                        <div className="modal-header">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Database size={20} /> Backup & Restore Data
                            </h3>
                            {backupStatus !== 'exporting' && backupStatus !== 'importing' && (
                                <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                                    <X size={20} />
                                </button>
                            )}
                        </div>
                        <div className="modal-body">
                            {/* Export Section */}
                            <div className="settings-section">
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                    <Download size={16} /> Export Data
                                </h4>
                                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                                    Download seluruh data dari {BACKUP_TABLES.length} tabel dalam format JSON.
                                </p>
                                <button className="btn btn-primary" onClick={exportData}
                                    disabled={backupStatus === 'exporting' || backupStatus === 'importing'}
                                    style={{ width: '100%', justifyContent: 'center' }}>
                                    {backupStatus === 'exporting' ? (
                                        <><RefreshCw size={16} className="spin-icon" /> Sedang Export...</>
                                    ) : (
                                        <><Download size={16} /> Export Semua Data</>
                                    )}
                                </button>
                            </div>

                            {/* Divider */}
                            <div style={{ height: 1, background: 'var(--gray-200)', margin: '20px 0' }} />

                            {/* Import Section */}
                            <div className="settings-section">
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                    <Upload size={16} /> Import Data
                                </h4>
                                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                                    Restore data dari file backup JSON yang sudah di-export sebelumnya.
                                </p>

                                {/* File Drop Zone */}
                                <label className="backup-dropzone" htmlFor="backup-file-input">
                                    <input
                                        id="backup-file-input"
                                        type="file"
                                        accept=".json"
                                        style={{ display: 'none' }}
                                        onChange={e => {
                                            if (e.target.files[0]) setImportFile(e.target.files[0]);
                                        }}
                                    />
                                    {importFile ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <FileText size={20} style={{ color: 'var(--primary-600)' }} />
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{importFile.name}</div>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                                    {(importFile.size / 1024).toFixed(1)} KB
                                                </div>
                                            </div>
                                            <button onClick={e => { e.preventDefault(); setImportFile(null); }}
                                                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div style={{ textAlign: 'center' }}>
                                            <Upload size={24} style={{ color: 'var(--gray-400)', marginBottom: 6 }} />
                                            <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>Pilih file backup (.json)</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Klik untuk memilih file</div>
                                        </div>
                                    )}
                                </label>

                                <button className="btn btn-primary" onClick={importData}
                                    disabled={!importFile || backupStatus === 'exporting' || backupStatus === 'importing'}
                                    style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}>
                                    {backupStatus === 'importing' ? (
                                        <><RefreshCw size={16} className="spin-icon" /> Sedang Import...</>
                                    ) : (
                                        <><Upload size={16} /> Import Data</>
                                    )}
                                </button>
                            </div>

                            {/* Progress Bar */}
                            {(backupStatus === 'exporting' || backupStatus === 'importing' || backupStatus === 'success' || backupStatus === 'error') && (
                                <div style={{ marginTop: 16 }}>
                                    <div className="backup-progress-bar">
                                        <div className={`backup-progress-fill ${backupStatus === 'error' ? 'error' : ''}`}
                                            style={{ width: `${backupProgress}%` }} />
                                    </div>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 8, marginTop: 8,
                                        fontSize: '0.82rem',
                                        color: backupStatus === 'error' ? 'var(--red-500)' :
                                            backupStatus === 'success' ? 'var(--primary-600)' : 'var(--text-secondary)'
                                    }}>
                                        {backupStatus === 'success' && <Check size={14} />}
                                        {backupStatus === 'error' && <AlertTriangle size={14} />}
                                        {(backupStatus === 'exporting' || backupStatus === 'importing') && <RefreshCw size={14} className="spin-icon" />}
                                        {backupMessage}
                                    </div>
                                </div>
                            )}

                            {/* Backup History */}
                            {backupLogs.length > 0 && (
                                <>
                                    <div style={{ height: 1, background: 'var(--gray-200)', margin: '20px 0' }} />
                                    <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                                        <History size={16} /> Riwayat Backup
                                    </h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                                        {backupLogs.map(log => (
                                            <div key={log.id} style={{
                                                display: 'flex', alignItems: 'center', gap: 10,
                                                padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                                                background: 'var(--gray-50)', fontSize: '0.82rem'
                                            }}>
                                                {log.tipe === 'export' ?
                                                    <Download size={14} style={{ color: 'var(--blue-500)' }} /> :
                                                    <Upload size={14} style={{ color: 'var(--primary-600)' }} />
                                                }
                                                <div style={{ flex: 1 }}>
                                                    <span style={{ fontWeight: 600 }}>{log.tipe === 'export' ? 'Export' : 'Import'}</span>
                                                    {' — '}{log.total_records} records ({log.ukuran || '-'})
                                                </div>
                                                <span className={`badge ${log.status === 'success' ? 'badge-green' : 'badge-red'}`}>
                                                    {log.status}
                                                </span>
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                                    {formatDate(log.created_at)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* MODAL: KEAMANAN                                               */}
            {/* ============================================================ */}
            {activeModal === 'security' && (
                <div className="modal-overlay" onClick={() => setActiveModal(null)}>
                    <div className="modal settings-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 580 }}>
                        <div className="modal-header">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Shield size={20} /> Keamanan
                            </h3>
                            <button onClick={() => setActiveModal(null)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            {/* Change Password */}
                            <div className="settings-section">
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                                    <Key size={16} /> Ganti Password
                                </h4>

                                {passwordStatus.message && (
                                    <div className={`settings-alert ${passwordStatus.type}`}>
                                        {passwordStatus.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
                                        {passwordStatus.message}
                                    </div>
                                )}

                                <div className="form-group">
                                    <label>Password Lama</label>
                                    <div style={{ position: 'relative' }}>
                                        <input type={showPasswords.old ? 'text' : 'password'}
                                            value={passwordForm.old}
                                            onChange={e => setPasswordForm(p => ({ ...p, old: e.target.value }))}
                                            placeholder="Masukkan password lama" />
                                        <button onClick={() => setShowPasswords(p => ({ ...p, old: !p.old }))}
                                            className="password-toggle-btn">
                                            {showPasswords.old ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Password Baru</label>
                                    <div style={{ position: 'relative' }}>
                                        <input type={showPasswords.new ? 'text' : 'password'}
                                            value={passwordForm.new}
                                            onChange={e => setPasswordForm(p => ({ ...p, new: e.target.value }))}
                                            placeholder="Minimal 6 karakter" />
                                        <button onClick={() => setShowPasswords(p => ({ ...p, new: !p.new }))}
                                            className="password-toggle-btn">
                                            {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                    {/* Password strength */}
                                    {passwordForm.new && (
                                        <div className="password-strength">
                                            <div className={`password-strength-bar ${passwordForm.new.length >= 10 ? 'strong' : passwordForm.new.length >= 6 ? 'medium' : 'weak'}`}
                                                style={{ width: passwordForm.new.length >= 10 ? '100%' : passwordForm.new.length >= 6 ? '60%' : '30%' }} />
                                        </div>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label>Konfirmasi Password Baru</label>
                                    <div style={{ position: 'relative' }}>
                                        <input type={showPasswords.confirm ? 'text' : 'password'}
                                            value={passwordForm.confirm}
                                            onChange={e => setPasswordForm(p => ({ ...p, confirm: e.target.value }))}
                                            placeholder="Ulangi password baru" />
                                        <button onClick={() => setShowPasswords(p => ({ ...p, confirm: !p.confirm }))}
                                            className="password-toggle-btn">
                                            {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                                <button className="btn btn-primary" onClick={changePassword}
                                    disabled={savingSecurity} style={{ width: '100%', justifyContent: 'center' }}>
                                    {savingSecurity ? <><RefreshCw size={16} className="spin-icon" /> Menyimpan...</> :
                                        <><Key size={16} /> Ubah Password</>}
                                </button>
                            </div>

                            <div style={{ height: 1, background: 'var(--gray-200)', margin: '20px 0' }} />

                            {/* Auto Logout */}
                            <div className="settings-section">
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                    <Clock size={16} /> Auto Logout
                                </h4>
                                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                                    Otomatis logout setelah tidak aktif dalam durasi tertentu.
                                </p>
                                <div className="auto-logout-options">
                                    {[
                                        { value: '15', label: '15 Menit' },
                                        { value: '30', label: '30 Menit' },
                                        { value: '60', label: '1 Jam' },
                                        { value: '0', label: 'Tidak Pernah' },
                                    ].map(opt => (
                                        <button key={opt.value}
                                            className={`auto-logout-btn ${securitySettings.auto_logout_minutes === opt.value ? 'active' : ''}`}
                                            onClick={() => saveAutoLogout(opt.value)}>
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div style={{ height: 1, background: 'var(--gray-200)', margin: '20px 0' }} />

                            {/* Two Factor */}
                            <div className="settings-section">
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <div>
                                        <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                            <Smartphone size={16} /> Two-Factor Authentication
                                        </h4>
                                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                            Verifikasi tambahan saat login untuk keamanan ekstra.
                                        </p>
                                    </div>
                                    <label className="settings-toggle">
                                        <input type="checkbox" checked={securitySettings.two_factor_enabled === 'true'}
                                            onChange={toggleTwoFactor} />
                                        <span className="settings-toggle-slider"></span>
                                    </label>
                                </div>
                            </div>

                            {/* Security Activity Log */}
                            {securityLogs.length > 0 && (
                                <>
                                    <div style={{ height: 1, background: 'var(--gray-200)', margin: '20px 0' }} />
                                    <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                                        <History size={16} /> Log Aktivitas Keamanan
                                    </h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 180, overflowY: 'auto' }}>
                                        {securityLogs.map(log => (
                                            <div key={log.id} style={{
                                                display: 'flex', alignItems: 'center', gap: 10,
                                                padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                                                background: 'var(--gray-50)', fontSize: '0.8rem'
                                            }}>
                                                <span className="badge badge-blue">{getActionLabel(log.action)}</span>
                                                <span style={{ flex: 1, color: 'var(--text-secondary)' }}>{log.detail || '-'}</span>
                                                <span style={{ fontSize: '0.72rem', color: 'var(--gray-400)', whiteSpace: 'nowrap' }}>
                                                    {formatDate(log.created_at)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
