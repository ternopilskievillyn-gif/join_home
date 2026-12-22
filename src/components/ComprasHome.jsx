import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from './Icons.jsx'
import { useCompras } from '../hooks/useCompras.js'
import { createLista } from '../lib/comprasApi.js'
import { CATEGORIAS } from '../lib/compras.js'

export default function ComprasHome() {
  const { listas, itens, loading, error } = useCompras()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState('mercado')
  const [erro, setErro] = useState('')
  const campo = useRef(null)

  async function criar(e) {
    e.preventDefault()
    if (!nome.trim()) {
      setErro('Digite um nome para a lista, no campo acima.')
      campo.current?.focus()
      return
    }
    setErro('')
    try {
      const id = await createLista({ name: nome, category: categoria })
      setNome('')
      navigate(`/compras/${id}`)
    } catch (err) {
      setErro(`Não foi possível criar a lista: ${err.message}`)
    }
  }

  const ordenadas = [...listas].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  return (
    <>
      <h1 className="title">Compras</h1>
      {error && <p className="error">Erro ao carregar dados: {error.message}</p>}
      {erro && <p className="error" role="alert">{erro}</p>}

      <form className="cp-nova" onSubmit={criar}>
        <label className="cp-label" htmlFor="cp-nome">1. Nome da lista</label>
        <input id="cp-nome" ref={campo} value={nome} onChange={e => { setNome(e.target.value); setErro('') }}
          placeholder="Toque aqui e digite (ex.: Mercado do mês)" maxLength={200} />
        <span className="cp-label">2. Tipo de lista</span>
        <div className="cp-cats" role="group" aria-label="Categoria">
          {Object.entries(CATEGORIAS).map(([id, c]) => (
            <button key={id} type="button" className={`cp-cat${categoria === id ? ' on' : ''}`}
              aria-pressed={categoria === id} onClick={() => setCategoria(id)}>
              <Icon name={c.icone} size={18} /> {c.nome}
            </button>
          ))}
        </div>
        <button className="btn primary" type="submit">3. Criar lista</button>
      </form>

      {loading ? <p className="muted">Carregando…</p>
        : ordenadas.length === 0 ? <p className="empty">Nenhuma lista ainda. Crie a primeira acima.</p>
        : (
          <ul className="list">
            {ordenadas.map(l => {
              const meus = itens.filter(i => i.listId === l.id)
              const feitos = meus.filter(i => i.done).length
              return (
                <li key={l.id}>
                  <Link className="row" to={`/compras/${l.id}`}>
                    <span className="badge soft"><Icon name={CATEGORIAS[l.category]?.icone ?? 'tag'} /></span>
                    <span className="grow">
                      <strong>{l.name}</strong>
                      <small className="where">{meus.length ? `${feitos} de ${meus.length} comprados` : 'Vazia'}</small>
                    </span>
                    <Icon name="chevron" size={20} />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
    </>
  )
}
