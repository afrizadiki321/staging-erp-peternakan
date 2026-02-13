// ===== MOCK DATA FOR PETERNAKAN APP =====

export const dashboardStats = {
    totalAyam: 12500,
    produksiTelur: 10250,
    pendapatan: 45800000,
    stokPakan: 2400,
    mortalitas: 1.2,
    feedConversion: 2.1,
};

export const productionData = [
    { bulan: 'Jul', produksi: 8200, target: 9000 },
    { bulan: 'Agu', produksi: 8800, target: 9000 },
    { bulan: 'Sep', produksi: 9100, target: 9500 },
    { bulan: 'Okt', produksi: 9600, target: 9500 },
    { bulan: 'Nov', produksi: 10100, target: 10000 },
    { bulan: 'Des', produksi: 9800, target: 10000 },
    { bulan: 'Jan', produksi: 10250, target: 10500 },
];

export const revenueData = [
    { bulan: 'Jul', pendapatan: 32000000, pengeluaran: 22000000 },
    { bulan: 'Agu', pendapatan: 35000000, pengeluaran: 23000000 },
    { bulan: 'Sep', pendapatan: 38000000, pengeluaran: 24500000 },
    { bulan: 'Okt', pendapatan: 40000000, pengeluaran: 25000000 },
    { bulan: 'Nov', pendapatan: 43000000, pengeluaran: 26000000 },
    { bulan: 'Des', pendapatan: 42000000, pengeluaran: 27000000 },
    { bulan: 'Jan', pendapatan: 45800000, pengeluaran: 28000000 },
];

export const flocks = [
    { id: 1, kandang: 'Kandang A1', jumlah: 2500, umur: '32 minggu', strain: 'Hy-Line Brown', produksi: '88%', status: 'Aktif', mortalitas: '0.8%' },
    { id: 2, kandang: 'Kandang A2', jumlah: 2000, umur: '28 minggu', strain: 'Lohmann Brown', produksi: '92%', status: 'Aktif', mortalitas: '0.5%' },
    { id: 3, kandang: 'Kandang B1', jumlah: 3000, umur: '45 minggu', strain: 'ISA Brown', produksi: '78%', status: 'Aktif', mortalitas: '1.5%' },
    { id: 4, kandang: 'Kandang B2', jumlah: 2500, umur: '18 minggu', strain: 'Hy-Line Brown', produksi: '45%', status: 'Pullet', mortalitas: '0.3%' },
    { id: 5, kandang: 'Kandang C1', jumlah: 2500, umur: '65 minggu', strain: 'Lohmann Brown', produksi: '62%', status: 'Afkir', mortalitas: '2.1%' },
];

export const inventoryFeed = [
    { id: 1, nama: 'Pakan Starter', kode: 'PKS-001', stok: 500, satuan: 'kg', harga: 8500, minStok: 200, supplier: 'PT Pakan Jaya' },
    { id: 2, nama: 'Pakan Layer', kode: 'PKL-002', stok: 1200, satuan: 'kg', harga: 7800, minStok: 500, supplier: 'PT Pakan Jaya' },
    { id: 3, nama: 'Pakan Grower', kode: 'PKG-003', stok: 350, satuan: 'kg', harga: 8200, minStok: 300, supplier: 'CV Nutrisi Ternak' },
    { id: 4, nama: 'Konsentrat Premium', kode: 'KSP-004', stok: 180, satuan: 'kg', harga: 12000, minStok: 100, supplier: 'PT Pakan Jaya' },
    { id: 5, nama: 'Jagung Giling', kode: 'JGG-005', stok: 800, satuan: 'kg', harga: 5500, minStok: 400, supplier: 'UD Tani Makmur' },
];

export const inventoryMedicine = [
    { id: 1, nama: 'Vaksin ND', kode: 'VKN-001', stok: 50, satuan: 'dosis', harga: 450, minStok: 20, kadaluarsa: '2026-08-15' },
    { id: 2, nama: 'Vitamin E+Selenium', kode: 'VES-002', stok: 30, satuan: 'liter', harga: 85000, minStok: 10, kadaluarsa: '2026-12-01' },
    { id: 3, nama: 'Antibiotik Amoxicillin', kode: 'ABA-003', stok: 15, satuan: 'kg', harga: 120000, minStok: 5, kadaluarsa: '2026-06-20' },
    { id: 4, nama: 'Desinfektan', kode: 'DSF-004', stok: 100, satuan: 'liter', harga: 35000, minStok: 30, kadaluarsa: '2027-03-10' },
];

