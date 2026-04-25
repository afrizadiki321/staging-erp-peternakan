import re

with open('src/pages/PerTelur.jsx', 'r') as f:
    code = f.read()

# 1. emptyEntry
code = code.replace("tanggal: getTodayStr(), putih: '', krem: '', bs: '', freshAwal: 0", "tanggal: getTodayStr(), putih: '', krem: '', bs: '', rusak: '', freshAwal: 0")

# 2. addEntry
code = code.replace("const bs = parseFloat(entryForm.bs) || 0;", "const bs = parseFloat(entryForm.bs) || 0;\n        const rusak = parseFloat(entryForm.rusak) || 0;")
code = code.replace("const rusak = parseFloat(existing?.kg_rusak) || 0;\n", "")
code = code.replace("const freshSisa = Math.max(0, kgFreshAwal - putih - krem - bs);", "const freshSisa = Math.max(0, kgFreshAwal - putih - krem - bs - rusak);")

# 3. updateEntry
# Note: we already added `const rusak = parseFloat(...)` above since the lines were identical?
# Wait, let's explicitly inject `rusak` in updateEntry.
code = code.replace(
    "const bs = parseFloat(entryForm.bs) || 0;\n        const rusak = entry.rusak || 0; // Preserve existing rusak",
    "const bs = parseFloat(entryForm.bs) || 0;\n        const rusak = parseFloat(entryForm.rusak) || 0;"
)

# 4. updateEntry calculation
# wait we already did `const freshSisa = Math.max(0, kgFreshAwal - putih - krem - bs);` wait, are there two?
# Let's replace ALL `kgFreshAwal - putih - krem - bs)` with `kgFreshAwal - putih - krem - bs - rusak)`
code = code.replace("kgFreshAwal - putih - krem - bs)", "kgFreshAwal - putih - krem - bs - rusak)")

# modalFreshSisa
code = code.replace(
    "const bs = parseFloat(entryForm.bs) || 0;\n        const freshAwal = parseFloat(entryForm.freshAwal) || 0;",
    "const bs = parseFloat(entryForm.bs) || 0;\n        const rusak = parseFloat(entryForm.rusak) || 0;\n        const freshAwal = parseFloat(entryForm.freshAwal) || 0;"
)
code = code.replace("freshAwal - putih - krem - bs)", "freshAwal - putih - krem - bs - rusak)")

# modalTotalKg
code = code.replace(
    "return (parseFloat(entryForm.putih) || 0) + (parseFloat(entryForm.krem) || 0) + (parseFloat(entryForm.bs) || 0) + modalFreshSisa;",
    "return (parseFloat(entryForm.putih) || 0) + (parseFloat(entryForm.krem) || 0) + (parseFloat(entryForm.bs) || 0) + (parseFloat(entryForm.rusak) || 0) + modalFreshSisa;"
)

# fetchFreshAwal
code = code.replace(
    ".select('kg_fresh, kg_putih, kg_krem, kg_bs')",
    ".select('kg_fresh, kg_putih, kg_krem, kg_bs, kg_rusak')"
)
code = code.replace(
    "(parseFloat(data.kg_bs) || 0);",
    "(parseFloat(data.kg_bs) || 0) + (parseFloat(data.kg_rusak) || 0);"
)

# startEdit
code = code.replace(
    "(entry.bs || 0);",
    "(entry.bs || 0) + (entry.rusak || 0);"
)
code = code.replace(
    "bs: String(entry.bs || 0),",
    "bs: String(entry.bs || 0),\n            rusak: String(entry.rusak || 0),"
)

# table headers
code = code.replace("⚪ Putih (kg)", "⚪ Kantong (kg)")

# modals labels
code = code.replace("Telur Putih (kg)", "Telur Kantong (kg)")

# entryFormRevenue
code = code.replace(
    "((parseFloat(entryForm.bs) || 0) * entryFormPrice.bs) +",
    "((parseFloat(entryForm.bs) || 0) * entryFormPrice.bs) +\n            ((parseFloat(entryForm.rusak) || 0) * entryFormPrice.rusak) +"
)

# add input for rusak in modal
old_html = """                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>Telur BS (kg)</label>
                                    <input name="bs" value={entryForm.bs} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                                {/* Fresh otomatis — hanya preview */}
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></span>Fresh Sisa (otomatis)</label>
                                    <div style={{ padding: '8px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6, fontWeight: 700, color: '#15803d', fontSize: '0.95rem' }}>
                                        {formatKg(modalFreshSisa)} kg
                                        <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 400 }}>dihitung otomatis</div>
                                    </div>
                                </div>
                            </div>"""

new_html = """                            <div className="grid-2">
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>Telur BS (kg)</label>
                                    <input name="bs" value={entryForm.bs} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#8b5cf6' }}></span>Telur Rusak (kg)</label>
                                    <input name="rusak" value={entryForm.rusak} onChange={handleFormChange} type="number" min="0" step="0.1" placeholder="0.0" />
                                </div>
                            </div>
                            <div className="form-group" style={{marginTop: 8}}>
                                {/* Fresh otomatis — hanya preview */}
                                <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></span>Fresh Sisa (otomatis)</label>
                                <div style={{ padding: '8px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6, fontWeight: 700, color: '#15803d', fontSize: '0.95rem' }}>
                                    {formatKg(modalFreshSisa)} kg
                                    <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 400 }}>dihitung otomatis</div>
                                </div>
                            </div>"""

code = code.replace(old_html, new_html)

# Also update the modal summary
code = code.replace("Total (Putih + Krem + BS + Fresh Sisa)", "Total (Kantong + Krem + BS + Rusak + Fresh Sisa)")

# Also update the pricing table
code = code.replace(
    "<span>🔴 {formatCurrency(entryFormPrice.bs)}/kg</span>\n                                    <span>🟢 {formatCurrency(entryFormPrice.fresh)}/kg</span>",
    "<span>🔴 {formatCurrency(entryFormPrice.bs)}/kg</span>\n                                    <span>🟤 {formatCurrency(entryFormPrice.rusak)}/kg</span>\n                                    <span>🟢 {formatCurrency(entryFormPrice.fresh)}/kg</span>"
)


with open('src/pages/PerTelur.jsx', 'w') as f:
    f.write(code)

print("Done PerTelur.jsx.")
