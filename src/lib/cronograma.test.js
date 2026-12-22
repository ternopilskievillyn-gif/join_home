import { describe, it, expect } from 'vitest'
import {
  TAREFAS, toDateKey, weekIndex, isSwapWeek, weekDays,
  dayAssignments, taskDocId, overdue, weekLoad,
} from './cronograma.js'

describe('weekIndex / isSwapWeek', () => {
  it('conta semanas desde a âncora 2025-12-29', () => {
    expect(weekIndex('2025-12-29')).toBe(0)
    expect(weekIndex('2026-01-04')).toBe(0)
    expect(weekIndex('2026-01-05')).toBe(1)
    expect(weekIndex('2026-12-22')).toBe(51)
    expect(weekIndex('2026-12-28')).toBe(52)
    expect(weekIndex('2027-01-04')).toBe(53)
  })
  it('alterna também na virada do ano de 53 semanas', () => {
    expect(isSwapWeek('2026-12-22')).toBe(true)
    expect(isSwapWeek('2026-12-14')).toBe(false)
    expect(isSwapWeek('2026-12-28')).toBe(false)
    expect(isSwapWeek('2027-01-04')).toBe(true)
  })
})

describe('toDateKey', () => {
  it('usa a data local, não UTC', () => {
    expect(toDateKey(new Date(2026, 11, 22, 23, 30))).toBe('2026-12-22')
  })
})

describe('weekDays', () => {
  const seg = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']
  it('retorna seg–sex da semana que contém a data', () => {
    expect(weekDays('2026-12-23')).toEqual(seg)
    expect(weekDays('2026-12-27')).toEqual(seg)
  })
})

describe('dayAssignments', () => {
  it('semana normal e invertida (segunda)', () => {
    expect(dayAssignments('2026-12-14')).toEqual({ ela: ['louca', 'roupa-lavar'], andre: ['banheiro-dia', 'quarto'] })
    expect(dayAssignments('2026-12-21')).toEqual({ ela: ['banheiro-dia', 'quarto'], andre: ['louca', 'roupa-lavar'] })
  })
  it('fim de semana é null', () => {
    expect(dayAssignments('2026-12-26')).toBeNull()
    expect(dayAssignments('2026-12-27')).toBeNull()
  })
  it('grade base completa', () => {
    const esperado = [
      [['louca', 'roupa-lavar'], ['banheiro-dia', 'quarto']],
      [['banheiro-dia', 'sala-closet'], ['louca', 'roupa-guardar']],
      [['louca', 'cozinha-completa'], ['banheiro-dia', 'escritorio']],
      [['banheiro-dia', 'jantar'], ['louca', 'banheiro-completo']],
      [['louca', 'garagem'], ['banheiro-dia']],
    ]
    weekDays('2026-12-14').forEach((d, i) => {
      expect(dayAssignments(d)).toEqual({ ela: esperado[i][0], andre: esperado[i][1] })
    })
  })
  it('toda tarefa da grade existe em TAREFAS', () => {
    for (const d of weekDays('2026-12-14')) {
      const a = dayAssignments(d)
      for (const id of [...a.ela, ...a.andre]) expect(TAREFAS[id]).toBeDefined()
    }
    expect(TAREFAS['roupa-lavar'].itens.join(' ').toLowerCase()).toContain('separar')
  })
})

describe('taskDocId', () => {
  it('junta data e tarefa', () => {
    expect(taskDocId('2026-12-22', 'louca')).toBe('2026-12-22_louca')
  })
})

describe('overdue', () => {
  it('lista não feitas de dias anteriores da semana', () => {
    const r = overdue('2026-12-23', new Set(['2026-12-21_louca']))
    expect(r).not.toContainEqual({ dateKey: '2026-12-21', person: 'andre', taskId: 'louca' })
    expect(r).toContainEqual({ dateKey: '2026-12-21', person: 'ela', taskId: 'banheiro-dia' })
    expect(r.some(x => x.dateKey === '2026-12-23')).toBe(false)
  })
  it('segunda não tem atrasadas', () => {
    expect(overdue('2026-12-21', new Set())).toEqual([])
  })
  it('sábado mostra a semana útil inteira', () => {
    const dias = new Set(overdue('2026-12-26', new Set()).map(x => x.dateKey))
    expect(dias.size).toBe(5)
  })
})

describe('weekLoad', () => {
  it('pesos por semana, invertidos na semana seguinte', () => {
    expect(weekLoad('2026-12-14')).toEqual({ ela: 18, andre: 14 })
    expect(weekLoad('2026-12-21')).toEqual({ ela: 14, andre: 18 })
  })
})
