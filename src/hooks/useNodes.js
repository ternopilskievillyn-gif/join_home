import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase.js'

export function useNodes(enabled) {
  const [nodes, setNodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!enabled) return
    return onSnapshot(
      collection(db, 'nodes'),
      snap => {
        setNodes(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      err => { setError(err); setLoading(false) }
    )
  }, [enabled])

  return { nodes, loading, error }
}
