import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { bulkInsertQuestions, getCategories } from '../../lib/queries'
import { toast } from '../../components/Toast'

const REQUIRED_COLS = ['category_id', 'question', 'answer', 'difficulty']
const VALID_DIFFS   = ['1', '2', '3']
const DIFF_LABELS   = { '1': 'Easy', '2': 'Medium', '3': 'Hard' }

export default function AdminImport() {
  const fileRef = useRef()
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState([])
  const [categories, setCategories] = useState([])
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState(0)

  const loadCats = () => getCategories().then(setCategories).catch(() => {})

  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    loadCats()
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data }) => validate(data),
      error: (err) => toast.error('Failed to parse CSV: ' + err.message),
    })
  }

  const validate = async (data) => {
    const cats = await getCategories()
    const catIds = new Set(cats.map(c => c.id))
    const errs = []
    const good = []

    data.forEach((row, i) => {
      const rowNum = i + 2 // +2 = header row + 1-index
      const rowErrors = []

      REQUIRED_COLS.forEach(col => {
        if (!row[col] || !String(row[col]).trim()) rowErrors.push(`missing "${col}"`)
      })
      if (!VALID_DIFFS.includes(String(row.difficulty))) rowErrors.push(`difficulty must be 1, 2, or 3 (got "${row.difficulty}")`)
      if (row.category_id && !catIds.has(row.category_id.trim())) rowErrors.push(`unknown category_id "${row.category_id}" — add it in Categories first`)

      if (rowErrors.length) {
        errs.push({ row: rowNum, question: row.question || '(blank)', errors: rowErrors })
      } else {
        good.push({
          category_id: row.category_id.trim(),
          question: row.question.trim(),
          answer: row.answer.trim(),
          hint: row.hint?.trim() || null,
          fun_fact: row.fun_fact?.trim() || null,
          difficulty: Number(row.difficulty),
          active: true,
        })
      }
    })

    setRows(good)
    setErrors(errs)
    setCategories(cats)
  }

  const handleImport = async () => {
    if (!rows.length) return
    setImporting(true)
    try {
      const result = await bulkInsertQuestions(rows)
      setImported(result.length)
      toast.success(`Imported ${result.length} questions!`)
      setRows([])
      setErrors([])
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      toast.error('Import failed: ' + err.message)
    } finally {
      setImporting(false)
    }
  }

  const reset = () => {
    setRows([]); setErrors([]); setImported(0)
    if (fileRef.current) fileRef.current.value = ''
  }

  const catMap = Object.fromEntries(categories.map(c => [c.id, c]))

  return (
    <div>
      <h2 style={{ marginBottom: '0.25rem' }}>Import CSV</h2>
      <p className="muted" style={{ marginBottom: '1.5rem' }}>Upload a CSV file to bulk-add questions. Download the template below to get started.</p>

      {/* Template download */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>CSV format</h3>
        <p className="muted" style={{ marginBottom: '0.75rem', fontSize: 13 }}>Required columns: <code>category_id</code>, <code>question</code>, <code>answer</code>, <code>difficulty</code>. Optional: <code>hint</code>, <code>fun_fact</code>.</p>
        <pre style={{ background: 'var(--surface2)', borderRadius: 'var(--r)', padding: '0.75rem 1rem', fontSize: 12, overflowX: 'auto', color: 'var(--text2)', border: '0.5px solid var(--border)' }}>
{`category_id,question,answer,hint,fun_fact,difficulty
emo2000s,"What is Simple Plan sorry for not being?","Perfect","The word means flawless","Pierre wrote it about his father",1
disney,"Finish the lyric: 'Let it go, let it go...'","Can't hold it back anymore","Frozen, 2013","Idina Menzel won a Grammy for this",1`}
        </pre>
        <div style={{ marginTop: '0.75rem' }}>
          <a
            href={`data:text/csv;charset=utf-8,${encodeURIComponent('category_id,question,answer,hint,fun_fact,difficulty\n')}`}
            download="trivia-template.csv"
            className="btn"
          >
            ↓ Download template
          </a>
        </div>
      </div>

      {/* Upload */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Upload file</h3>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} style={{ fontSize: 13 }} />
      </div>

      {/* Validation errors */}
      {errors.length > 0 && (
        <div style={{ background: 'var(--hardbg)', border: '0.5px solid var(--hardbdr)', borderRadius: 'var(--rl)', padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
          <h3 style={{ color: 'var(--hard)', marginBottom: '0.5rem' }}>⚠ {errors.length} row{errors.length !== 1 ? 's' : ''} with errors (will be skipped)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {errors.map((e, i) => (
              <div key={i} style={{ fontSize: 12, color: 'var(--hard)' }}>
                Row {e.row}: "{e.question.slice(0, 60)}{e.question.length > 60 ? '…' : ''}" — {e.errors.join(', ')}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview */}
      {rows.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ color: 'var(--easy)' }}>✓ {rows.length} valid question{rows.length !== 1 ? 's' : ''} ready to import</h3>
            <div className="btn-row">
              <button className="btn" onClick={reset}>Cancel</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={importing}>
                {importing
                  ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} /> Importing…</>
                  : `Import ${rows.length} questions`}
              </button>
            </div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Answer</th>
                    <th>Category</th>
                    <th>Diff</th>
                    <th>Hint</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td style={{ maxWidth: 260 }}>{r.question}</td>
                      <td style={{ maxWidth: 160, color: 'var(--text2)' }}>{r.answer}</td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text2)' }}>
                        {catMap[r.category_id] ? `${catMap[r.category_id].icon} ${catMap[r.category_id].name}` : r.category_id}
                      </td>
                      <td>
                        <span className={`badge badge-${r.difficulty === 1 ? 'easy' : r.difficulty === 2 ? 'med' : 'hard'}`}>
                          {DIFF_LABELS[String(r.difficulty)]}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text3)', fontSize: 12 }}>{r.hint || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {imported > 0 && rows.length === 0 && (
        <div style={{ background: 'var(--easybg)', border: '0.5px solid var(--easybdr)', borderRadius: 'var(--rl)', padding: '1rem 1.25rem' }}>
          <p style={{ color: 'var(--easy)', fontWeight: 600 }}>✓ Successfully imported {imported} questions.</p>
          <p style={{ fontSize: 13, color: 'var(--easy)', marginTop: 4 }}>They're now live in the question bank. View them in the Questions tab.</p>
        </div>
      )}
    </div>
  )
}
