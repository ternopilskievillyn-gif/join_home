import { useState } from 'react'
import { canMove, getPath } from '../lib/tree.js'

export default function NodeForm({ nodes, initial, parentId, onSave, onCancel }) {
  const editing = !!initial?.id
  const [type, setType] = useState(initial?.type ?? 'item')
  const [name, setName] = useState(initial?.name ?? '')
  const [quantity, setQuantity] = useState(initial?.quantity ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [target, setTarget] = useState(editing ? (initial.parentId ?? null) : (parentId ?? null))
  const [error, setError] = useState('')

  const folders = nodes
    .filter(n => n.type === 'folder' && (!editing || canMove(nodes, initial.id, n.id)))
    .map(n => ({ id: n.id, label: getPath(nodes, n.id).map(p => p.name).join(' › ') }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))

  async function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setError('Informe um nome.')
    try {
      await onSave({ type, name, parentId: target, quantity, notes })
    } catch (err) {
      setError('Não foi possível salvar: ' + err.message)
    }
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <form className="dialog" onSubmit={submit}>
        <h2>{editing ? 'Editar' : 'Novo'}</h2>
        {!editing && (
          <div className="seg">
            <button type="button" className={type === 'folder' ? 'btn primary' : 'btn'} onClick={() => setType('folder')}>Pasta</button>
            <button type="button" className={type === 'item' ? 'btn primary' : 'btn'} onClick={() => setType('item')}>Item</button>
          </div>
        )}
        <label>Nome<input autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
        {type === 'item' && (
          <label>Quantidade / onde exatamente
            <input value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="ex.: 3 pacotes fechados" />
          </label>
        )}
        <label>Observações<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
        <label>Dentro de
          <select value={target ?? ''} onChange={e => setTarget(e.target.value || null)}>
            <option value="">Início (raiz)</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
          <button type="submit" className="btn primary">Salvar</button>
        </div>
      </form>
    </div>
  )
}
