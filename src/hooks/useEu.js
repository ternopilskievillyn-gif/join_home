import { useState } from 'react'

const CHAVE = 'limpeza-eu'

export function useEu() {
  const [eu, setEuState] = useState(() => {
    try {
      const v = localStorage.getItem(CHAVE)
      return v === 'ela' || v === 'andre' ? v : null
    } catch { return null }
  })
  const setEu = pessoa => {
    setEuState(pessoa)
    try { localStorage.setItem(CHAVE, pessoa) } catch { /* sem armazenamento: vale só nesta visita */ }
  }
  return [eu, setEu]
}
