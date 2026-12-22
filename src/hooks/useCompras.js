import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase.js'

export function useCompras() {
  const [listas, setListas] = useState([])
  const [itens, setItens] = useState([])
  const [pronto, setPronto] = useState({ listas: false, itens: false })
  const [error, setError] = useState(null)

  useEffect(() => {
    const falha = err => { setError(err); setPronto({ listas: true, itens: true }) }
    const u1 = onSnapshot(collection(db, 'listas'), snap => {
      setListas(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setPronto(p => ({ ...p, listas: true }))
    }, falha)
    const u2 = onSnapshot(collection(db, 'compras_itens'), snap => {
      setItens(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setPronto(p => ({ ...p, itens: true }))
    }, falha)
    return () => { u1(); u2() }
  }, [])

  return { listas, itens, loading: !(pronto.listas && pronto.itens), error }
}
