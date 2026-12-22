import { useState } from 'react'
import { Icon } from './Icons.jsx'
import { TAREFAS } from '../lib/cronograma.js'

export default function TarefaCard({ taskId, feita, podeMarcar, onToggle, atrasada = false, rotuloData }) {
  const [aberta, setAberta] = useState(false)
  const t = TAREFAS[taskId]
  return (
    <li className={`tarefa${feita ? ' feita' : ''}${atrasada ? ' atrasada' : ''}`}>
      <button type="button" className={`check${feita ? ' on' : ''}`} disabled={!podeMarcar}
        aria-pressed={feita} aria-label={`${feita ? 'Desmarcar' : 'Marcar como feita'}: ${t.nome}`}
        onClick={onToggle}>
        {feita && <Icon name="check" size={20} />}
      </button>
      <button type="button" className="tarefa-corpo" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
        <span className="badge soft"><Icon name={t.icone} size={22} /></span>
        <span className="grow">
          <strong>{t.nome}</strong>
          {rotuloData && <small className="where">{rotuloData}</small>}
          {aberta && (
            <ul className="itens">
              {t.itens.map(i => <li key={i}>{i}</li>)}
            </ul>
          )}
        </span>
      </button>
    </li>
  )
}
