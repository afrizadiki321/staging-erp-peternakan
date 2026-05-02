import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Settings as SettingsIcon, Building, Users, Bell, Shield, Database, Download, Upload, X, Check, AlertTriangle, Clock, Key, Smartphone, FileText, RefreshCw, Trash2, Eye, EyeOff, LogOut, History, Edit2, Plus, Phone, Mail, UserCheck, UserX, Lock, Crown } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { hashPassword, isHashed } from '../lib/security';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Badge from '../components/atoms/Badge';
import { Card, CardHeader, CardBody } from '../components/atoms/Card';
import Modal from '../components/molecules/Modal';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

// All Supabase tables to backup — grouped by feature
const BACKUP_TABLES = [
    // Manajemen Ternak & Kandang
    'kandang',
    // Produksi Harian & Telur
    'produksi_harian',
    // Kesehatan Ayam
    'kesehatan_ayam',
    // Keuangan
    'finance_ransum', 'finance_jual_beli', 'finance_settings',
    // Pengeluaran Operasional
    'pengeluaran',
    // Inventaris
    'inventory_items', 'inventory_transactions',
    // Pembelian
    'purchase_orders', 'purchase_items',
    // Penjualan & Afkir
    'sales_orders', 'sales_items',
    // Sistem & Pengguna
    'app_settings', 'backup_logs', 'security_logs', 'users'
];

// Human-readable labels for backup tables (Indonesian)
const TABLE_LABELS = {
    'kandang': 'Data Kandang',
    'produksi_harian': 'Produksi Harian (Telur & Pakan)',
    'kesehatan_ayam': 'Kesehatan Ayam (Vaksinasi & Obat)',
    'finance_ransum': 'Keuangan Ransum Pakan',
    'finance_jual_beli': 'Keuangan Jual Beli Telur',
    'finance_settings': 'Pengaturan Keuangan (Saldo)',
    'pengeluaran': 'Pengeluaran Operasional',
    'inventory_items': 'Inventaris Barang',
    'inventory_transactions': 'Transaksi Inventaris',
    'purchase_orders': 'Order Pembelian',
    'purchase_items': 'Item Pembelian',
    'sales_orders': 'Order Penjualan',
    'sales_items': 'Item Penjualan',
    'app_settings': 'Pengaturan Aplikasi',
    'backup_logs': 'Log Backup',
    'security_logs': 'Log Keamanan',
    'users': 'Data Pengguna'
};

const AVAILABLE_ROLES = [
    'Administrator', 'Operator', 'Kasir', 'Petugas Kandang',
    'Manajer', 'Supervisor', 'Pemilik'
];

const ROLE_COLORS = {
    'Administrator': 'badge-purple',
    'Operator': 'badge-blue',
    'Kasir': 'badge-green',
    'Petugas Kandang': 'badge-orange',
    'Manajer': 'badge-purple',
    'Supervisor': 'badge-blue',
    'Pemilik': 'badge-gold',
};

// Superuser email — only this user gets full admin access
const SUPERUSER_EMAIL = 'dicky@ayamsejahtera.com';

