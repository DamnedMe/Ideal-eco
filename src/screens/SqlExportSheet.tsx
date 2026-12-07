import { useState } from 'react'
import { Check, ClipboardCopy, FileCode2, FileSpreadsheet, Loader2, Table2, X } from 'lucide-react'
import { copyText, shareFiles } from '../lib/exportFile'
import { exportFiles, exportText, toExportSet, type BridgeResultSet, type ExportFormat } from '../lib/sqlResultExport'

interface Props {
  results: BridgeResultSet[]
  /** rows per result set the phone received, when the bridge cut them */
  truncatedAt?: number
  onClose: () => void
}

/**
 * The export menu of Ideal's result grid as a bottom sheet: CSV, SQL INSERT, Excel and the formatted
 * text to the clipboard, for one result set or the chosen ones. Files go to the share sheet.
 */
export function SqlExportSheet({ results, truncatedAt, onClose }: Props) {
  // sets without columns (rows affected only) have nothing to export
  const exportable = results.flatMap((set, index) => (set.columns.length > 0 ? [{ set, index }] : []))
  const [unchosen, setUnchosen] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const chosen = exportable.filter(({ index }) => !unchosen.has(index))
  const many = chosen.length > 1

  const toggle = (index: number) => {
    setUnchosen((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const run = async (format: ExportFormat) => {
    if (busy || chosen.length === 0) return
    const sets = chosen.map(({ set, index }) => toExportSet(set, index))
    const rows = sets.reduce((n, set) => n + set.rows.length, 0)
    setBusy(format)
    setError(null)
    setDone(null)
    try {
      if (format === 'text') {
        await copyText(exportText(sets))
        setDone(many ? `tabella copiata negli appunti: ${sets.length} risultati, ${rows} righe` : `tabella copiata negli appunti: ${rows} righe`)
      } else if (await shareFiles(exportFiles(format, sets), 'Esporta risultati SQL')) {
        onClose()
      }
    } catch (e) {
      setError((e as Error).message || 'esportazione non riuscita')
    } finally {
      setBusy(null)
    }
  }

  const item = (format: ExportFormat, icon: React.ReactNode, label: string, hint: string) => (
    <button key={format} className="list-item" data-testid={`sql-export-${format}`} disabled={!!busy || chosen.length === 0} onClick={() => void run(format)}>
      {busy === format ? <Loader2 size={15} className="spinner" /> : icon}
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span>{label}</span>
        <span className="muted" style={{ fontSize: 11 }}>{hint}</span>
      </span>
    </button>
  )

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Esporta risultati" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <strong>Esporta risultati</strong>
          <button className="icon-btn" aria-label="chiudi" onClick={onClose}><X size={16} /></button>
        </div>

        {exportable.length > 1 && (
          <div className="list">
            <div className="muted" style={{ fontSize: 11, padding: '0 2px' }}>risultati da esportare</div>
            {exportable.map(({ set, index }) => (
              <label key={index} className="list-item sheet-check">
                <input type="checkbox" checked={!unchosen.has(index)} onChange={() => toggle(index)} />
                <span style={{ flex: 1 }}>
                  Risultato {index + 1}
                  <span className="muted"> · {set.source?.table ? `${set.source.table} · ` : ''}{set.rows.length === 1 ? '1 riga' : `${set.rows.length} righe`}</span>
                </span>
              </label>
            ))}
          </div>
        )}

        <div className="list">
          {item('csv', <Table2 size={15} color="var(--accent)" />, many ? 'CSV (un file per risultato)' : 'CSV (.csv)', 'separato da virgole, si apre in Excel o Fogli')}
          {item('sql', <FileCode2 size={15} color="var(--accent)" />, 'SQL INSERT (.sql)', 'script INSERT a blocchi di 50 righe')}
          {item('xlsx', <FileSpreadsheet size={15} color="var(--accent)" />, many ? 'Excel (.xlsx, un foglio per risultato)' : 'Excel (.xlsx)', 'numeri e date restano tali, intestazione bloccata')}
          {item('text', <ClipboardCopy size={15} color="var(--accent)" />, 'Testo formattato negli appunti', 'tabella allineata (anche Markdown) da incollare in chat o mail')}
        </div>

        {truncatedAt !== undefined && (
          <div className="muted" style={{ fontSize: 11 }}>
            Il telefono riceve al massimo {truncatedAt} righe per risultato: l'esportazione contiene solo quelle.
            Per tutte le righe esporta dal desktop.
          </div>
        )}
        {done && <div className="sheet-done"><Check size={13} /> {done}</div>}
        {error && <div className="error-banner">{error}</div>}
      </div>
    </div>
  )
}
