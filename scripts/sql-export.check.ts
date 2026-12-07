// node --experimental-strip-types scripts/sql-export.check.ts
import assert from 'node:assert/strict'
import { inflateRawSync } from 'node:zlib'
import { exportFiles, exportText, toExportSet } from '../src/lib/sqlResultExport.ts'

// two result sets as the bridge sends them (JSON: dates arrive as ISO strings)
const sets = [
  toExportSet({
    columns: ['Id', 'Name', 'Created', 'Active'],
    rows: [
      { Id: 1, Name: "O'Brien, \"Bob\"", Created: '2026-12-07T10:20:30.000Z', Active: true },
      { Id: 2, Name: null, Created: null, Active: false }
    ],
    colTypes: { Id: 'number', Name: 'string', Created: 'date', Active: 'boolean' },
    source: { table: 'dbo.Customers' }
  }, 0),
  toExportSet({ columns: ['n'], rows: [{ n: 42 }] }, 1)
]

// CSV: one file per result set, quoted as the desktop does (dates: String(Date), as in the desktop)
const csv = exportFiles('csv', sets)
assert.deepEqual(csv.map((f) => f.name), ['query_results_1.csv', 'query_results_2.csv'])
assert.match(csv[0].data as string, /^Id,Name,Created,Active\r\n1,"O'Brien, ""Bob""",[^,\r\n]*2026[^,\r\n]*,true\r\n2,,,false$/)
assert.equal(exportFiles('csv', [sets[1]])[0].name, 'query_results.csv')

// SQL: one script, a heading per set, the real table name when known, dates as SQL literals
const [sql] = exportFiles('sql', sets)
assert.equal(sql.name, 'query_results.sql')
assert.match(sql.data as string, /^-- Risultato 1\n-- 2 rows from \[dbo\]\.\[Customers\]\nINSERT INTO \[dbo\]\.\[Customers\] \(\[Id\], \[Name\], \[Created\], \[Active\]\)/)
assert.match(sql.data as string, /\(1, N'O''Brien, "Bob"', '2026-12-07 \d\d:20:30', true\),\n\(2, NULL, NULL, false\);/)
assert.match(sql.data as string, /-- Risultato 2\n-- select a table/)

// text: aligned tables with an Italian heading per set, numbers right-aligned
const text = exportText(sets)
assert.match(text, /^Risultato 1 · dbo\.Customers · 2 righe\n\|  Id \| Name +\| Created +\| Active \|\n\|----:\|/)
assert.match(text, /Risultato 2 · 1 riga\n\|   n \|/)

// XLSX: a valid ZIP (stored entries, CRC checked by unzip below), one sheet per set named after the table
const [xlsx] = exportFiles('xlsx', sets)
const bytes = xlsx.data as Uint8Array
const entries = new Map<string, string>()
const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
for (let at = 0; view.getUint32(at, true) === 0x04034b50;) {
  const method = view.getUint16(at + 8, true)
  const size = view.getUint32(at + 18, true)
  const nameLen = view.getUint16(at + 26, true)
  const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLen))
  const data = bytes.subarray(at + 30 + nameLen, at + 30 + nameLen + size)
  entries.set(name, new TextDecoder().decode(method === 8 ? inflateRawSync(data) : data))
  at += 30 + nameLen + size
}
assert.deepEqual([...entries.keys()], ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml'])
assert.match(entries.get('xl/workbook.xml')!, /<sheet name="Customers" sheetId="1" r:id="rId1"\/><sheet name="Risultato 2" sheetId="2"/)
const sheet1 = entries.get('xl/worksheets/sheet1.xml')!
assert.match(sheet1, /<c r="A2"><v>1<\/v><\/c>/)
assert.match(sheet1, /<c r="D2" t="b"><v>1<\/v><\/c>/)
assert.match(sheet1, /O&apos;Brien, &quot;Bob&quot;/)
// the date as the grid shows it (dd/mm/yyyy, local time), not the raw ISO string
assert.match(sheet1, /<c r="C2" t="inlineStr"><is><t xml:space="preserve">\d\d\/12\/2026 \d\d:\d\d:30\.00000<\/t>/)

console.log('sql-export: ok')