export const inventoryEggs = [
    { id: 1, grade: 'Grade A (Besar)', kode: 'TLA-001', stok: 2500, satuan: 'butir', hargaJual: 2200 },
    { id: 2, grade: 'Grade B (Sedang)', kode: 'TLB-002', stok: 3800, satuan: 'butir', hargaJual: 2000 },
    { id: 3, grade: 'Grade C (Kecil)', kode: 'TLC-003', stok: 1200, satuan: 'butir', hargaJual: 1800 },
    { id: 4, grade: 'Telur Retak', kode: 'TLR-004', stok: 450, satuan: 'butir', hargaJual: 1200 },
];

export const salesOrders = [
    { id: 'SO-2026-001', tanggal: '2026-02-10', pelanggan: 'Toko Budi Jaya', items: '500 butir Grade A', total: 1100000, status: 'Lunas', metode: 'Transfer' },
    { id: 'SO-2026-002', tanggal: '2026-02-10', pelanggan: 'RM Sederhana', items: '1000 butir Grade B', total: 2000000, status: 'Lunas', metode: 'Cash' },
    { id: 'SO-2026-003', tanggal: '2026-02-11', pelanggan: 'Pasar Induk Kramat', items: '2000 butir Grade A', total: 4400000, status: 'Pending', metode: 'Transfer' },
    { id: 'SO-2026-004', tanggal: '2026-02-11', pelanggan: 'CV Telur Nusantara', items: '3000 butir Mixed', total: 6000000, status: 'Dikirim', metode: 'Tempo 30hr' },
    { id: 'SO-2026-005', tanggal: '2026-02-12', pelanggan: 'Toko Makmur', items: '800 butir Grade B', total: 1600000, status: 'Pending', metode: 'Cash' },
];

export const purchaseOrders = [
    { id: 'PO-2026-001', tanggal: '2026-02-08', supplier: 'PT Pakan Jaya', items: '2000 kg Pakan Layer', total: 15600000, status: 'Diterima' },
    { id: 'PO-2026-002', tanggal: '2026-02-09', supplier: 'CV Nutrisi Ternak', items: '500 kg Konsentrat', total: 6000000, status: 'Diterima' },
    { id: 'PO-2026-003', tanggal: '2026-02-10', supplier: 'PT Medika Vet', items: '100 dosis Vaksin ND', total: 45000, status: 'Dikirim' },
    { id: 'PO-2026-004', tanggal: '2026-02-11', supplier: 'UD Tani Makmur', items: '1000 kg Jagung Giling', total: 5500000, status: 'Pending' },
];

export const journalEntries = [
    { id: 'JE-001', tanggal: '2026-02-12', deskripsi: 'Penjualan Telur Grade A', debit: 'Kas', kredit: 'Pendapatan Penjualan', jumlah: 4400000 },
    { id: 'JE-002', tanggal: '2026-02-11', deskripsi: 'Pembelian Pakan Layer', debit: 'Persediaan Pakan', kredit: 'Kas', jumlah: 15600000 },
    { id: 'JE-003', tanggal: '2026-02-10', deskripsi: 'Gaji Karyawan Bulan Januari', debit: 'Beban Gaji', kredit: 'Kas', jumlah: 8500000 },
    { id: 'JE-004', tanggal: '2026-02-09', deskripsi: 'Biaya Listrik & Air', debit: 'Beban Utilitas', kredit: 'Kas', jumlah: 2300000 },
    { id: 'JE-005', tanggal: '2026-02-08', deskripsi: 'Pembelian Vaksin', debit: 'Persediaan Obat', kredit: 'Kas', jumlah: 45000 },
];

