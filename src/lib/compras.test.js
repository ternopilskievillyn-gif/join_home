import { describe, it, expect } from 'vitest'
import { inventoryMatches, isDuplicate, suggestItems, sortItems } from './compras.js'

const nodes = [
  { id: 'c', type: 'folder', name: 'Cozinha', parentId: null },
  { id: 'a1', type: 'item', name: 'Arroz', parentId: 'c', quantity: 'meio pacote' },
  { id: 'a2', type: 'item', name: 'Arroz integral', parentId: 'c', quantity: '1 pacote' },
  { id: 'a3', type: 'folder', name: 'Arroz doce', parentId: null },
]

describe('inventoryMatches', () => {
  it('acha itens (não pastas) ignorando acento e caixa, com caminho', () => {
    const r = inventoryMatches(nodes, 'arróz')
    expect(r).toHaveLength(2)
    expect(r[0].node.id).toBe('a1')
    expect(r[0].path.map(n => n.name)).toEqual(['Cozinha', 'Arroz'])
    expect(r.every(x => x.node.type === 'item')).toBe(true)
  })
  it('vazio ou sem correspondência dá []', () => {
    expect(inventoryMatches(nodes, '  ')).toEqual([])
    expect(inventoryMatches(nodes, 'feijao')).toEqual([])
    expect(inventoryMatches([], 'arroz')).toEqual([])
  })
  it('devolve no máximo 2', () => {
    const many = [...nodes, { id: 'a4', type: 'item', name: 'Arroz arbóreo', parentId: 'c' }]
    expect(inventoryMatches(many, 'arroz')).toHaveLength(2)
  })
})

describe('isDuplicate', () => {
  const items = [
    { id: '1', listId: 'L1', name: 'Arroz', done: false },
    { id: '2', listId: 'L1', name: 'Café', done: true },
    { id: '3', listId: 'L2', name: 'Sal', done: false },
  ]
  it('ignora caixa, acento e espaços', () => {
    expect(isDuplicate(items, 'L1', 'ARROZ ')).toBe(true)
  })
  it('não duplica se feito ou de outra lista', () => {
    expect(isDuplicate(items, 'L1', 'cafe')).toBe(false)
    expect(isDuplicate(items, 'L1', 'Sal')).toBe(false)
  })
})

describe('suggestItems', () => {
  it('exclui os pendentes da lista e agrupa nomes iguais', () => {
    const items = [
      { listId: 'L1', name: 'Arroz', done: false },
      { listId: 'L2', name: 'arroz', done: true },
      { listId: 'L2', name: 'Café', done: true },
      { listId: 'L1', name: 'Sal', done: false },
    ]
    expect(suggestItems(items, 'L1')).toEqual(['Café'])
  })
  it('mais frequentes primeiro e respeita o limite', () => {
    const items = [
      ...['Leite', 'leite', 'LEITE'].map(name => ({ listId: 'L2', name, done: true })),
      { listId: 'L2', name: 'Café', done: true },
      { listId: 'L2', name: 'Ovos', done: true },
    ]
    expect(suggestItems(items, 'L1')).toEqual(['Leite', 'Café', 'Ovos'])
    expect(suggestItems(items, 'L1', 2)).toEqual(['Leite', 'Café'])
  })
})

describe('sortItems', () => {
  it('pendentes antes, por criação, nulo por último', () => {
    const items = [
      { id: 'd', done: true, createdAt: 1 },
      { id: 'b', done: false, createdAt: 5 },
      { id: 'a', done: false, createdAt: { toMillis: () => 2 } },
      { id: 'n', done: false, createdAt: null },
    ]
    expect(sortItems(items).map(i => i.id)).toEqual(['a', 'b', 'n', 'd'])
  })
})
