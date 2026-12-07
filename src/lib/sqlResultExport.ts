// The SQL result exports of Ideal's result grid (ResultViewer exportSets), on the phone: the same
// formats and writers (shared/sqlExport.ts), one or many result sets in one go. React-free, checked
// by scripts/sql-export.check.ts.
import { type ExportSet, toCsv, toSqlScript, toTextTables, xlsxRows, type Translate } from '../shared/sqlExport.ts'
import { buildXlsx } from './xlsx.ts'
import type { ExportFile } from './exportFile.ts'

export type ExportFormat = 'csv' | 'sql' | 'xlsx' | 'text'

/** one result set as the bridge sends it (the desktop's SqlQueryResult, over JSON) */
export interface BridgeResultSet {
  columns: string[]
  rows: Record<string, unknown>[]
  colTypes?: Record<string, string>
  source?: { table?: string }
}

export const it: Translate = (key, vars) => {
  const text = IT[key] ?? key
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text
}
const IT: Record<string, string> = { '1 row': '1 riga', '{n} rows': '{n} righe' }

/** A bridge result set as the desktop grid holds it: JSON turned its dates into ISO strings, they become Dates again. */
export function toExportSet(set: BridgeResultSet, index: number): ExportSet {
  const colTypes = set.colTypes ?? {}
  const dateCols = set.columns.filter((col) => colTypes[col] === 'date')
  const rows = dateCols.length === 0 ? set.rows : set.rows.map((row) => {
    const copy = { ...row }
    for (const col of dateCols) {
      const value = copy[col]
      if (typeof value === 'string') {
        const date = new Date(value)
        if (!isNaN(date.getTime())) copy[col] = date
      }
    }
    return copy
  })
  return { title: `Risultato ${index + 1}`, table: set.source?.table, columns: set.columns, rows, colTypes }
}

/** The files of a file format (csv: one per result set), as the desktop names them. */
export function exportFiles(format: Exclude<ExportFormat, 'text'>, sets: ExportSet[]): ExportFile[] {
  const many = sets.length > 1
  if (format === 'csv') {
    return sets.map((set, i) => ({ name: many ? `query_results_${i + 1}.csv` : 'query_results.csv', data: toCsv(set.columns, set.rows), mime: 'text/csv' }))
  }
  if (format === 'sql') {
    const script = sets.map(set => `${many ? `-- ${set.title}\n` : ''}${toSqlScript(set)}`).join('\n\n')
    return [{ name: 'query_results.sql', data: script, mime: 'application/sql' }]
  }
  const sheets = sets.map(set => ({ name: set.table?.split('.').pop() || (many ? set.title : 'Results'), columns: set.columns, rows: xlsxRows(set) }))
  return [{ name: 'query_results.xlsx', data: buildXlsx(sheets), mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }]
}

/** The formatted text table (also Markdown) of the clipboard export. */
export function exportText(sets: ExportSet[]): string {
  return toTextTables(sets, it)
}
