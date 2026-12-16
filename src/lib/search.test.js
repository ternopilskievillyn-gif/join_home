import { describe, it, expect } from 'vitest'
import { normalize, searchNodes } from './search.js'

const nodes = [
  { id: 'casa', type: 'folder', name: 'Casa', parentId: null },
  { id: 'qrt', type: 'folder', name: 'Quarto', parentId: 'casa' },
  { id: 'gav', type: 'folder', name: 'Gaveta', parentId: 'qrt' },
  { id: 'cart', type: 'item', name: 'Carteira', parentId: 'gav', quantity: '1', notes: 'couro marrom' },
  { id: 'cafe', type: 'item', name: 'Café', parentId: 'casa' },
  { id: 'ferro', type: 'item', name: 'Ferro de passar', parentId: 'qrt', quantity: 'último compartimento' },
]

describe('normalize', () => {
  it('remove acentos, caixa e espaços extras', () => {
    expect(normalize('  CAFÉ   Preto ')).toBe('cafe preto')
  })
  it('undefined vira string vazia', () => {
    expect(normalize(undefined)).toBe('')
  })
})

describe('searchNodes', () => {
  it('acha item e devolve o caminho completo', () => {
    const r = searchNodes(nodes, 'carteira')
    expect(r).toHaveLength(1)
    expect(r[0].path.map(n => n.name)).toEqual(['Casa', 'Quarto', 'Gaveta', 'Carteira'])
  })
  it('ignora acentos e maiúsculas', () => {
    expect(searchNodes(nodes, 'CAFE').map(r => r.node.id)).toEqual(['cafe'])
    expect(searchNodes(nodes, 'cafÉ').map(r => r.node.id)).toEqual(['cafe'])
  })
  it('busca também em quantity e notes', () => {
    expect(searchNodes(nodes, 'compartimento').map(r => r.node.id)).toEqual(['ferro'])
    expect(searchNodes(nodes, 'couro').map(r => r.node.id)).toEqual(['cart'])
  })
  it('query vazia ou só espaços retorna []', () => {
    expect(searchNodes(nodes, '')).toEqual([])
    expect(searchNodes(nodes, '   ')).toEqual([])
  })
  it('exige todos os termos', () => {
    expect(searchNodes(nodes, 'ferro passar').map(r => r.node.id)).toEqual(['ferro'])
    expect(searchNodes(nodes, 'ferro carteira')).toEqual([])
  })
  it('nó sem quantity/notes não quebra', () => {
    expect(() => searchNodes(nodes, 'xyz')).not.toThrow()
  })
  it('nome que começa com a query vem primeiro', () => {
    const ns = [
      { id: '1', type: 'item', name: 'Fita casa', parentId: null },
      { id: '2', type: 'folder', name: 'Casa', parentId: null },
    ]
    expect(searchNodes(ns, 'casa').map(r => r.node.id)).toEqual(['2', '1'])
  })
})
