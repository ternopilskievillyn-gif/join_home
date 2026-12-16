import { addDoc, collection, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase.js'
import { deletionOrder } from './tree.js'

export async function createNode({ type, name, parentId = null, quantity = '', notes = '' }) {
  const data = { type, name: name.trim(), parentId, notes, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  if (type === 'item') data.quantity = quantity
  await addDoc(collection(db, 'nodes'), data)
}

export async function updateNode(id, patch) {
  const clean = { ...patch, updatedAt: serverTimestamp() }
  if (typeof clean.name === 'string') clean.name = clean.name.trim()
  await updateDoc(doc(db, 'nodes', id), clean)
}

export async function deleteTree(nodes, id) {
  const ids = deletionOrder(nodes, id) // folhas primeiro: falha parcial não gera órfãos
  for (let i = 0; i < ids.length; i += 500) {
    const batch = writeBatch(db)
    ids.slice(i, i + 500).forEach(x => batch.delete(doc(db, 'nodes', x)))
    await batch.commit()
  }
  return ids.length
}
