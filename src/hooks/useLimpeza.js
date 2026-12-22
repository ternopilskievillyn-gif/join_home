import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase.js'

export function useLimpeza() {
  const [done, setDone] = useState(() => new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    return onSnapshot(
      collection(db, 'limpeza'),
      snap => {
        setDone(new Map(snap.docs.map(d => [d.id, { doneBy: d.data().doneBy }])))
        setLoading(false)
      },
      err => { setError(err); setLoading(false) }
    )
  }, [])

  return { done, loading, error }
}
