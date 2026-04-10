import { useState, useEffect } from 'react';
import {
    Plus, Search, Heart, Activity, Scale, TrendingUp, TrendingDown,
    Edit2, Trash2, X, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Info
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const BERAT_MIN_DEFAULT = 1.8;
const BERAT_MAX_DEFAULT = 1.9;

function getHealthStatus(rataRata, min, max) {
    if (rataRata === 0) return { label: '-', color: 'gray', icon: null };
    if (rataRata >= min && rataRata <= max) return { label: 'Sehat', color: 'green', icon: CheckCircle };
    if (rataRata > max) return { label: 'Overweight', color: 'amber', icon: AlertTriangle };
    return { label: 'Tidak Sehat', color: 'red', icon: AlertTriangle };
}

function getHealthBadge(status) {
    const map = {
        'Sehat': 'badge-green',
        'Tidak Sehat': 'badge-red',
        'Overweight': 'badge-amber',
    };
    return map[status] || 'badge-gray';
}

export default function KesehatanAyam() {
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [kesehatanData, setKesehatanData] = useState([]);
    const [kandangList, setKandangList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedKandang, setSelectedKandang] = useState('all');
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailData, setDetailData] = useState(null);

    // Month-Year navigation
    const now = new Date();
    const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
    const [selectedYear, setSelectedYear] = useState(now.getFullYear());

    const monthNames = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    const prevMonth = () => {
        if (selectedMonth === 0) {
            setSelectedMonth(11);
            setSelectedYear(y => y - 1);
        } else {
            setSelectedMonth(m => m - 1);
        }
    };

    const nextMonth = () => {
        if (selectedMonth === 11) {
            setSelectedMonth(0);
            setSelectedYear(y => y + 1);
        } else {
            setSelectedMonth(m => m + 1);
        }
    };

    useEffect(() => { fetchKandang(); }, []);
    useEffect(() => { fetchKesehatan(); }, [selectedMonth, selectedYear]);

    async function fetchKandang() {
        if (!supabase) return;
        try {
            const { data, error } = await supabase
                .from('kandang')
                .select('id, nama')
                .eq('is_active', true)
                .order('id', { ascending: true });
            if (error) throw error;
            setKandangList(data || []);
        } catch (error) {
            console.error('Error fetching kandang:', error.message);
        }
    }

    async function fetchKesehatan() {
        try {
            setLoading(true);
            if (!supabase) { setKesehatanData([]); return; }

            const monthStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
            const startDate = `${monthStr}-01`;
            const endDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
            const endDate = `${monthStr}-${String(endDay).padStart(2, '0')}`;

            const { data, error } = await supabase
                .from('kesehatan_ayam')
                .select('*, kandang:kandang_id(nama)')
                .gte('tanggal', startDate)
                .lte('tanggal', endDate)
                .order('tanggal', { ascending: false });

            if (error) throw error;
            setKesehatanData(data || []);
        } catch (error) {
            console.error('Error fetching kesehatan:', error.message);
        } finally {
            setLoading(false);
        }
    }

    // Form state
    const [formData, setFormData] = useState({
        kandang_id: '',
        tanggal: new Date().toISOString().split('T')[0],
        minggu_ke: 1,
        jumlah_ayam: '',
        total_berat: '',
        berat_standar_min: BERAT_MIN_DEFAULT,
        berat_standar_max: BERAT_MAX_DEFAULT,
        catatan: '',
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        try {
            if (!supabase) return;
            if (!formData.kandang_id || !formData.jumlah_ayam || !formData.total_berat) {
                alert('Mohon isi semua field yang diperlukan.');
                return;
            }

            const payload = {
                kandang_id: parseInt(formData.kandang_id),
                tanggal: formData.tanggal,
                minggu_ke: parseInt(formData.minggu_ke),
                jumlah_ayam: parseInt(formData.jumlah_ayam),
                total_berat: parseFloat(formData.total_berat),
                berat_standar_min: parseFloat(formData.berat_standar_min),
                berat_standar_max: parseFloat(formData.berat_standar_max),
                catatan: formData.catatan || null,
            };

            if (editingId) {
                const { error } = await supabase
                    .from('kesehatan_ayam')
                    .update(payload)
                    .eq('id', editingId);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('kesehatan_ayam')
                    .insert(payload);
                if (error) throw error;
            }

            setShowModal(false);
            setEditingId(null);
            resetForm();
            fetchKesehatan();
        } catch (error) {
            console.error('Error saving kesehatan:', error.message);
            alert('Gagal menyimpan data: ' + error.message);
        }
    };

    const resetForm = () => {
        setFormData({
            kandang_id: '',
            tanggal: new Date().toISOString().split('T')[0],
            minggu_ke: 1,
            jumlah_ayam: '',
            total_berat: '',
            berat_standar_min: BERAT_MIN_DEFAULT,
            berat_standar_max: BERAT_MAX_DEFAULT,
            catatan: '',
        });
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        setFormData({
            kandang_id: item.kandang_id,
            tanggal: item.tanggal,
            minggu_ke: item.minggu_ke,
            jumlah_ayam: item.jumlah_ayam,
            total_berat: item.total_berat,
            berat_standar_min: item.berat_standar_min || BERAT_MIN_DEFAULT,
            berat_standar_max: item.berat_standar_max || BERAT_MAX_DEFAULT,
            catatan: item.catatan || '',
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
        if (!supabase) return;
        try {
            const { error } = await supabase
                .from('kesehatan_ayam')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchKesehatan();
        } catch (error) {
            console.error('Error deleting:', error.message);
        }
    };

    const handleShowDetail = (item) => {
        setDetailData(item);
        setShowDetailModal(true);
    };

    // Filter data
    const filtered = kesehatanData.filter(item => {
        const namaKandang = item.kandang?.nama || '';
        const matchSearch =
            namaKandang.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.catatan || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchKandang = selectedKandang === 'all' || String(item.kandang_id) === selectedKandang;
        return matchSearch && matchKandang;
    });

    // Compute statistics
    const totalEntries = filtered.length;
    const totalAyamDitimbang = filtered.reduce((sum, r) => sum + (r.jumlah_ayam || 0), 0);

    const avgBeratAll = totalAyamDitimbang > 0
        ? filtered.reduce((sum, r) => sum + parseFloat(r.total_berat || 0), 0) / totalAyamDitimbang
        : 0;

    const healthyCount = filtered.filter(r => {
        const avg = r.jumlah_ayam > 0 ? parseFloat(r.total_berat) / r.jumlah_ayam : 0;
        return avg >= (r.berat_standar_min || BERAT_MIN_DEFAULT) && avg <= (r.berat_standar_max || BERAT_MAX_DEFAULT);
    }).length;

    const unhealthyCount = filtered.filter(r => {
        const avg = r.jumlah_ayam > 0 ? parseFloat(r.total_berat) / r.jumlah_ayam : 0;
        return avg > 0 && avg < (r.berat_standar_min || BERAT_MIN_DEFAULT);
    }).length;

    const healthPercentage = totalEntries > 0 ? ((healthyCount / totalEntries) * 100).toFixed(1) : '0';

    // Auto-calculate rata-rata in the form
    const formRataRata = formData.jumlah_ayam && formData.total_berat
        ? (parseFloat(formData.total_berat) / parseInt(formData.jumlah_ayam)).toFixed(3)
        : '0';

    const formHealthStatus = formRataRata > 0
        ? getHealthStatus(
            parseFloat(formRataRata),
            parseFloat(formData.berat_standar_min),
            parseFloat(formData.berat_standar_max)
        )
        : { label: '-', color: 'gray' };

    return (
        <div>
            <div className="page-header">
                <div className="page-header-row">
                    <div>
                        <h2>Kesehatan Ayam</h2>
                        <p>Monitor berat badan ayam secara berkala untuk mendeteksi kesehatan flock.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => {
                        setEditingId(null);
                        resetForm();
                        setShowModal(true);
                    }}>
                        <Plus size={16} /> Catat Penimbangan
                    </button>
                </div>
            </div>

            {/* Month Navigation */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
                background: 'white', padding: '10px 18px', borderRadius: 'var(--radius-md)',
                border: '1px solid var(--card-border)', width: 'fit-content'
            }}>
                <button className="btn btn-secondary btn-sm" onClick={prevMonth}>
                    <ChevronLeft size={16} />
                </button>
                <span style={{ fontWeight: 600, fontSize: '0.95rem', minWidth: 160, textAlign: 'center' }}>
                    {monthNames[selectedMonth]} {selectedYear}
                </span>
                <button className="btn btn-secondary btn-sm" onClick={nextMonth}>
                    <ChevronRight size={16} />
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card green">
                    <div className="stat-icon green"><Heart size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Tingkat Kesehatan</div>
                        <div className="stat-value">{healthPercentage}%</div>
                        <div className={`stat-change ${parseFloat(healthPercentage) >= 80 ? 'up' : 'down'}`}>
                            {parseFloat(healthPercentage) >= 80 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                            {parseFloat(healthPercentage) >= 80 ? 'Baik' : 'Perlu Perhatian'}
                        </div>
                    </div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-icon blue"><Scale size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Rata-Rata Berat</div>
                        <div className="stat-value">{avgBeratAll.toFixed(2)} kg</div>
                        <div className={`stat-change ${avgBeratAll >= BERAT_MIN_DEFAULT ? 'up' : 'down'}`}>
                            {avgBeratAll >= BERAT_MIN_DEFAULT ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                            Target: {BERAT_MIN_DEFAULT}-{BERAT_MAX_DEFAULT} kg
                        </div>
                    </div>
                </div>
                <div className="stat-card amber">
                    <div className="stat-icon amber"><Activity size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pencatatan Bulan Ini</div>
                        <div className="stat-value">{totalEntries}</div>
                        <div className="stat-change up">
                            <CheckCircle size={12} />
                            {totalAyamDitimbang.toLocaleString('id-ID')} ekor
                        </div>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red"><AlertTriangle size={22} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Tidak Sehat</div>
                        <div className="stat-value">{unhealthyCount}</div>
                        <div className={`stat-change ${unhealthyCount === 0 ? 'up' : 'down'}`}>
                            {unhealthyCount === 0 ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                            {unhealthyCount === 0 ? 'Semua sehat' : `dari ${totalEntries} pencatatan`}
                        </div>
                    </div>
                </div>
            </div>

            {/* Info Banner */}
            <div style={{
                background: 'linear-gradient(135deg, #eff6ff, #f0fdf4)',
                border: '1px solid #bfdbfe',
                borderRadius: 'var(--radius-md)',
                padding: '14px 20px',
                marginBottom: 20,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontSize: '0.85rem',
                color: 'var(--gray-700)',
            }}>
                <Info size={18} style={{ color: 'var(--blue-500)', flexShrink: 0 }} />
                <div>
                    <strong>Cara Kerja:</strong> Timbang total berat ayam per kandang, lalu bagi dengan jumlah ayam.
                    Jika rata-rata berat per ayam berada di bawah <strong>{BERAT_MIN_DEFAULT} kg</strong>, flock dianggap <strong style={{ color: 'var(--red-500)' }}>Tidak Sehat</strong>.
                    Rentang sehat: <strong style={{ color: 'var(--primary-600)' }}>{BERAT_MIN_DEFAULT} - {BERAT_MAX_DEFAULT} kg</strong> per ekor.
                </div>
            </div>

            {/* Table */}
            <div className="data-table-card">
                <div className="data-table-header">
                    <h3>Data Penimbangan</h3>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <select
                            value={selectedKandang}
                            onChange={(e) => setSelectedKandang(e.target.value)}
                            style={{ width: 160 }}
                        >
                            <option value="all">Semua Kandang</option>
                            {kandangList.map(k => (
                                <option key={k.id} value={String(k.id)}>{k.nama}</option>
                            ))}
                        </select>
                        <div style={{ position: 'relative' }}>
                            <Search size={15} style={{
                                position: 'absolute', left: 10, top: '50%',
                                transform: 'translateY(-50%)', color: 'var(--gray-400)'
                            }} />
                            <input
                                type="text"
                                placeholder="Cari..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ paddingLeft: 32, width: 180 }}
                            />
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-500)' }}>
                        <div className="kesehatan-loading-spinner" />
                        Memuat data...
                    </div>
                ) : filtered.length === 0 ? (
                    <div style={{
                        padding: 60, textAlign: 'center', color: 'var(--gray-400)',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12
                    }}>
                        <Scale size={40} style={{ opacity: 0.3 }} />
                        <div>
                            <div style={{ fontWeight: 600, color: 'var(--gray-500)', marginBottom: 4 }}>
                                Belum ada data penimbangan
                            </div>
                            <div style={{ fontSize: '0.82rem' }}>
                                Klik "Catat Penimbangan" untuk mulai mencatat berat ayam.
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Tanggal</th>
                                    <th>Kandang</th>
                                    <th>Minggu Ke</th>
                                    <th>Jumlah Ayam</th>
                                    <th>Total Berat (kg)</th>
                                    <th>Rata-Rata (kg)</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((item) => {
                                    const rataRata = item.jumlah_ayam > 0
                                        ? parseFloat(item.total_berat) / item.jumlah_ayam
                                        : 0;
                                    const status = getHealthStatus(
                                        rataRata,
                                        item.berat_standar_min || BERAT_MIN_DEFAULT,
                                        item.berat_standar_max || BERAT_MAX_DEFAULT
                                    );
                                    const StatusIcon = status.icon;

                                    return (
                                        <tr key={item.id}>
                                            <td style={{ fontWeight: 500 }}>
                                                {new Date(item.tanggal).toLocaleDateString('id-ID', {
                                                    day: 'numeric', month: 'short', year: 'numeric'
                                                })}
                                            </td>
                                            <td>
                                                <span style={{
                                                    background: 'var(--gray-100)',
                                                    padding: '3px 10px',
                                                    borderRadius: 6,
                                                    fontWeight: 600,
                                                    fontSize: '0.82rem'
                                                }}>
                                                    {item.kandang?.nama || '-'}
                                                </span>
                                            </td>
                                            <td>
                                                <span style={{
                                                    background: '#eff6ff',
                                                    color: 'var(--blue-500)',
                                                    padding: '3px 10px',
                                                    borderRadius: 6,
                                                    fontWeight: 600,
                                                    fontSize: '0.82rem'
                                                }}>
                                                    Minggu {item.minggu_ke}
                                                </span>
                                            </td>
                                            <td>{(item.jumlah_ayam || 0).toLocaleString('id-ID')} ekor</td>
                                            <td style={{ fontWeight: 600 }}>
                                                {parseFloat(item.total_berat || 0).toLocaleString('id-ID', {
                                                    minimumFractionDigits: 1, maximumFractionDigits: 2
                                                })} kg
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    {/* Progress bar visual */}
                                                    <div style={{
                                                        width: 50, height: 6, background: 'var(--gray-200)',
                                                        borderRadius: 3, overflow: 'hidden'
                                                    }}>
                                                        <div style={{
                                                            width: `${Math.min((rataRata / (BERAT_MAX_DEFAULT * 1.2)) * 100, 100)}%`,
                                                            height: '100%',
                                                            background: status.color === 'green'
                                                                ? 'var(--primary-500)'
                                                                : status.color === 'amber'
                                                                    ? 'var(--amber-500)'
                                                                    : status.color === 'red'
                                                                        ? 'var(--red-500)'
                                                                        : 'var(--gray-400)',
                                                            borderRadius: 3,
                                                            transition: 'width 0.3s ease'
                                                        }} />
                                                    </div>
                                                    <span style={{
                                                        fontWeight: 700,
                                                        fontSize: '0.9rem',
                                                        color: status.color === 'green'
                                                            ? 'var(--primary-600)'
                                                            : status.color === 'red'
                                                                ? 'var(--red-500)'
                                                                : 'var(--amber-500)'
                                                    }}>
                                                        {rataRata.toFixed(3)} kg
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge ${getHealthBadge(status.label)}`}
                                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                    {StatusIcon && <StatusIcon size={12} />}
                                                    {status.label}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', gap: 4 }}>
                                                    <button
                                                        className="btn btn-sm btn-secondary"
                                                        onClick={() => handleShowDetail(item)}
                                                        title="Detail"
                                                    >
                                                        <Info size={14} />
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-secondary"
                                                        onClick={() => handleEdit(item)}
                                                        title="Edit"
                                                    >
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-secondary"
                                                        style={{ color: 'var(--red-500)' }}
                                                        onClick={() => handleDelete(item.id)}
                                                        title="Hapus"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Summary Footer */}
                {filtered.length > 0 && (
                    <div style={{
                        padding: '14px 24px',
                        borderTop: '1px solid var(--gray-200)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.82rem',
                        color: 'var(--gray-500)',
                        flexWrap: 'wrap',
                        gap: 10,
                        background: 'var(--gray-50)'
                    }}>
                        <span>
                            Menampilkan <strong style={{ color: 'var(--gray-700)' }}>{filtered.length}</strong> data
                        </span>
                        <div style={{ display: 'flex', gap: 16 }}>
                            <span>
                                ✅ Sehat: <strong style={{ color: 'var(--primary-600)' }}>{healthyCount}</strong>
                            </span>
                            <span>
                                ⚠️ Overweight: <strong style={{ color: 'var(--amber-500)' }}>
                                    {filtered.filter(r => {
                                        const avg = r.jumlah_ayam > 0 ? parseFloat(r.total_berat) / r.jumlah_ayam : 0;
                                        return avg > (r.berat_standar_max || BERAT_MAX_DEFAULT);
                                    }).length}
                                </strong>
                            </span>
                            <span>
                                ❌ Tidak Sehat: <strong style={{ color: 'var(--red-500)' }}>{unhealthyCount}</strong>
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => { setShowModal(false); setEditingId(null); }}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 620 }}>
                        <div className="modal-header">
                            <h3>{editingId ? '✏️ Edit Penimbangan' : '⚖️ Catat Penimbangan Baru'}</h3>
                            <button onClick={() => { setShowModal(false); setEditingId(null); }}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Kandang *</label>
                                    <select
                                        name="kandang_id"
                                        value={formData.kandang_id}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Pilih Kandang</option>
                                        {kandangList.map(k => (
                                            <option key={k.id} value={k.id}>{k.nama}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Tanggal *</label>
                                    <input
                                        type="date"
                                        name="tanggal"
                                        value={formData.tanggal}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Minggu Ke *</label>
                                    <input
                                        type="number"
                                        name="minggu_ke"
                                        value={formData.minggu_ke}
                                        onChange={handleInputChange}
                                        min="1"
                                        placeholder="1, 2, 3..."
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Jumlah Ayam Ditimbang *</label>
                                    <input
                                        type="number"
                                        name="jumlah_ayam"
                                        value={formData.jumlah_ayam}
                                        onChange={handleInputChange}
                                        min="1"
                                        placeholder="Contoh: 10"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Total Berat Keseluruhan (kg) *</label>
                                <input
                                    type="number"
                                    name="total_berat"
                                    value={formData.total_berat}
                                    onChange={handleInputChange}
                                    step="0.01"
                                    min="0"
                                    placeholder="Contoh: 18.5"
                                />
                                <div style={{
                                    fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: 4
                                }}>
                                    Total berat semua ayam yang ditimbang dalam kg
                                </div>
                            </div>

                            {/* Live Calculation Preview */}
                            {formData.jumlah_ayam && formData.total_berat && (
                                <div style={{
                                    background: formHealthStatus.color === 'green'
                                        ? 'linear-gradient(135deg, #f0fdf4, #ecfdf5)'
                                        : formHealthStatus.color === 'red'
                                            ? 'linear-gradient(135deg, #fef2f2, #fff1f2)'
                                            : 'linear-gradient(135deg, #fffbeb, #fefce8)',
                                    border: `1px solid ${formHealthStatus.color === 'green'
                                        ? '#bbf7d0'
                                        : formHealthStatus.color === 'red'
                                            ? '#fecaca'
                                            : '#fde68a'}`,
                                    borderRadius: 'var(--radius-md)',
                                    padding: '16px 20px',
                                    marginBottom: 18,
                                    animation: 'fadeIn 0.3s ease'
                                }}>
                                    <div style={{
                                        fontSize: '0.78rem', fontWeight: 600,
                                        color: 'var(--gray-500)', marginBottom: 8,
                                        textTransform: 'uppercase', letterSpacing: '0.05em'
                                    }}>
                                        📊 Hasil Kalkulasi Otomatis
                                    </div>
                                    <div style={{
                                        display: 'flex', justifyContent: 'space-between',
                                        alignItems: 'center', flexWrap: 'wrap', gap: 10
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '0.82rem', color: 'var(--gray-600)' }}>
                                                Rata-rata per ekor
                                            </div>
                                            <div style={{
                                                fontSize: '1.4rem', fontWeight: 700,
                                                color: formHealthStatus.color === 'green'
                                                    ? 'var(--primary-700)'
                                                    : formHealthStatus.color === 'red'
                                                        ? 'var(--red-500)'
                                                        : 'var(--amber-500)'
                                            }}>
                                                {formRataRata} kg
                                            </div>
                                        </div>
                                        <div style={{
                                            display: 'flex', alignItems: 'center', gap: 6
                                        }}>
                                            {formHealthStatus.icon && (
                                                <formHealthStatus.icon size={18} style={{
                                                    color: formHealthStatus.color === 'green'
                                                        ? 'var(--primary-600)'
                                                        : formHealthStatus.color === 'red'
                                                            ? 'var(--red-500)'
                                                            : 'var(--amber-500)'
                                                }} />
                                            )}
                                            <span className={`badge ${getHealthBadge(formHealthStatus.label)}`}
                                                style={{ fontSize: '0.82rem', padding: '5px 14px' }}>
                                                {formHealthStatus.label}
                                            </span>
                                        </div>
                                    </div>
                                    <div style={{
                                        marginTop: 10, fontSize: '0.78rem', color: 'var(--gray-500)'
                                    }}>
                                        {parseFloat(formData.total_berat).toLocaleString('id-ID', {
                                            minimumFractionDigits: 1
                                        })} kg ÷ {parseInt(formData.jumlah_ayam)} ekor = <strong>{formRataRata} kg/ekor</strong>
                                        {' '}(standar: {formData.berat_standar_min}-{formData.berat_standar_max} kg)
                                    </div>
                                </div>
                            )}

                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Berat Standar Min (kg)</label>
                                    <input
                                        type="number"
                                        name="berat_standar_min"
                                        value={formData.berat_standar_min}
                                        onChange={handleInputChange}
                                        step="0.01"
                                        min="0"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Berat Standar Max (kg)</label>
                                    <input
                                        type="number"
                                        name="berat_standar_max"
                                        value={formData.berat_standar_max}
                                        onChange={handleInputChange}
                                        step="0.01"
                                        min="0"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Catatan</label>
                                <textarea
                                    name="catatan"
                                    value={formData.catatan}
                                    onChange={handleInputChange}
                                    rows={3}
                                    placeholder="Catatan kondisi/pengamatan ayam (opsional)..."
                                    style={{ resize: 'vertical' }}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => {
                                setShowModal(false);
                                setEditingId(null);
                            }}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSubmit}>
                                {editingId ? 'Update' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && detailData && (() => {
                const rataRata = detailData.jumlah_ayam > 0
                    ? parseFloat(detailData.total_berat) / detailData.jumlah_ayam
                    : 0;
                const status = getHealthStatus(
                    rataRata,
                    detailData.berat_standar_min || BERAT_MIN_DEFAULT,
                    detailData.berat_standar_max || BERAT_MAX_DEFAULT
                );
                const selisih = rataRata - (detailData.berat_standar_min || BERAT_MIN_DEFAULT);

                return (
                    <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
                        <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
                            <div className="modal-header">
                                <h3>📋 Detail Penimbangan</h3>
                                <button onClick={() => setShowDetailModal(false)}>
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="modal-body">
                                {/* Health Status Banner */}
                                <div style={{
                                    background: status.color === 'green'
                                        ? 'linear-gradient(135deg, #059669, #10b981)'
                                        : status.color === 'red'
                                            ? 'linear-gradient(135deg, #dc2626, #ef4444)'
                                            : 'linear-gradient(135deg, #d97706, #f59e0b)',
                                    borderRadius: 'var(--radius-md)',
                                    padding: '24px',
                                    marginBottom: 20,
                                    color: 'white',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '0.78rem', opacity: 0.85, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                        Status Kesehatan
                                    </div>
                                    <div style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: 4 }}>
                                        {status.label}
                                    </div>
                                    <div style={{ fontSize: '2rem', fontWeight: 800 }}>
                                        {rataRata.toFixed(3)} kg/ekor
                                    </div>
                                    <div style={{ fontSize: '0.82rem', opacity: 0.85, marginTop: 6 }}>
                                        {selisih >= 0
                                            ? `+${selisih.toFixed(3)} kg dari batas minimum`
                                            : `${selisih.toFixed(3)} kg dari batas minimum`
                                        }
                                    </div>
                                </div>

                                {/* Detail Grid */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                                    {[
                                        { label: 'Kandang', value: detailData.kandang?.nama || '-' },
                                        { label: 'Tanggal', value: new Date(detailData.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) },
                                        { label: 'Minggu Ke', value: detailData.minggu_ke },
                                        { label: 'Jumlah Ayam', value: `${(detailData.jumlah_ayam || 0).toLocaleString('id-ID')} ekor` },
                                        { label: 'Total Berat', value: `${parseFloat(detailData.total_berat || 0).toLocaleString('id-ID', { minimumFractionDigits: 1 })} kg` },
                                        { label: 'Standar', value: `${detailData.berat_standar_min || BERAT_MIN_DEFAULT} - ${detailData.berat_standar_max || BERAT_MAX_DEFAULT} kg` },
                                    ].map((item, idx) => (
                                        <div key={idx} style={{
                                            background: 'var(--gray-50)',
                                            padding: '12px 16px',
                                            borderRadius: 'var(--radius-sm)',
                                            border: '1px solid var(--gray-100)'
                                        }}>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>
                                                {item.label}
                                            </div>
                                            <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--gray-800)' }}>
                                                {item.value}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Calculation Breakdown */}
                                <div style={{
                                    marginTop: 16,
                                    background: '#f8fafc',
                                    padding: '14px 18px',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--gray-200)',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--gray-700)' }}>
                                        🧮 Rumus Kalkulasi
                                    </div>
                                    <div style={{ color: 'var(--gray-600)' }}>
                                        Total Berat ÷ Jumlah Ayam = Rata-rata
                                    </div>
                                    <div style={{ fontWeight: 600, marginTop: 4, color: 'var(--gray-800)' }}>
                                        {parseFloat(detailData.total_berat).toLocaleString('id-ID', { minimumFractionDigits: 1 })} kg
                                        {' ÷ '}
                                        {detailData.jumlah_ayam} ekor
                                        {' = '}
                                        <span style={{
                                            color: status.color === 'green'
                                                ? 'var(--primary-600)'
                                                : 'var(--red-500)'
                                        }}>
                                            {rataRata.toFixed(3)} kg/ekor
                                        </span>
                                    </div>
                                </div>

                                {/* Catatan */}
                                {detailData.catatan && (
                                    <div style={{
                                        marginTop: 14,
                                        padding: '12px 16px',
                                        background: '#fffbeb',
                                        border: '1px solid #fde68a',
                                        borderRadius: 'var(--radius-sm)',
                                        fontSize: '0.85rem',
                                        color: 'var(--gray-700)'
                                    }}>
                                        <strong>📝 Catatan:</strong> {detailData.catatan}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
