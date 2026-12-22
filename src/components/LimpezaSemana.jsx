import { Icon } from './Icons.jsx'
import { NOMES, TAREFAS, weekDays, dayAssignments, taskDocId } from '../lib/cronograma.js'

const CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex']

export default function LimpezaSemana({ today, done }) {
  return (
    <div className="semana">
      {weekDays(today).map((dateKey, i) => {
        const a = dayAssignments(dateKey)
        const passado = dateKey < today
        return (
          <section key={dateKey} className={`dia${dateKey === today ? ' hoje' : ''}`}>
            <h2 className="dia-titulo">{CURTO[i]} <small>{dateKey.slice(8)}/{dateKey.slice(5, 7)}</small></h2>
            <div className="dia-colunas">
              {['ela', 'andre'].map(p => (
                <div key={p}>
                  <h3>{NOMES[p]}</h3>
                  <ul>
                    {a[p].map(id => {
                      const feita = done.has(taskDocId(dateKey, id))
                      return (
                        <li key={id} className={feita ? 'feita' : passado ? 'atrasada' : ''}>
                          {feita && <Icon name="check" size={14} />} {TAREFAS[id].nome}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
