import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from './Breadcrumb.jsx'
import NodeForm from './NodeForm.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { Icon, NodeIcon } from './Icons.jsx'
import { getChildren, getPath, getDescendantIds, validateParent, countContents } from '../lib/tree.js'
import { createNode, updateNode, deleteTree } from '../lib/nodesApi.js'

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

function Counts({ nodes, id }) {
  const { folders, items } = countContents(nodes, id)
  if (!folders && !items) return <small className="where">Vazio</small>
  return (
    <small className="where">
      {items ? plural(items, 'item', 'itens') : null}
      {items && folders ? ', ' : null}
      {folders ? plural(folders, 'pasta', 'pastas') : null}
    </small>
  )
}

export default function FolderView({ nodes }) {
  const { id = null } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [notice, setNotice] = useState('')

  const current = id ? nodes.find(n => n.id === id) : null
  if (id && !current) return <p className="empty">Pasta não encontrada. <Link to="/">Voltar ao início</Link></p>

  const path = id ? getPath(nodes, id) : []
  const kids = getChildren(nodes, id)
  const total = !id ? nodes.reduce((a, n) => ({ items: a.items + (n.type === 'item'), folders: a.folders + (n.type === 'folder') }), { items: 0, folders: 0 }) : null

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
      {notice && <p className="error" role="alert">{notice}</p>}

      {!id ? (
        <div className="hero">
          <Icon name="box" size={150} className="hero-art" />
          {total.items || total.folders ? (
            <>
              <h1>{plural(total.items, 'item guardado', 'itens guardados')} em {plural(total.folders, 'lugar', 'lugares')}</h1>
              <p>Use a busca para descobrir onde está qualquer coisa.</p>
            </>
          ) : (
            <>
              <h1>Comece pelo primeiro lugar</h1>
              <p>Crie uma pasta como “Casa” e depois os cômodos dentro dela.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <Breadcrumb path={path} />
          <div className="head">
            <span className="badge big"><NodeIcon node={current} size={28} /></span>
            <h1 className="title">{current.name}</h1>
            <div className="tools">
              <button className="icon-btn" onClick={() => setForm({ initial: current })} aria-label={`Editar ${current.name}`}><Icon name="pencil" size={20} /></button>
              <button className="icon-btn danger" onClick={() => setToDelete(current)} aria-label={`Excluir ${current.name}`}><Icon name="trash" size={20} /></button>
            </div>
          </div>
          {current.notes && <p className="note">{current.notes}</p>}
        </>
      )}

      {kids.length === 0 && id && <p className="empty">Nada aqui ainda. Toque em “Novo” para guardar algo.</p>}

      {!id ? (
        <>
          {kids.length > 0 && <h2 className="section">Lugares</h2>}
          <ul className="grid">
            {kids.map(n => (
              <li key={n.id}>
                <Link className="tile" to={`/pasta/${n.id}`}>
                  <span className="badge big"><NodeIcon node={n} size={28} /></span>
                  <strong>{n.name}</strong>
                  <Counts nodes={nodes} id={n.id} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="list">
          {kids.map(n => (
            <li key={n.id} className="row">
              {n.type === 'folder' ? (
                <Link className="grow link" to={`/pasta/${n.id}`}>
                  <span className="badge"><NodeIcon node={n} /></span>
                  <span className="grow"><strong>{n.name}</strong><Counts nodes={nodes} id={n.id} /></span>
                  <Icon name="chevron" size={20} className="chev" />
                </Link>
              ) : (
                <div className="grow link">
                  <span className="badge soft"><NodeIcon node={n} /></span>
                  <span className="grow">
                    <strong>{n.name}</strong>
                    {n.quantity ? <span className="chip">{n.quantity}</span> : null}
                    {n.notes ? <small className="where">{n.notes}</small> : null}
                  </span>
                </div>
              )}
              <button className="icon-btn" onClick={() => setForm({ initial: n })} aria-label={`Editar ${n.name}`}><Icon name="pencil" size={18} /></button>
              <button className="icon-btn danger" onClick={() => setToDelete(n)} aria-label={`Excluir ${n.name}`}><Icon name="trash" size={18} /></button>
            </li>
          ))}
        </ul>
      )}

      <button className="fab" onClick={() => setForm({})}><Icon name="plus" size={22} />Novo</button>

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
