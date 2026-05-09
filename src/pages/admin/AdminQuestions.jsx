import { useState, useEffect } from 'react'
import { getQuestions, getCategories, insertQuestion, toggleQuestionActive, deleteQuestion } from '../../lib/queries'
import { toast } from '../../components/Toast'

const DIFF_LABELS = ['', 'Easy', 'Medium', 'Hard']

export default function AdminQuestions() {
  const [questions, setQuestions] = useState([])
  const [categories, setCategories] = useState([])
  const [filterCat, setFilterCat] = useState('')
  const [filterDiff, setFilterDiff] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ category_id: '', question: '', answer: '', hint: '', fun_fact: '', difficulty: 2 })
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([
      getQuestions({ categoryId: filterCat || undefined, difficulty: filterDiff || undefined, activeOnly: !showInactive }),
      getCategories(),
    ]).then(([qs, cats]) => {
      setQuestions(qs)
      setCategories(cats)
    }).catch(e => toast.error(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [filterCat, filterDiff, showInactive])

  const handleAdd = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await insertQuestion({ ...form, difficulty: Number(form.difficulty) })
      toast.success('Question added!')
      setShowAdd(false)
      setForm({ category_id: '', question: '', answer: '', hint: '', fun_fact: '', difficulty: 2 })
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (q) => {
    try {
      await toggleQuestionActive(q.id, !q.active)
      setQuestions(prev => prev.map(x => x.id === q.id ? { ...x, active: !x.active } : x))
      toast.success(q.active ? 'Question deactivated' : 'Question activated')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Permanently delete this question?')) return
    try {
      await deleteQuestion(id)
      setQuestions(prev => prev.filter(x => x.id !== id))
      toast.success('Deleted')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: 8 }}>
        <h2>Questions <span style={{ fontSize: 13, color: 'var(--text3)', fontWeight: 400 }}>({questions.length})</span></h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select className="input" style={{ width: 'auto' }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <select className="input" style={{ width: 'auto' }} value={filterDiff} onChange={e => setFilterDiff(e.target.value)}>
            <option value="">All difficulties</option>
            <option value="1">Easy</option>
            <option value="2">Medium</option>
            <option value="3">Hard</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} />
            Show inactive
          </label>
          <button className="btn btn-primary" onClick={() => setShowAdd(s => !s)}>+ Add question</button>
        </div>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>New question</h3>
          <form onSubmit={handleAdd}>
            <div className="form-2col">
              <div className="field">
                <label>Category</label>
                <select className="input" value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} required>
                  <option value="">Select category…</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Difficulty</label>
                <select className="input" value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}>
                  <option value={1}>Easy (100 pts)</option>
                  <option value={2}>Medium (200 pts)</option>
                  <option value={3}>Hard (300 pts)</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label>Question</label>
              <textarea className="input" value={form.question} onChange={e => setForm(f => ({ ...f, question: e.target.value }))} required />
            </div>
            <div className="form-2col">
              <div className="field">
                <label>Answer</label>
                <input className="input" value={form.answer} onChange={e => setForm(f => ({ ...f, answer: e.target.value }))} required />
              </div>
              <div className="field">
                <label>Hint</label>
                <input className="input" value={form.hint} onChange={e => setForm(f => ({ ...f, hint: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label>Fun fact</label>
              <input className="input" value={form.fun_fact} onChange={e => setForm(f => ({ ...f, fun_fact: e.target.value }))} />
            </div>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => setShowAdd(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} /> : 'Save question'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading
        ? <div style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" /></div>
        : questions.length === 0
          ? <div className="empty"><div className="empty-icon">🎯</div><p>No questions yet. Add some or import a CSV.</p></div>
          : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Question</th>
                      <th>Answer</th>
                      <th>Category</th>
                      <th>Diff</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {questions.map(q => (
                      <tr key={q.id} style={{ opacity: q.active ? 1 : 0.5 }}>
                        <td style={{ maxWidth: 280 }}>{q.question}</td>
                        <td style={{ maxWidth: 160, color: 'var(--text2)' }}>{q.answer}</td>
                        <td style={{ whiteSpace: 'nowrap', color: 'var(--text2)' }}>{q.categories?.icon} {q.categories?.name}</td>
                        <td>
                          <span className={`badge badge-${q.difficulty === 1 ? 'easy' : q.difficulty === 2 ? 'med' : 'hard'}`}>
                            {DIFF_LABELS[q.difficulty]}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${q.active ? 'badge-easy' : 'badge-inactive'}`}>
                            {q.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-sm" onClick={() => handleToggle(q)}>
                              {q.active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button className="btn btn-sm btn-danger" onClick={() => handleDelete(q.id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
      }
    </div>
  )
}