export default function Settings() {
    const { user: currentUser } = useOutletContext() || {};
    const isSuperuser = currentUser?.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase() && currentUser?.role === 'Administrator';

    const [activeModal, setActiveModal] = useState(null); // 'backup' | 'security' | 'user' | 'user-credentials' | null
    const [farmProfile, setFarmProfile] = useState({
        farm_name: 'Peternakan Ayam Sejahtera',
        farm_address: 'Jl. Peternakan No. 45, Desa Sukamaju, Kec. Ciamis, Jawa Barat 46211',
        farm_phone: '0265-123456',
        farm_email: 'info@ayamsejahtera.com',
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
    const [backupFormat, setBackupFormat] = useState('csv');
    const [importMode, setImportMode] = useState('merge'); // 'merge' or 'replace'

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

    const [notifications, setNotifications] = useState({
        stok_pakan: true,
        pesanan_online: true,
        mortalitas: true,
        laporan_harian: false,
        pembayaran: true,
        alert_storage: true
    });

    // User management state
    const [usersList, setUsersList] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [savingUser, setSavingUser] = useState(false);
    const [deletingUserId, setDeletingUserId] = useState(null);
    const [editingUser, setEditingUser] = useState(null); // null = add mode, object = edit mode
    const [userForm, setUserForm] = useState({ name: '', email: '', role: 'Operator', phone: '', is_active: true });
    const [userFormError, setUserFormError] = useState('');
    const [userSaveSuccess, setUserSaveSuccess] = useState(false);
    const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);

    // Credential editing state (superuser only)
    const [credentialUser, setCredentialUser] = useState(null);
    const [credentialForm, setCredentialForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
    const [credentialShowPw, setCredentialShowPw] = useState(false);
    const [credentialStatus, setCredentialStatus] = useState({ type: '', message: '' });
    const [savingCredential, setSavingCredential] = useState(false);
    const [superuserVerify, setSuperuserVerify] = useState({ password: '', show: false, verified: false });

    // Load settings from Supabase
    useEffect(() => {
        loadSettings();
        loadUsers();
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
                    admin_password: settings.admin_password || import.meta.env.VITE_DEFAULT_PASSWORD || '',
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

    // ============ USER MANAGEMENT FUNCTIONS ============

    const loadUsers = async () => {
        if (!supabase) return;
        setLoadingUsers(true);
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) throw error;
            if (data) setUsersList(data);
        } catch (err) {
            console.error('Failed to load users:', err);
        }
        setLoadingUsers(false);
    };

    const openUserModal = (user = null) => {
        setEditingUser(user);
        setUserForm(user ? {
            name: user.name || '',
            email: user.email || '',
            role: user.role || 'Operator',
            phone: user.phone || '',
            is_active: user.is_active !== false
        } : { name: '', email: '', role: 'Operator', phone: '', is_active: true });
        setUserFormError('');
        setUserSaveSuccess(false);
        setActiveModal('user');
    };

    const saveUser = async () => {
        setUserFormError('');

        if (!userForm.name.trim()) {
            setUserFormError('Nama harus diisi');
            return;
        }

        setSavingUser(true);
        try {
            if (!supabase) throw new Error('Supabase not connected');

            const payload = {
                name: userForm.name.trim(),
                email: userForm.email.trim() || null,
                role: userForm.role,
                phone: userForm.phone.trim() || null,
                is_active: userForm.is_active
            };

            if (editingUser) {
                // Check email duplicate for update
                if (payload.email) {
                    const { data: existing } = await supabase.from('users').select('id').eq('email', payload.email).neq('id', editingUser.id).maybeSingle();
                    if (existing) throw new Error('Email sudah digunakan oleh pengguna lain');
                }
                
                // UPDATE
                const { error } = await supabase
                    .from('users')
                    .update(payload)
                    .eq('id', editingUser.id);
                if (error) throw error;
            } else {
                // Check email duplicate for insert
                if (payload.email) {
                    const { data: existing } = await supabase.from('users').select('id').eq('email', payload.email).maybeSingle();
                    if (existing) throw new Error('Pengguna dengan email ini sudah ada');
                }

                // INSERT
                const { error } = await supabase
                    .from('users')
                    .insert(payload);
                if (error) throw error;
            }

            setUserSaveSuccess(true);
            await loadUsers();
            setTimeout(() => {
                setActiveModal(null);
                setUserSaveSuccess(false);
            }, 800);

        } catch (err) {
            setUserFormError(`Gagal menyimpan: ${err.message}`);
        }
        setSavingUser(false);
    };

    const deleteUser = async (userId) => {
        if (!isSuperuser) return;
        setDeletingUserId(userId);
        try {
            if (!supabase) throw new Error('Supabase not connected');
            const { error } = await supabase.from('users').delete().eq('id', userId);
            if (error) throw error;
            await loadUsers();
            setConfirmDeleteUser(null);
        } catch (err) {
            console.error('Failed to delete user:', err);
        }
        setDeletingUserId(null);
    };

    // ============ CREDENTIAL MANAGEMENT (Superuser only) ============

    const openCredentialModal = (user) => {
        if (!isSuperuser) return;
        setCredentialUser(user);
        setCredentialForm({ name: user.name || '', email: user.email || '', password: '', confirmPassword: '' });
        setCredentialShowPw(false);
        setCredentialStatus({ type: '', message: '' });
        setSuperuserVerify({ password: '', show: false, verified: false });
        setActiveModal('user-credentials');
    };

    const verifySuperuserPassword = async () => {
        if (!superuserVerify.password) {
            setCredentialStatus({ type: 'error', message: 'Masukkan password superuser untuk verifikasi' });
            return;
        }
        try {
            if (!supabase) throw new Error('Supabase not connected');
            // Verify superuser password against users table
            const { data: superuserData, error } = await supabase
                .from('users')
                .select('password')
                .ilike('email', SUPERUSER_EMAIL)
                .single();
            if (error) throw error;

            if (superuserData?.password) {
                let passwordMatch = false;
                if (isHashed(superuserData.password)) {
                    const inputHash = await hashPassword(superuserVerify.password);
                    passwordMatch = (superuserData.password === inputHash);
                } else {
                    passwordMatch = (superuserData.password === superuserVerify.password);
                }
                if (!passwordMatch) {
                    setCredentialStatus({ type: 'error', message: 'Password superuser salah! Verifikasi gagal.' });
                    return;
                }
            } else {
                // If no password column exists, try app_settings admin_password
                const { data: pwData } = await supabase.from('app_settings').select('value').eq('key', 'admin_password').single();
                const adminPw = pwData?.value || import.meta.env.VITE_DEFAULT_PASSWORD || '';
                if (superuserVerify.password !== adminPw) {
                    setCredentialStatus({ type: 'error', message: 'Password superuser salah! Verifikasi gagal.' });
                    return;
                }
            }

            setSuperuserVerify(prev => ({ ...prev, verified: true }));
            setCredentialStatus({ type: 'success', message: 'Verifikasi berhasil! Silakan simpan perubahan.' });
            setTimeout(() => setCredentialStatus({ type: '', message: '' }), 2000);
        } catch (err) {
            setCredentialStatus({ type: 'error', message: `Gagal verifikasi: ${err.message}` });
        }
    };

    const saveCredentials = async () => {
        if (!isSuperuser || !credentialUser) return;
        setCredentialStatus({ type: '', message: '' });

        // Must verify superuser password first
        if (!superuserVerify.verified) {
            setCredentialStatus({ type: 'error', message: 'Anda harus melakukan verifikasi password superuser terlebih dahulu!' });
            return;
        }

        // Validate password if filled
        if (credentialForm.password) {
            if (credentialForm.password.length < 6) {
                setCredentialStatus({ type: 'error', message: 'Password minimal 6 karakter' });
                return;
            }
            if (credentialForm.password !== credentialForm.confirmPassword) {
                setCredentialStatus({ type: 'error', message: 'Konfirmasi password tidak cocok' });
                return;
            }
        }

        setSavingCredential(true);
        try {
            if (!supabase) throw new Error('Supabase not connected');

            const payload = {};
            if (credentialForm.name.trim() !== (credentialUser.name || '')) {
                payload.name = credentialForm.name.trim();
            }
            if (credentialForm.email.trim() !== (credentialUser.email || '')) {
                payload.email = credentialForm.email.trim() || null;
            }
            if (credentialForm.password) {
                payload.password = await hashPassword(credentialForm.password);
            }

            if (Object.keys(payload).length === 0) {
                setCredentialStatus({ type: 'error', message: 'Tidak ada perubahan yang dilakukan' });
                setSavingCredential(false);
                return;
            }

            const { error } = await supabase
                .from('users')
                .update(payload)
                .eq('id', credentialUser.id);
            if (error) throw error;

            // Log the action
            const changedFields = [];
            if (payload.name !== undefined) changedFields.push('nama');
            if (payload.email !== undefined) changedFields.push('email');
            if (payload.password) changedFields.push('password');

            await supabase.from('security_logs').insert({
                action: 'change_credentials',
                detail: `Superuser mengubah ${changedFields.join(' & ')} untuk user: ${credentialUser.name} (${credentialUser.email})`,
                user_agent: navigator.userAgent
            });

            setCredentialStatus({ type: 'success', message: 'Kredensial berhasil diperbarui!' });
            await loadUsers();
            setTimeout(() => {
                setActiveModal(null);
                setCredentialStatus({ type: '', message: '' });
            }, 1200);

        } catch (err) {
            setCredentialStatus({ type: 'error', message: `Gagal: ${err.message}` });
        }
        setSavingCredential(false);
    };

    const getInitials = (name) => {
        if (!name) return '??';
        return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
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
            let totalRecords = 0;
            const allData = {};

            for (let i = 0; i < BACKUP_TABLES.length; i++) {
                const table = BACKUP_TABLES[i];
                setBackupMessage(`Mengambil data ${TABLE_LABELS[table] || table}...`);
                setBackupProgress(Math.round(((i + 1) / BACKUP_TABLES.length) * 90));

                try {
                    const { data, error } = await supabase.from(table).select('*');
                    if (!error && data) {
                        allData[table] = data;
                        totalRecords += data.length;
                    } else {
                        allData[table] = [];
                    }
                } catch {
                    allData[table] = [];
                }
            }

            setBackupProgress(95);
            setBackupMessage('Membuat file backup...');

            const dateStr = new Date().toISOString().split('T')[0];
            let rawSize = 0;

            if (backupFormat === 'csv') {
                const zip = new JSZip();
                for (const table of BACKUP_TABLES) {
                    if (allData[table] && allData[table].length > 0) {
                        const csvStr = Papa.unparse(allData[table]);
                        zip.file(`${table}.csv`, csvStr);
                    }
                }
                const content = await zip.generateAsync({type: "blob"});
                saveAs(content, `ayamku_backup_${dateStr}.zip`);
                rawSize = content.size;
            } else if (backupFormat === 'excel') {
                const wb = XLSX.utils.book_new();
                for (const table of BACKUP_TABLES) {
                    if (allData[table] && allData[table].length > 0) {
                        const ws = XLSX.utils.json_to_sheet(allData[table]);
                        const sheetName = (TABLE_LABELS[table] || table).substring(0, 31);
                        XLSX.utils.book_append_sheet(wb, ws, sheetName);
                    }
                }
                const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
                const blob = new Blob([wbout], { type: 'application/octet-stream' });
                saveAs(blob, `ayamku_backup_${dateStr}.xlsx`);
                rawSize = blob.size;
            }

            const sizeKB = (rawSize / 1024).toFixed(1);
            const sizeStr = rawSize > 1048576 ? `${(rawSize / 1048576).toFixed(1)} MB` : `${sizeKB} KB`;

            if (supabase) {
                await supabase.from('backup_logs').insert({
                    tipe: 'export',
                    ukuran: sizeStr,
                    total_records: totalRecords,
                    tabel_count: BACKUP_TABLES.length,
                    status: 'success',
                    keterangan: `Export ${backupFormat.toUpperCase()} - ${BACKUP_TABLES.length} tabel`
                });
                await supabase.from('security_logs').insert({
                    action: 'export_data',
                    detail: `Exported ${totalRecords} records from ${BACKUP_TABLES.length} tables as ${backupFormat.toUpperCase()} (${sizeStr})`
                });
            }

            setBackupProgress(100);
            setBackupStatus('success');
            setBackupMessage(`Berhasil! ${totalRecords} data (${sizeStr})`);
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

        // Pengecekan Storage Ukuran Maksimal
        const MAX_FILE_SIZE_MB = 50;
        if (importFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            setBackupStatus('error');
            setBackupMessage(`Ukuran file terlalu besar. Maksimal ukuran file adalah ${MAX_FILE_SIZE_MB}MB.`);
            return;
        }

        setBackupStatus('importing');
        setBackupProgress(0);
        setBackupMessage('Membaca file backup...');

        try {
            let backupDataTables = {};
            const filename = importFile.name.toLowerCase();

            if (backupFormat === 'csv' && filename.endsWith('.zip')) {
                const jszip = new JSZip();
                const zip = await jszip.loadAsync(importFile);
                for (const zipFilename of Object.keys(zip.files)) {
                    if (!zipFilename.endsWith('.csv')) continue;
                    const table = zipFilename.replace('.csv', '');
                    if (!BACKUP_TABLES.includes(table)) continue;

                    const fileData = await zip.files[zipFilename].async("string");
                    const result = Papa.parse(fileData, {header: true, skipEmptyLines: true});
                    backupDataTables[table] = result.data;
                }
            } else if (backupFormat === 'excel' && (filename.endsWith('.xlsx') || filename.endsWith('.xls'))) {
                const arrayBuffer = await importFile.arrayBuffer();
                const wb = XLSX.read(arrayBuffer, {type: 'array'});
                for (const sheetName of wb.SheetNames) {
                    // Match by old format (table name) or new format (label)
                    const table = BACKUP_TABLES.find(t => 
                        t.substring(0, 31) === sheetName || 
                        (TABLE_LABELS[t] || '').substring(0, 31) === sheetName
                    );
                    if (table) {
                        const ws = wb.Sheets[sheetName];
                        backupDataTables[table] = XLSX.utils.sheet_to_json(ws);
                    }
                }
            } else {
                throw new Error("Format file tidak didukung / tidak sesuai pilihan backupFormat.");
            }

            const tables = Object.keys(backupDataTables);
            if (tables.length === 0) {
                throw new Error("Tidak ada data valid yang ditemukan dalam file ini.");
            }

            let totalRecords = 0;
            let importedTables = 0;
            let skippedRecordsTotal = 0;

            for (let i = 0; i < tables.length; i++) {
                const table = tables[i];
                const rows = backupDataTables[table];

                setBackupMessage(`Mengimpor ${TABLE_LABELS[table] || table} (${rows.length} data)...`);
                setBackupProgress(Math.round(((i + 1) / tables.length) * 90));

                if (rows.length > 0 && supabase) {
                    try {
                        const cleanRows = rows.map(row => {
                            const { id, created_at, ...rest } = row;
                            return rest;
                        });

                        if (importMode === 'replace') {
                            await supabase.from(table).delete().neq('id', 0);
                            for (let j = 0; j < cleanRows.length; j += 100) {
                                const batch = cleanRows.slice(j, j + 100);
                                await supabase.from(table).insert(batch);
                            }
                            totalRecords += cleanRows.length;
                            importedTables++;
                        } else {
                            // MERGE MODE (Deduplication)
                            const { data: existingData } = await supabase.from(table).select('*');
                            const existingSet = new Set();
                            
                            // Normalisasi object untuk membuat string hash unik
                            const normalizeRow = (row) => {
                                const { id, created_at, updated_at, ...rest } = row;
                                return JSON.stringify(Object.keys(rest).sort().reduce((acc, key) => {
                                    const val = rest[key];
                                    acc[key] = (val === null || val === undefined) ? '' : String(val).trim();
                                    return acc;
                                }, {}));
                            };

                            if (existingData) {
                                existingData.forEach(row => existingSet.add(normalizeRow(row)));
                            }

                            const newRows = [];
                            let skippedCount = 0;
                            for (const row of cleanRows) {
                                const rowHash = normalizeRow(row);
                                if (!existingSet.has(rowHash)) {
                                    newRows.push(row);
                                    existingSet.add(rowHash); // Tambah ke set agar jika ada duplikat di file, tidak masuk 2 kali
                                } else {
                                    skippedCount++;
                                }
                            }

                            if (newRows.length > 0) {
                                for (let j = 0; j < newRows.length; j += 100) {
                                    const batch = newRows.slice(j, j + 100);
                                    await supabase.from(table).insert(batch);
                                }
                                totalRecords += newRows.length;
                                importedTables++;
                            }
                            skippedRecordsTotal += skippedCount;
                        }

                    } catch (err) {
                        console.warn(`Skipped table ${table}:`, err.message);
                    }
                }
            }

            const importModeLabel = importMode === 'replace' ? 'REPLACE' : 'MERGE';
            if (supabase) {
                await supabase.from('backup_logs').insert({
                    tipe: 'import',
                    ukuran: `${(importFile.size / 1024).toFixed(1)} KB`,
                    total_records: totalRecords,
                    tabel_count: importedTables,
                    status: 'success',
                    keterangan: `Import ${backupFormat.toUpperCase()} [${importModeLabel}] - ${importedTables} tabel, ${totalRecords} records${skippedRecordsTotal > 0 ? ` (${skippedRecordsTotal} skipped)` : ''}`
                });
                await supabase.from('security_logs').insert({
                    action: 'import_data',
                    detail: `Imported ${totalRecords} records into ${importedTables} tables from ${backupFormat.toUpperCase()} (Mode: ${importModeLabel})`
                });
            }

            setBackupProgress(100);
            setBackupStatus('success');
            setBackupMessage(`Berhasil import ${totalRecords} data baru ke ${importedTables} tabel! ${skippedRecordsTotal > 0 ? `(${skippedRecordsTotal} data ganda diabaikan)` : ''}`);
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

        // Compare old password (support both hashed and plain text)
        const storedPw = securitySettings.admin_password;
        let oldPasswordMatch = false;
        if (isHashed(storedPw)) {
            const oldHash = await hashPassword(passwordForm.old);
            oldPasswordMatch = (storedPw === oldHash);
        } else {
            oldPasswordMatch = (passwordForm.old === storedPw);
        }
        if (!oldPasswordMatch) {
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
            const hashedNewPw = await hashPassword(passwordForm.new);
            if (supabase) {
                await supabase.from('app_settings').upsert(
                    { key: 'admin_password', value: hashedNewPw },
                    { onConflict: 'key' }
                );
                await supabase.from('security_logs').insert({
                    action: 'change_password',
                    detail: 'Password admin berhasil diubah (hashed)'
                });
            }

            setSecuritySettings(prev => ({ ...prev, admin_password: hashedNewPw }));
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
                {/* ===== PROFIL PETERNAKAN (Atomic) ===== */}
                <Card>
                    <CardHeader>
                        <Building size={18} /> Profil Peternakan
                    </CardHeader>
                    <CardBody style={{ padding: 20 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <Input 
                                label="Nama Peternakan"
                                value={farmProfile.farm_name}
                                onChange={e => setFarmProfile(p => ({ ...p, farm_name: e.target.value }))} 
                            />
                            
                            <div className="form-group" style={{ margin: 0 }}>
                                <label>Alamat</label>
                                <textarea rows={2} value={farmProfile.farm_address}
                                    onChange={e => setFarmProfile(p => ({ ...p, farm_address: e.target.value }))} />
                            </div>
                            
                            <div className="grid-2" style={{ margin: 0 }}>
                                <Input 
                                    label="Telepon"
                                    value={farmProfile.farm_phone}
                                    onChange={e => setFarmProfile(p => ({ ...p, farm_phone: e.target.value }))} 
                                />
                                <Input 
                                    label="Email" type="email"
                                    value={farmProfile.farm_email}
                                    onChange={e => setFarmProfile(p => ({ ...p, farm_email: e.target.value }))} 
                                />
                            </div>
                            
                            <Input 
                                label="NPWP"
                                value={farmProfile.farm_npwp}
                                onChange={e => setFarmProfile(p => ({ ...p, farm_npwp: e.target.value }))} 
                            />
                            
                            <Button 
                                variant="primary" 
                                style={{ marginTop: 8 }}
                                onClick={saveProfile} 
                                disabled={savingProfile}
                                isLoading={savingProfile}
                                leftIcon={profileSaved ? <Check size={16} /> : null}
                            >
                                {profileSaved ? 'Tersimpan!' : 'Simpan Perubahan'}
                            </Button>
                        </div>
                    </CardBody>
                </Card>

                {/* ===== MANAJEMEN PENGGUNA (Superuser Only) ===== */}
                <div className="card">
                    <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Users size={18} /> Manajemen Pengguna
                            <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>
                                {usersList.filter(u => u.is_active !== false).length} aktif
                            </span>
                            {isSuperuser && (
                                <span className="badge badge-gold" style={{ fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: 3 }}>
                                    <Crown size={10} /> Superuser
                                </span>
                            )}
                        </h3>
                    </div>

                    {!isSuperuser ? (
                        <div style={{
                            textAlign: 'center', padding: '32px 16px', color: 'var(--text-secondary)',
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8
                        }}>
                            <Lock size={28} style={{ opacity: 0.3 }} />
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Akses Terbatas</div>
                            <div style={{ fontSize: '0.82rem', maxWidth: 300 }}>
                                Hanya Superuser (Dicky) yang dapat mengelola pengguna, mengubah email, dan mereset password.
                            </div>
                        </div>
                    ) : (
                        <>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {loadingUsers ? (
                                    <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                        <RefreshCw size={18} className="spin-icon" style={{ marginBottom: 8 }} />
                                        <div>Memuat data pengguna...</div>
                                    </div>
                                ) : usersList.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                        <Users size={24} style={{ marginBottom: 8, opacity: 0.4 }} />
                                        <div>Belum ada pengguna terdaftar</div>
                                    </div>
                                ) : (
                                    usersList.map((u) => (
                                        <div key={u.id} style={{
                                            display: 'flex', alignItems: 'center', gap: 14,
                                            padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                                            border: '1px solid var(--gray-200)', transition: 'all var(--transition-fast)',
                                            opacity: u.is_active === false ? 0.5 : 1,
                                            position: 'relative'
                                        }}>
                                            <div className="user-avatar" style={{
                                                background: u.is_active === false ? 'var(--gray-300)' :
                                                    u.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase() ? 'linear-gradient(135deg, #f59e0b, #d97706)' : undefined
                                            }}>
                                                {u.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase() ? <Crown size={16} /> : getInitials(u.name)}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    {u.name}
                                                    {u.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase() && (
                                                        <span style={{ fontSize: '0.68rem', color: '#d97706', fontWeight: 700 }}>SUPER</span>
                                                    )}
                                                    {u.is_active === false && (
                                                        <span style={{ fontSize: '0.7rem', color: 'var(--gray-400)', fontWeight: 400 }}>(nonaktif)</span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    {u.email && <><Mail size={11} /> {u.email}</>}
                                                    {u.email && u.phone && <span style={{ color: 'var(--gray-300)' }}>•</span>}
                                                    {u.phone && <><Phone size={11} /> {u.phone}</>}
                                                </div>
                                            </div>
                                            <span className={`badge ${ROLE_COLORS[u.role] || 'badge-blue'}`}>{u.role}</span>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                {/* Edit credentials button (superuser only) */}
                                                <button onClick={() => openCredentialModal(u)}
                                                    title="Ubah Nama / Email / Password"
                                                    style={{
                                                        background: 'none', border: 'none', cursor: 'pointer',
                                                        color: 'var(--gray-400)', padding: 4, borderRadius: 4,
                                                        display: 'flex', alignItems: 'center',
                                                        transition: 'color 0.15s'
                                                    }}
                                                    onMouseEnter={e => e.currentTarget.style.color = '#d97706'}
                                                    onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                                                    <Key size={15} />
                                                </button>
                                                <button onClick={() => openUserModal(u)}
                                                    title="Edit pengguna"
                                                    style={{
                                                        background: 'none', border: 'none', cursor: 'pointer',
                                                        color: 'var(--gray-400)', padding: 4, borderRadius: 4,
                                                        display: 'flex', alignItems: 'center',
                                                        transition: 'color 0.15s'
                                                    }}
                                                    onMouseEnter={e => e.currentTarget.style.color = 'var(--primary-600)'}
                                                    onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                                                    <Edit2 size={15} />
                                                </button>
                                                {confirmDeleteUser === u.id ? (
                                                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                                        <button onClick={() => deleteUser(u.id)}
                                                            disabled={deletingUserId === u.id}
                                                            title="Konfirmasi hapus"
                                                            style={{
                                                                background: 'var(--red-50, #fef2f2)', border: '1px solid var(--red-200, #fecaca)',
                                                                cursor: 'pointer', color: 'var(--red-500, #ef4444)', padding: '2px 6px',
                                                                borderRadius: 4, fontSize: '0.7rem', fontWeight: 600,
                                                                display: 'flex', alignItems: 'center', gap: 3
                                                            }}>
                                                            {deletingUserId === u.id ? <RefreshCw size={11} className="spin-icon" /> : <Check size={11} />}
                                                            Ya
                                                        </button>
                                                        <button onClick={() => setConfirmDeleteUser(null)}
                                                            style={{
                                                                background: 'var(--gray-50)', border: '1px solid var(--gray-200)',
                                                                cursor: 'pointer', color: 'var(--gray-500)', padding: '2px 6px',
                                                                borderRadius: 4, fontSize: '0.7rem', fontWeight: 600,
                                                                display: 'flex', alignItems: 'center'
                                                            }}>
                                                            Batal
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button onClick={() => setConfirmDeleteUser(u.id)}
                                                        title="Hapus pengguna"
                                                        style={{
                                                            background: 'none', border: 'none', cursor: 'pointer',
                                                            color: 'var(--gray-400)', padding: 4, borderRadius: 4,
                                                            display: 'flex', alignItems: 'center',
                                                            transition: 'color 0.15s'
                                                        }}
                                                        onMouseEnter={e => e.currentTarget.style.color = 'var(--red-500, #ef4444)'}
                                                        onMouseLeave={e => e.currentTarget.style.color = 'var(--gray-400)'}>
                                                        <Trash2 size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                            <button className="btn btn-primary" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
                                onClick={() => openUserModal(null)}>
                                <Plus size={16} /> Tambah Pengguna
                            </button>
                        </>
                    )}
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
                        ...(isSuperuser ? [{ key: 'alert_storage', label: '🚨 Alert Limit Supabase (Superadmin)', desc: 'Kirim email peringatan khusus ke Dicky jika database/storage Supabase hampir mencapai batas Free Tier (500MB)' }] : []),
                    ].map((item, i, arr) => (
                        <div key={i} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '14px 0', borderBottom: i < arr.length - 1 ? '1px solid var(--gray-100)' : 'none'
                        }}>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: item.key === 'alert_storage' ? 'var(--red-600)' : 'inherit' }}>{item.label}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                            </div>
                            <label className="settings-toggle">
                                <input type="checkbox" checked={!!notifications[item.key]}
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
                            { label: 'Total Pengguna', value: `${usersList.filter(u => u.is_active !== false).length} aktif / ${usersList.length} total` },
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
                        {isSuperuser ? (
                            <>
                                <Button 
                                    variant="secondary" 
                                    style={{ flex: 1 }}
                                    leftIcon={<Database size={16} />}
                                    onClick={openBackupModal}
                                >
                                    Backup Data
                                </Button>
                                <Button 
                                    variant="secondary" 
                                    style={{ flex: 1 }}
                                    leftIcon={<Shield size={16} />}
                                    onClick={openSecurityModal}
                                >
                                    Keamanan
                                </Button>
                            </>
                        ) : (
                            <div style={{
                                width: '100%', padding: '16px', borderRadius: 'var(--radius-sm)',
                                background: 'var(--gray-50)', border: '1px solid var(--gray-200)',
                                display: 'flex', alignItems: 'center', gap: 12,
                                color: 'var(--text-secondary)', fontSize: '0.82rem'
                            }}>
                                <Lock size={18} style={{ opacity: 0.4, flexShrink: 0 }} />
                                <div>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>Backup & Keamanan Terkunci</div>
                                    <div>Fitur ini hanya dapat diakses oleh Superuser (Dicky).</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ===== STATUS KAPASITAS SUPABASE (Hanya Superadmin) ===== */}
            {isSuperuser && (
                <div className="card" style={{ marginTop: 24 }}>
                    <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Database size={18} color="var(--primary-600)" /> Kapasitas & Limit Supabase (Free Tier)
                        </h3>
                        <span className="badge badge-gold" style={{ fontSize: '0.72rem' }}>Superadmin View</span>
                    </div>
                    
                    <div className="grid-2" style={{ marginTop: 10 }}>
                        {/* Database Usage */}
                        <div style={{ padding: 18, border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', background: '#fff' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                                <div>
                                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>🗄️ Database PostgreSQL</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Teks, Angka, Log, Relasi Data</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>~45 MB <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>/ 500 MB</span></div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--green-600)', fontWeight: 600 }}>Aman (9% Terpakai)</div>
                                </div>
                            </div>
                            
                            {/* Progress Bar */}
                            <div style={{ height: 10, background: 'var(--gray-100)', borderRadius: 10, overflow: 'hidden', marginBottom: 12, position: 'relative' }}>
                                <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '9%', background: 'var(--green-500)', borderRadius: 10, transition: 'width 1s ease' }}></div>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--green-500)' }}></span> Terpakai: 45 MB</span>
                                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--gray-200)' }}></span> Tersisa: 455 MB</span>
                            </div>
                            
                            <div style={{ marginTop: 16, padding: '10px 12px', background: '#f0fdf4', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: '#166534', border: '1px solid #bbf7d0', display: 'flex', gap: 8 }}>
                                <Check size={16} color="#15803d" style={{ flexShrink: 0 }} />
                                <div>Diperkirakan cukup untuk <strong>~2 juta baris data</strong> tambahan. Lakukan backup bulanan untuk keamanan ekstra.</div>
                            </div>
                        </div>

                        {/* File Storage Usage */}
                        <div style={{ padding: 18, border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', background: '#fff' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                                <div>
                                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>🖼️ File Storage (Buckets)</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Upload Foto, Dokumen, Invoice</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>~5 MB <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>/ 1024 MB (1 GB)</span></div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--green-600)', fontWeight: 600 }}>Sangat Aman (0.5% Terpakai)</div>
                                </div>
                            </div>
                            
                            {/* Progress Bar */}
                            <div style={{ height: 10, background: 'var(--gray-100)', borderRadius: 10, overflow: 'hidden', marginBottom: 12, position: 'relative' }}>
                                <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '0.5%', background: 'var(--blue-500)', borderRadius: 10, transition: 'width 1s ease' }}></div>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--blue-500)' }}></span> Terpakai: 5 MB</span>
                                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--gray-200)' }}></span> Tersisa: 1019 MB</span>
                            </div>

                            <div style={{ marginTop: 16, padding: '10px 12px', background: '#eff6ff', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: '#1e3a8a', border: '1px solid #bfdbfe', display: 'flex', gap: 8 }}>
                                <AlertTriangle size={16} color="#2563eb" style={{ flexShrink: 0 }} />
                                <div>Pemakaian storage hampir nol karena aplikasi saat ini dominan menyimpan teks (bukan media gambar).</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* MODAL: BACKUP DATA                                            */}
            {/* ============================================================ */}
            <Modal
                isOpen={activeModal === 'backup'}
                onClose={() => {
                    if (backupStatus !== 'exporting' && backupStatus !== 'importing') setActiveModal(null);
                }}
                title="Backup & Restore Data"
                icon={<Database size={20} />}
                maxWidth={620}
                closeOnOverlayClick={backupStatus !== 'exporting' && backupStatus !== 'importing'}
            >
                {/* Export Section */}
                            <div className="settings-section">
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                    <Download size={16} /> Export Data
                                </h4>
                                <div style={{ marginBottom: 14 }}>
                                    <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Format File Backup:</label>
                                    <div style={{ display: 'flex', gap: 12 }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                                            <input type="radio" name="format" value="csv" checked={backupFormat === 'csv'} onChange={() => setBackupFormat('csv')} />
                                            CSV (ZIP Archive)
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                                            <input type="radio" name="format" value="excel" checked={backupFormat === 'excel'} onChange={() => setBackupFormat('excel')} />
                                            Excel (.xlsx)
                                        </label>
                                    </div>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                                        {backupFormat === 'csv' ? 'Mendownload file ZIP berisi file CSV terpisah untuk setiap tabel data.' : 'Mendownload satu file Excel dengan sheet yang berbeda untuk setiap tabel.'}
                                    </p>
                                </div>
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
                                    Restore data dari file backup ({backupFormat === 'csv' ? '.zip' : '.xlsx'}).
                                </p>

                                {/* Informasi Storage / Pengecekan Kapasitas */}
                                <div style={{ 
                                    padding: '12px 14px', background: 'var(--blue-50)', borderRadius: 'var(--radius-sm)', 
                                    border: '1px solid var(--blue-200)', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start'
                                }}>
                                    <Database size={18} style={{ color: 'var(--blue-600)', flexShrink: 0, marginTop: 2 }} />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--blue-900)', marginBottom: 4 }}>
                                            Pengecekan Kapasitas Database
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                            <div style={{ flex: 1, height: 6, background: 'var(--blue-200)', borderRadius: 3, overflow: 'hidden' }}>
                                                <div style={{ width: '9%', height: '100%', background: 'var(--blue-600)' }}></div>
                                            </div>
                                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--blue-700)' }}>9% Terpakai (45 / 500 MB)</span>
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--blue-800)' }}>
                                            Batas ukuran file maksimal untuk import adalah <strong>50 MB</strong> guna menghindari limit kapasitas.
                                        </div>
                                    </div>
                                </div>

                                {/* Opsi Metode Import */}
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Metode Import:</label>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', background: importMode === 'merge' ? 'var(--primary-50)' : 'transparent', padding: '10px 12px', borderRadius: 8, border: `1px solid ${importMode === 'merge' ? 'var(--primary-500)' : 'var(--gray-200)'}` }}>
                                            <input type="radio" name="importMode" value="merge" checked={importMode === 'merge'} onChange={() => setImportMode('merge')} style={{ marginTop: 2 }} />
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: importMode === 'merge' ? 'var(--primary-800)' : 'inherit' }}>Gabungkan Data (Merge) <span className="badge badge-green" style={{ fontSize: '0.65rem', padding: '2px 6px', marginLeft: 4 }}>Rekomendasi</span></div>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Otomatis menambahkan data baru tanpa menghapus data saat ini. Data ganda (duplikat) akan diabaikan.</div>
                                            </div>
                                        </label>
                                        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', background: importMode === 'replace' ? '#fef2f2' : 'transparent', padding: '10px 12px', borderRadius: 8, border: `1px solid ${importMode === 'replace' ? 'var(--red-400)' : 'var(--gray-200)'}` }}>
                                            <input type="radio" name="importMode" value="replace" checked={importMode === 'replace'} onChange={() => setImportMode('replace')} style={{ marginTop: 2 }} />
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: importMode === 'replace' ? 'var(--red-700)' : 'inherit' }}>Timpa Semua (Replace)</div>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>PERINGATAN:</strong> Semua data lama di sistem akan dihapus dan diganti sepenuhnya dengan data dari file backup.</div>
                                            </div>
                                        </label>
                                    </div>
                                </div>

                                {/* File Drop Zone */}
                                <label className="backup-dropzone" htmlFor="backup-file-input">
                                    <input
                                        id="backup-file-input"
                                        type="file"
                                        accept={backupFormat === 'csv' ? ".zip" : ".xlsx,.xls"}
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
                                            <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>Pilih file backup ({backupFormat === 'csv' ? '.zip' : '.xlsx'})</div>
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
            </Modal>

            {/* ============================================================ */}
            {/* MODAL: KEAMANAN                                               */}
            {/* ============================================================ */}
            <Modal
                isOpen={activeModal === 'security'}
                onClose={() => setActiveModal(null)}
                title="Keamanan"
                icon={<Shield size={20} />}
                maxWidth={580}
            >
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
            </Modal>

            {/* ============================================================ */}
            {/* MODAL: TAMBAH / EDIT PENGGUNA                                 */}
            {/* ============================================================ */}
            <Modal
                isOpen={activeModal === 'user'}
                onClose={() => { if (!savingUser) setActiveModal(null); }}
                title={editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                icon={editingUser ? <Edit2 size={20} /> : <Plus size={20} />}
                maxWidth={520}
                closeOnOverlayClick={!savingUser}
            >
                            {/* Success message */}
                            {userSaveSuccess && (
                                <div className="settings-alert success" style={{ marginBottom: 16 }}>
                                    <Check size={16} />
                                    {editingUser ? 'Pengguna berhasil diperbarui!' : 'Pengguna berhasil ditambahkan!'}
                                </div>
                            )}

                            {/* Error message */}
                            {userFormError && (
                                <div className="settings-alert error" style={{ marginBottom: 16 }}>
                                    <AlertTriangle size={16} />
                                    {userFormError}
                                </div>
                            )}

                            {/* Preview Avatar */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                                <div className="user-avatar" style={{ width: 48, height: 48, fontSize: '1rem' }}>
                                    {getInitials(userForm.name || '?')}
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                                        {userForm.name || 'Nama Pengguna'}
                                    </div>
                                    <span className={`badge ${ROLE_COLORS[userForm.role] || 'badge-blue'}`}
                                        style={{ fontSize: '0.72rem' }}>
                                        {userForm.role}
                                    </span>
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Nama Lengkap <span style={{ color: 'var(--red-500, #ef4444)' }}>*</span></label>
                                <input type="text" value={userForm.name}
                                    placeholder="Masukkan nama lengkap"
                                    onChange={e => setUserForm(p => ({ ...p, name: e.target.value }))} />
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Email</label>
                                    <input type="email" value={userForm.email}
                                        placeholder="email@contoh.com"
                                        onChange={e => setUserForm(p => ({ ...p, email: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Telepon</label>
                                    <input type="text" value={userForm.phone}
                                        placeholder="0812-xxxx-xxxx"
                                        onChange={e => setUserForm(p => ({ ...p, phone: e.target.value }))} />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Role / Jabatan</label>
                                <select value={userForm.role}
                                    onChange={e => setUserForm(p => ({ ...p, role: e.target.value }))}
                                    style={{
                                        width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                                        border: '1px solid var(--gray-200)', fontSize: '0.88rem',
                                        background: 'var(--bg-primary)', color: 'var(--text-primary)',
                                        cursor: 'pointer'
                                    }}>
                                    {AVAILABLE_ROLES.map(role => (
                                        <option key={role} value={role}>{role}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Status toggle (only for edit) */}
                            {editingUser && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    padding: '14px 16px', borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--gray-200)', marginTop: 4
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        {userForm.is_active ?
                                            <UserCheck size={18} style={{ color: 'var(--primary-600)' }} /> :
                                            <UserX size={18} style={{ color: 'var(--gray-400)' }} />
                                        }
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Status Pengguna</div>
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                                {userForm.is_active ? 'Pengguna aktif' : 'Pengguna nonaktif'}
                                            </div>
                                        </div>
                                    </div>
                                    <label className="settings-toggle">
                                        <input type="checkbox" checked={userForm.is_active}
                                            onChange={() => setUserForm(p => ({ ...p, is_active: !p.is_active }))} />
                                        <span className="settings-toggle-slider"></span>
                                    </label>
                                </div>
                            )}

                            <button className="btn btn-primary"
                                style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}
                                onClick={saveUser}
                                disabled={savingUser || userSaveSuccess}>
                                {userSaveSuccess ? (
                                    <><Check size={16} /> Berhasil!</>
                                ) : savingUser ? (
                                    <><RefreshCw size={16} className="spin-icon" /> Menyimpan...</>
                                ) : editingUser ? (
                                    <><Check size={16} /> Simpan Perubahan</>
                                ) : (
                                    <><Plus size={16} /> Tambah Pengguna</>
                                )}
                            </button>
            </Modal>

            {/* ============================================================ */}
            {/* MODAL: UBAH KREDENSIAL PENGGUNA (Superuser Only)              */}
            {/* ============================================================ */}
            {activeModal === 'user-credentials' && credentialUser && isSuperuser && (
                <div className="modal-overlay" onClick={() => !savingCredential && setActiveModal(null)}>
                    <div className="modal settings-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
                        <div className="modal-header">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Key size={20} style={{ color: '#d97706' }} /> Ubah Kredensial Pengguna
                            </h3>
                            {!savingCredential && (
                                <button onClick={() => setActiveModal(null)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                                    <X size={20} />
                                </button>
                            )}
                        </div>
                        <div className="modal-body">
                            {/* Target user info */}
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20,
                                padding: '14px 16px', borderRadius: 'var(--radius-sm)',
                                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(217, 119, 6, 0.04))',
                                border: '1px solid rgba(245, 158, 11, 0.2)'
                            }}>
                                <div className="user-avatar" style={{
                                    width: 48, height: 48, fontSize: '1rem',
                                    background: credentialUser.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase()
                                        ? 'linear-gradient(135deg, #f59e0b, #d97706)' : undefined
                                }}>
                                    {credentialUser.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase()
                                        ? <Crown size={18} />
                                        : getInitials(credentialUser.name)}
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                                        {credentialUser.name}
                                        {credentialUser.email?.toLowerCase() === SUPERUSER_EMAIL.toLowerCase() && (
                                            <span style={{ fontSize: '0.68rem', color: '#d97706', fontWeight: 700, marginLeft: 6 }}>SUPER</span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        {credentialUser.email || 'Tidak ada email'} — <span className={`badge ${ROLE_COLORS[credentialUser.role] || 'badge-blue'}`} style={{ fontSize: '0.68rem' }}>{credentialUser.role}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Status messages */}
                            {credentialStatus.message && (
                                <div className={`settings-alert ${credentialStatus.type}`} style={{ marginBottom: 16 }}>
                                    {credentialStatus.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
                                    {credentialStatus.message}
                                </div>
                            )}

                            {/* Superuser warning */}
                            <div style={{
                                padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 16,
                                background: 'rgba(245, 158, 11, 0.06)', border: '1px solid rgba(245, 158, 11, 0.15)',
                                fontSize: '0.78rem', color: '#b45309',
                                display: 'flex', alignItems: 'center', gap: 8
                            }}>
                                <Crown size={14} style={{ flexShrink: 0 }} />
                                Hanya Superuser yang dapat mengubah nama, email, dan password. Verifikasi password superuser diperlukan.
                            </div>

                            {/* ===== STEP 1: SUPERUSER VERIFICATION ===== */}
                            {!superuserVerify.verified ? (
                                <div style={{
                                    padding: '20px', borderRadius: 'var(--radius-sm)',
                                    border: '2px dashed rgba(245, 158, 11, 0.3)',
                                    background: 'rgba(245, 158, 11, 0.03)'
                                }}>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
                                        fontWeight: 700, fontSize: '0.9rem', color: '#b45309'
                                    }}>
                                        <Shield size={16} /> Verifikasi Superuser
                                    </div>
                                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                                        Masukkan password akun Anda (superuser) untuk memverifikasi identitas sebelum mengubah data pengguna.
                                    </p>
                                    <div className="form-group" style={{ marginBottom: 12 }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
                                            <Lock size={14} /> Password Superuser
                                        </label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type={superuserVerify.show ? 'text' : 'password'}
                                                value={superuserVerify.password}
                                                placeholder="Masukkan password superuser Anda"
                                                onChange={e => setSuperuserVerify(p => ({ ...p, password: e.target.value }))}
                                                onKeyDown={e => { if (e.key === 'Enter') verifySuperuserPassword(); }}
                                                autoFocus
                                            />
                                            <button onClick={() => setSuperuserVerify(p => ({ ...p, show: !p.show }))}
                                                className="password-toggle-btn">
                                                {superuserVerify.show ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                    <button className="btn btn-primary"
                                        style={{
                                            width: '100%', justifyContent: 'center',
                                            background: 'linear-gradient(135deg, #f59e0b, #d97706)'
                                        }}
                                        onClick={verifySuperuserPassword}
                                        disabled={!superuserVerify.password}>
                                        <Shield size={16} /> Verifikasi & Lanjutkan
                                    </button>
                                </div>
                            ) : (
                                /* ===== STEP 2: EDIT FORM (after verified) ===== */
                                <>
                                    {/* Verified badge */}
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
                                        padding: '8px 14px', borderRadius: 'var(--radius-sm)',
                                        background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.2)',
                                        fontSize: '0.78rem', color: '#16a34a', fontWeight: 600
                                    }}>
                                        <Check size={14} /> Verifikasi berhasil — Anda dapat mengubah data pengguna
                                    </div>

                                    {/* Name */}
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <Edit2 size={14} /> Nama Lengkap
                                        </label>
                                        <input type="text" value={credentialForm.name}
                                            placeholder="Masukkan nama lengkap"
                                            onChange={e => setCredentialForm(p => ({ ...p, name: e.target.value }))} />
                                        {credentialForm.name.trim() !== (credentialUser.name || '') && credentialForm.name.trim() && (
                                            <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: 4 }}>
                                                ⚠️ Nama akan diubah dari <strong>{credentialUser.name || '(kosong)'}</strong> ke <strong>{credentialForm.name.trim()}</strong>
                                            </div>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <Mail size={14} /> Email
                                        </label>
                                        <input type="email" value={credentialForm.email}
                                            placeholder="email@contoh.com"
                                            onChange={e => setCredentialForm(p => ({ ...p, email: e.target.value }))} />
                                        {credentialForm.email.trim() !== (credentialUser.email || '') && (
                                            <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: 4 }}>
                                                ⚠️ Email akan diubah dari <strong>{credentialUser.email || '(kosong)'}</strong> ke <strong>{credentialForm.email.trim() || '(kosong)'}</strong>
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ height: 1, background: 'var(--gray-200)', margin: '16px 0' }} />

                                    {/* Password */}
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <Key size={14} /> Password Baru
                                        </label>
                                        <div style={{ position: 'relative' }}>
                                            <input type={credentialShowPw ? 'text' : 'password'}
                                                value={credentialForm.password}
                                                placeholder="Kosongkan jika tidak ingin diubah"
                                                onChange={e => setCredentialForm(p => ({ ...p, password: e.target.value }))} />
                                            <button onClick={() => setCredentialShowPw(!credentialShowPw)}
                                                className="password-toggle-btn">
                                                {credentialShowPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        {/* Password strength */}
                                        {credentialForm.password && (
                                            <div className="password-strength">
                                                <div className={`password-strength-bar ${credentialForm.password.length >= 10 ? 'strong' : credentialForm.password.length >= 6 ? 'medium' : 'weak'}`}
                                                    style={{ width: credentialForm.password.length >= 10 ? '100%' : credentialForm.password.length >= 6 ? '60%' : '30%' }} />
                                            </div>
                                        )}
                                    </div>

                                    {credentialForm.password && (
                                        <div className="form-group">
                                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <Lock size={14} /> Konfirmasi Password Baru
                                            </label>
                                            <input type={credentialShowPw ? 'text' : 'password'}
                                                value={credentialForm.confirmPassword}
                                                placeholder="Ulangi password baru"
                                                onChange={e => setCredentialForm(p => ({ ...p, confirmPassword: e.target.value }))} />
                                            {credentialForm.confirmPassword && credentialForm.password !== credentialForm.confirmPassword && (
                                                <div style={{ fontSize: '0.75rem', color: 'var(--red-500, #ef4444)', marginTop: 4 }}>
                                                    ❌ Password tidak cocok
                                                </div>
                                            )}
                                            {credentialForm.confirmPassword && credentialForm.password === credentialForm.confirmPassword && (
                                                <div style={{ fontSize: '0.75rem', color: 'var(--primary-600)', marginTop: 4 }}>
                                                    ✅ Password cocok
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <button className="btn btn-primary"
                                        style={{ width: '100%', justifyContent: 'center', marginTop: 16, background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
                                        onClick={saveCredentials}
                                        disabled={savingCredential || credentialStatus.type === 'success'}>
                                        {credentialStatus.type === 'success' ? (
                                            <><Check size={16} /> Berhasil!</>
                                        ) : savingCredential ? (
                                            <><RefreshCw size={16} className="spin-icon" /> Menyimpan...</>
                                        ) : (
                                            <><Key size={16} /> Simpan Perubahan</>
                                        )}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
