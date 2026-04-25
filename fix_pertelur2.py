import re

with open('src/pages/PerTelur.jsx', 'r') as f:
    code = f.read()

# Current Kandang Stats:
code = code.replace(
    """<div className="stat-card blue"><div className="stat-icon blue"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Fresh</div><div className="stat-value">{formatKg(kandangTotals.fresh)} kg</div></div></div>""",
    """<div className="stat-card blue"><div className="stat-icon blue"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Fresh</div><div className="stat-value">{formatKg(kandangTotals.fresh)} kg</div></div></div>\n                    <div className="stat-card purple"><div className="stat-icon purple"><Egg size={20} /></div><div className="stat-content"><div className="stat-label">Rusak</div><div className="stat-value">{formatKg(kandangTotals.rusak)} kg</div></div></div>"""
)
# Note: we need kandangTotals.rusak. Let's fix kandangTotals and allKandangTotals
code = code.replace(
    "const t = { putih: 0, krem: 0, bs: 0, fresh: 0, total: 0 };",
    "const t = { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0, total: 0 };"
)
code = code.replace(
    "t.fresh += parseFloat(e.fresh) || 0;",
    "t.fresh += parseFloat(e.fresh) || 0;\n            t.rusak += parseFloat(e.rusak) || 0;"
)
code = code.replace(
    "t.total = t.putih + t.krem + t.bs + t.fresh;",
    "t.total = t.putih + t.krem + t.bs + t.fresh + t.rusak;"
)

# Table 1: Data Telur Harian
code = code.replace(
    '<th style={{ background: \'#f5fff8\' }}>🟢 Fresh (kg)</th>',
    '<th style={{ background: \'#f5fff8\' }}>🟢 Fresh (kg)</th>\n                                <th style={{ background: \'#f5eacb\' }}>🟤 Rusak (kg)</th>'
)
code = code.replace(
    '<td style={{ background: \'#f5fff8\', fontWeight: 500 }}>{formatKg(entry.fresh)}</td>',
    '<td style={{ background: \'#f5fff8\', fontWeight: 500 }}>{formatKg(entry.fresh)}</td>\n                                            <td style={{ background: \'#f5eacb\', fontWeight: 500 }}>{formatKg(entry.rusak)}</td>'
)
code = code.replace(
    '<td style={{ background: \'#e8fce8\' }}>{formatKg(kandangTotals.fresh)}</td>',
    '<td style={{ background: \'#e8fce8\' }}>{formatKg(kandangTotals.fresh)}</td>\n                                    <td style={{ background: \'#f8efd0\' }}>{formatKg(kandangTotals.rusak)}</td>'
)
# rowTotal:
code = code.replace(
    "const rowTotal = (parseFloat(entry.putih) || 0) + (parseFloat(entry.krem) || 0) + (parseFloat(entry.bs) || 0) + (parseFloat(entry.fresh) || 0);",
    "const rowTotal = (parseFloat(entry.putih) || 0) + (parseFloat(entry.krem) || 0) + (parseFloat(entry.bs) || 0) + (parseFloat(entry.fresh) || 0) + (parseFloat(entry.rusak) || 0);"
)

# Table 2: Ringkasan Semua Kandang
code = code.replace(
    '<th>Kandang</th><th style={{ background: \'#f8f8f8\' }}>⚪ Kantong (kg)</th><th style={{ background: \'#fffbeb\' }}>🥚 Krem (kg)</th><th style={{ background: \'#fef2f2\' }}>🔴 BS (kg)</th><th style={{ background: \'#f0fdf4\' }}>🟢 Fresh (kg)</th><th>Total (kg)</th>',
    '<th>Kandang</th><th style={{ background: \'#f8f8f8\' }}>⚪ Kantong (kg)</th><th style={{ background: \'#fffbeb\' }}>🥚 Krem (kg)</th><th style={{ background: \'#fef2f2\' }}>🔴 BS (kg)</th><th style={{ background: \'#f0fdf4\' }}>🟢 Fresh (kg)</th><th style={{ background: \'#f5eacb\' }}>🟤 Rusak (kg)</th><th>Total (kg)</th>'
)
code = code.replace(
    'const kt = { putih: 0, krem: 0, bs: 0, fresh: 0 };',
    'const kt = { putih: 0, krem: 0, bs: 0, fresh: 0, rusak: 0 };'
)
code = code.replace(
    'kt.fresh += parseFloat(e.fresh) || 0; });',
    'kt.fresh += parseFloat(e.fresh) || 0; kt.rusak += parseFloat(e.rusak) || 0; });'
)
code = code.replace(
    'const kTotal = kt.putih + kt.krem + kt.bs + kt.fresh;',
    'const kTotal = kt.putih + kt.krem + kt.bs + kt.fresh + kt.rusak;'
)
code = code.replace(
    '<td style={{ background: \'#f5fff8\', fontWeight: 500 }}>{formatKg(kt.fresh)}</td>',
    '<td style={{ background: \'#f5fff8\', fontWeight: 500 }}>{formatKg(kt.fresh)}</td>\n                                        <td style={{ background: \'#f5eacb\', fontWeight: 500 }}>{formatKg(kt.rusak)}</td>'
)
code = code.replace(
    '<td style={{ background: \'#e8fce8\' }}>{formatKg(allKandangTotals.fresh)}</td>',
    '<td style={{ background: \'#e8fce8\' }}>{formatKg(allKandangTotals.fresh)}</td>\n                                <td style={{ background: \'#f8efd0\' }}>{formatKg(allKandangTotals.rusak)}</td>'
)


# label 'Putih' fix on stat-card
code = code.replace(
    '<div className="stat-label">Putih</div><div className="stat-value">{formatKg(kandangTotals.putih)} kg</div>',
    '<div className="stat-label">Kantong</div><div className="stat-value">{formatKg(kandangTotals.putih)} kg</div>'
)


with open('src/pages/PerTelur.jsx', 'w') as f:
    f.write(code)

print("Done PerTelur.jsx part 2.")
