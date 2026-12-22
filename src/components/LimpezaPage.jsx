import { useState } from 'react'
import { useLimpeza } from '../hooks/useLimpeza.js'
import { useEu } from '../hooks/useEu.js'
import { NOMES, toDateKey } from '../lib/cronograma.js'
import LimpezaHoje from './LimpezaHoje.jsx'
import LimpezaSemana from './LimpezaSemana.jsx'

export default function LimpezaPage() {
  const { done, loading, error } = useLimpeza()
  const [eu, setEu] = useEu()
  const [aba, setAba] = useState('hoje')
  const [today] = useState(() => toDateKey(new Date()))

  return (
    <>
      <h1 className="title">Limpeza da casa</h1>
      <div className="eu" role="group" aria-label="Quem é você?">
        {['ela', 'andre'].map(p => (
          <button key={p} type="button" className={`eu-btn${eu === p ? ' on' : ''}`}
            aria-pressed={eu === p} onClick={() => setEu(p)}>
            Sou {NOMES[p]}
          </button>
        ))}
      </div>
      <div className="abas" role="tablist">
        {[['hoje', 'Hoje'], ['semana', 'Semana']].map(([id, nome]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id}
            className={`aba${aba === id ? ' on' : ''}`} onClick={() => setAba(id)}>{nome}</button>
        ))}
      </div>
      {error && <p className="error">Erro ao carregar dados: {error.message}</p>}
      {loading ? <p className="muted">Carregando…</p>
        : aba === 'hoje' ? <LimpezaHoje today={today} done={done} eu={eu} />
        : <LimpezaSemana today={today} done={done} />}
    </>
  )
}
