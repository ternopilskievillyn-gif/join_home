import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from './Icons.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { useCompras } from '../hooks/useCompras.js'
import { addItem, toggleItem, deleteItem, clearDone, deleteLista, updateLista } from '../lib/comprasApi.js'
import { CATEGORIAS, inventoryMatches, isDuplicate, suggestItems, sortItems } from '../lib/compras.js'

function JaTem({ matches }) {
  if (!matches.length) return null
  const { node, path } = matches[0]
  const onde = path.slice(0, -1).map(n => n.name).join(' › ')
  return (
    <small className="cp-jatem">
      Já tem{node.quantity ? `: ${node.quantity}` : ''}{onde ? ` · ${onde}` : ''}
    </small>
  )
}

export default function ListaCompras({ nodes }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { listas, itens, loading, error } = useCompras()
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [excluir, setExcluir] = useState(false)

  const lista = listas.find(l => l.id === id)
  const meus = useMemo(() => sortItems(itens.filter(i => i.listId === id)), [itens, id])
  const feitos = meus.filter(i => i.done).length
  const sugestoes = useMemo(() => suggestItems(itens, id), [itens, id])
  const digitando = useMemo(() => inventoryMatches(nodes, texto), [nodes, texto])

  async function tentar(fn) {
    setErro('')
    try { await fn() } catch (e) { setErro(`Não foi possível salvar: ${e.message}`) }
  }

  async function adicionar(nome) {
    const n = nome.trim()
    if (!n) { setAviso('Digite o nome do item no campo acima.'); return }
    if (isDuplicate(itens, id, n)) { setAviso(`“${n}” já está na lista.`); return }
    setAviso('')
    await tentar(async () => { await addItem(id, n); setTexto('') })
  }

  async function renomear() {
    const novo = window.prompt('Novo nome da lista', lista.name)
    if (novo && novo.trim()) await tentar(() => updateLista(id, { name: novo }))
  }

  if (loading) return <p className="muted">Carregando…</p>
  if (error) return <p className="error">Erro ao carregar dados: {error.message}</p>
  if (!lista) return <p className="empty">Lista não encontrada. <Link to="/compras">Voltar às listas</Link></p>

  return (
    <>
      <div className="head">
        <Link to="/compras" className="back" aria-label="Voltar às listas"><Icon name="back" size={22} /></Link>
        <span className="badge soft"><Icon name={CATEGORIAS[lista.category]?.icone ?? 'tag'} /></span>
        <h1 className="title">{lista.name}</h1>
        <div className="tools">
          <button className="icon-btn" onClick={renomear} aria-label="Renomear lista"><Icon name="pencil" size={20} /></button>
          <button className="icon-btn danger" onClick={() => setExcluir(true)} aria-label="Excluir lista"><Icon name="trash" size={20} /></button>
        </div>
      </div>
      <p className="note">{meus.length ? `${feitos} de ${meus.length} comprados` : 'Lista vazia'}</p>

      {erro && <p className="error" role="alert">{erro}</p>}

      <form className="cp-add" onSubmit={e => { e.preventDefault(); adicionar(texto) }}>
        <input value={texto} onChange={e => { setTexto(e.target.value); setAviso('') }}
          placeholder="Toque aqui e digite o item" aria-label="Adicionar item" maxLength={200} />
        <button className="btn primary" type="submit">Adicionar</button>
      </form>
      {aviso && <p className="cp-aviso" role="status">{aviso}</p>}
      {texto.trim() && <JaTem matches={digitando} />}

      {sugestoes.length > 0 && (
        <div className="cp-sug" aria-label="Sugestões">
          {sugestoes.map(s => (
            <button key={s} type="button" className="cp-sug-btn" onClick={() => adicionar(s)}>+ {s}</button>
          ))}
        </div>
      )}

      {meus.length === 0 ? <p className="empty">Nenhum item ainda. Adicione o primeiro acima.</p> : (
        <ul className="list">
          {meus.map(i => (
            <li key={i.id} className={`cp-item${i.done ? ' feito' : ''}`}>
              <button type="button" className={`check${i.done ? ' on' : ''}`} aria-pressed={i.done}
                aria-label={`${i.done ? 'Desmarcar' : 'Marcar como comprado'}: ${i.name}`}
                onClick={() => tentar(() => toggleItem(i.id, !i.done))}>
                {i.done && <Icon name="check" size={20} />}
              </button>
              <span className="grow">
                <strong>{i.name}</strong>
                {!i.done && <JaTem matches={inventoryMatches(nodes, i.name)} />}
              </span>
              <button className="icon-btn" aria-label={`Excluir ${i.name}`} onClick={() => tentar(() => deleteItem(i.id))}>
                <Icon name="trash" size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {feitos > 0 && (
        <button type="button" className="btn cp-limpar" onClick={() => tentar(() => clearDone(itens, id))}>Limpar marcados</button>
      )}

      {excluir && (
        <ConfirmDialog message={`Excluir a lista “${lista.name}” e seus ${meus.length} itens?`}
          onCancel={() => setExcluir(false)}
          onConfirm={async () => {
            setExcluir(false)
            await tentar(async () => { await deleteLista(itens, id); navigate('/compras') })
          }} />
      )}
    </>
  )
}
