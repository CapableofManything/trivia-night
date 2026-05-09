import { useState, useEffect } from 'react'
import { getCategories, upsertCategory } from '../../lib/queries'
import { toast } from '../../components/Toast'

export default function AdminCategories() {
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ id: '', name: '', icon: '🎯', description: '' })
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(null)

  const load = () => {
    setLoading(true)
    getCategories()
      .then(setCats)
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const startEdit = (cat) => {
    setEditing(cat.id)
    setForm({ id: cat.id, name: cat.name, icon: cat.icon, description: cat.description || '' })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await upsertCategory({ ...form, active: true })
      toast.success(editing ? 'Category updated!' : 'Category added!')
      setEditing(null)
      setForm({ id: '', name: '', icon: '🎯', description: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1.25rem' }}>Categories</h2>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>{editing ? 'Edit category' : 'Add category'}</h3>
        <form onSubmit={handleSave}>
          <div className="form-3col">
            <div className="field">
              <label>ID (slug)</label>
              <input className="input" value={form.id} onChange={e => setForm(f => ({ ...f, id: e.target.value.toLowerCase().replace(/\s+/g, '_') }))} placeholder="e.g. our_memories" required disabled={!!editing} />
            </div>
            <div className="field">
              <label>Display name</label>
              <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Our Memories" required />
            </div>
            <div className="field">
              <label>Icon (emoji)</label>
              <input className="input" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} placeholder="🎯" maxLength={4} />
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <input className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description shown on the setup screen" />
          </div>
          <div className="btn-row">
            {editing && <button type="button" className="btn" onClick={() => { setEditing(null); setForm({ id: '', name: '', icon: '🎯', description: '' }) }}>Cancel</button>}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} /> : editing ? 'Update' : 'Add category'}
            </button>
          </div>
        </form>
      </div>

      {loading
        ? <div style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" /></div>
        : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>ID</th>
                    <th>Description</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cats.map(cat => (
                    <tr key={cat.id}>
                      <td style={{ fontWeight: 600 }}>{cat.icon} {cat.name}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text3)' }}>{cat.id}</td>
                      <td style={{ color: 'var(--text2)', fontSize: 13 }}>{cat.description}</td>
                      <td><button className="btn btn-sm" onClick={() => startEdit(cat)}>Edit</button></td>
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