export const ecommerceProducts = [
    { id: 1, nama: 'Telur Ayam Grade A (1 Tray)', emoji: '🥚', deskripsi: 'Telur ayam segar grade A, ukuran besar 60-65g. 1 tray isi 30 butir.', harga: 66000, satuan: 'tray', stok: 85, rating: 4.8, terjual: 1250 },
    { id: 2, nama: 'Telur Ayam Grade B (1 Tray)', emoji: '🥚', deskripsi: 'Telur ayam segar grade B, ukuran sedang 55-60g. 1 tray isi 30 butir.', harga: 60000, satuan: 'tray', stok: 120, rating: 4.7, terjual: 980 },
    { id: 3, nama: 'Telur Ayam Omega-3 (10 butir)', emoji: '✨', deskripsi: 'Telur premium diperkaya Omega-3 dan DHA. Kemasan premium 10 butir.', harga: 38000, satuan: 'pack', stok: 45, rating: 4.9, terjual: 520 },
    { id: 4, nama: 'Paket Hemat 5 Tray', emoji: '📦', deskripsi: 'Paket hemat 5 tray telur Grade A. Cocok untuk usaha dan restoran.', harga: 310000, satuan: 'paket', stok: 30, rating: 4.8, terjual: 340 },
    { id: 5, nama: 'Ayam Afkir Hidup', emoji: '🐔', deskripsi: 'Ayam petelur afkir hidup, berat rata-rata 1.8-2.2 kg per ekor.', harga: 45000, satuan: 'ekor', stok: 200, rating: 4.5, terjual: 890 },
    { id: 6, nama: 'Pupuk Kandang Ayam (25kg)', emoji: '🌱', deskripsi: 'Pupuk organik dari kotoran ayam, sudah difermentasi. Kemasan 25kg.', harga: 25000, satuan: 'karung', stok: 150, rating: 4.6, terjual: 670 },
];

export const ecommerceOrders = [
    { id: 'EC-2026-001', tanggal: '2026-02-12', pelanggan: 'Ahmad Setiawan', items: '3x Telur Grade A', total: 198000, status: 'Diproses', alamat: 'Jl. Merdeka 45, Bandung' },
    { id: 'EC-2026-002', tanggal: '2026-02-12', pelanggan: 'Siti Nurhaliza', items: '2x Telur Omega-3', total: 76000, status: 'Dikirim', alamat: 'Jl. Gatot Subroto 12, Jakarta' },
    { id: 'EC-2026-003', tanggal: '2026-02-11', pelanggan: 'Budi Prasetyo', items: '1x Paket Hemat 5 Tray', total: 310000, status: 'Selesai', alamat: 'Jl. Ahmad Yani 88, Surabaya' },
    { id: 'EC-2026-004', tanggal: '2026-02-11', pelanggan: 'Dewi Kartini', items: '10x Ayam Afkir', total: 450000, status: 'Selesai', alamat: 'Jl. Sudirman 22, Semarang' },
    { id: 'EC-2026-005', tanggal: '2026-02-10', pelanggan: 'Rudi Hermawan', items: '5x Pupuk Kandang', total: 125000, status: 'Dibatalkan', alamat: 'Jl. Diponegoro 5, Yogyakarta' },
];

export const recentTransactions = [
    { id: 1, deskripsi: 'Penjualan Telur - Toko Budi Jaya', jumlah: 1100000, tipe: 'masuk', tanggal: '2026-02-12' },
    { id: 2, deskripsi: 'Pembelian Pakan Layer', jumlah: 15600000, tipe: 'keluar', tanggal: '2026-02-11' },
    { id: 3, deskripsi: 'Penjualan Online - Ahmad Setiawan', jumlah: 198000, tipe: 'masuk', tanggal: '2026-02-12' },
    { id: 4, deskripsi: 'Gaji Karyawan Januari', jumlah: 8500000, tipe: 'keluar', tanggal: '2026-02-10' },
    { id: 5, deskripsi: 'Penjualan Telur - RM Sederhana', jumlah: 2000000, tipe: 'masuk', tanggal: '2026-02-10' },
];

export const formatCurrency = (num) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
};

export const formatNumber = (num) => {
    return new Intl.NumberFormat('id-ID').format(num);
};
