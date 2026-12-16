import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from './Breadcrumb.jsx'
import NodeForm from './NodeForm.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { getChildren, getPath, getDescendantIds, validateParent } from '../lib/tree.js'
import { createNode, updateNode, deleteTree } from '../lib/nodesApi.js'

export default function FolderView({ nodes }) {
  const { id = null } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [notice, setNotice] = useState('')

  const current = id ? nodes.find(n => n.id === id) : null
  if (id && !current) return <p className="muted">Pasta não encontrada. <Link to="/">Voltar ao início</Link></p>

  const path = id ? getPath(nodes, id) : []
  const kids = getChildren(nodes, id)

  // Escritas offline só confirmam quando o servidor responde: não esperamos,
  // fechamos o diálogo na hora e avisamos se a gravação falhar.
  function fireAndReport(promise) {
    promise.catch(err => setNotice('Não foi possível gravar: ' + err.message))
  }

  function save(data) {
    const problem = validateParent(nodes, form.initial?.id, data.parentId)
    if (problem) throw new Error(problem)
    if (form.initial) {
      fireAndReport(updateNode(form.initial.id, {
        name: data.name, notes: data.notes, parentId: data.parentId,
        ...(form.initial.type === 'item' ? { quantity: data.quantity } : {}),
      }))
    } else {
      fireAndReport(createNode(data))
    }
    setForm(null)
  }

  return (
    <section>
      <Breadcrumb path={path} />
      <div className="head">
        <h1>{current ? current.name : 'Início'}</h1>
        <div className="actions">
          {current && <button className="btn" onClick={() => setForm({ initial: current })}>Editar</button>}
          {current && <button className="btn danger" onClick={() => setToDelete(current)}>Excluir</button>}
        </div>
      </div>
      {notice && <p className="error" role="alert">{notice}</p>}
      {current?.notes && <p className="muted">{current.notes}</p>}

      {kids.length === 0 && <p className="muted">Vazio. Use “+ Novo” para cadastrar.</p>}
      <ul className="list">
        {kids.map(n => (
          <li key={n.id} className="row">
            {n.type === 'folder' ? (
              <Link className="grow" to={`/pasta/${n.id}`}>📁 <strong>{n.name}</strong></Link>
            ) : (
              <div className="grow">
                📦 <strong>{n.name}</strong>{n.quantity ? <em> — {n.quantity}</em> : null}
                {n.notes ? <small className="muted block">{n.notes}</small> : null}
              </div>
            )}
            <button className="btn" onClick={() => setForm({ initial: n })} aria-label={`Editar ${n.name}`}>✏️</button>
            <button className="btn" onClick={() => setToDelete(n)} aria-label={`Excluir ${n.name}`}>🗑️</button>
          </li>
        ))}
      </ul>

      <button className="fab" onClick={() => setForm({})}>+ Novo</button>

      {form && (
        <NodeForm nodes={nodes} initial={form.initial} parentId={id}
          onSave={save} onCancel={() => setForm(null)} />
      )}
      {toDelete && (
        <ConfirmDialog
          message={
            toDelete.type === 'folder'
              ? `Excluir “${toDelete.name}” e ${getDescendantIds(nodes, toDelete.id).length} item(ns)/pasta(s) dentro dela?`
              : `Excluir “${toDelete.name}”?`
          }
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            const parent = toDelete.parentId
            const wasCurrent = toDelete.id === id
            fireAndReport(deleteTree(nodes, toDelete.id))
            setToDelete(null)
            if (wasCurrent) navigate(parent && nodes.some(n => n.id === parent) ? `/pasta/${parent}` : '/')
          }}
        />
      )}
    </section>
  )
}
