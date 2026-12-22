import { useState } from 'react'
import TarefaCard from './TarefaCard.jsx'
import { NOMES, dayAssignments, taskDocId, overdue } from '../lib/cronograma.js'
import { setTarefaFeita } from '../lib/limpezaApi.js'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

function rotulo(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return `${DIAS[new Date(y, m - 1, d).getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export default function LimpezaHoje({ today, done, eu }) {
  const [erro, setErro] = useState('')
  const hoje = dayAssignments(today)
  const atrasadas = overdue(today, new Set(done.keys()))

  async function alternar(dateKey, taskId) {
    setErro('')
    try {
      await setTarefaFeita(dateKey, taskId, eu, !done.has(taskDocId(dateKey, taskId)))
    } catch (e) {
      setErro(`Não foi possível salvar: ${e.message}`)
    }
  }

  const card = (dateKey, taskId, extra = {}) => (
    <TarefaCard key={`${dateKey}_${taskId}`} taskId={taskId}
      feita={done.has(taskDocId(dateKey, taskId))} podeMarcar={!!eu}
      onToggle={() => alternar(dateKey, taskId)} {...extra} />
  )

  const pessoas = eu === 'andre' ? ['andre', 'ela'] : ['ela', 'andre']

  return (
    <>
      {erro && <p className="error" role="alert">{erro}</p>}
      {!eu && <p className="note">Escolha quem você é para poder marcar as tarefas.</p>}

      {atrasadas.length > 0 && (
        <>
          <h2 className="section">Atrasadas</h2>
          <ul className="list">
            {atrasadas.map(a => card(a.dateKey, a.taskId, {
              atrasada: true, rotuloData: `${NOMES[a.person]} · ${rotulo(a.dateKey)}`,
            }))}
          </ul>
        </>
      )}

      {hoje ? pessoas.map(p => (
        <section key={p}>
          <h2 className="section">{p === eu ? `Hoje: ${NOMES[p]} (você)` : `Hoje: ${NOMES[p]}`}</h2>
          <ul className="list">{hoje[p].map(id => card(today, id))}</ul>
        </section>
      )) : (
        <p className="empty">Fim de semana livre. Aproveitem!</p>
      )}
    </>
  )
}
