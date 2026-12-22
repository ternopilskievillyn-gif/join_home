import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase.js'

export async function createLista({ name, category }) {
  const ref = await addDoc(collection(db, 'listas'), {
    name: name.trim(), category, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateLista(id, patch) {
  const clean = { ...patch, updatedAt: serverTimestamp() }
  if (typeof clean.name === 'string') clean.name = clean.name.trim()
  await updateDoc(doc(db, 'listas', id), clean)
}

async function deleteInBatches(col, ids) {
  for (let i = 0; i < ids.length; i += 500) {
    const batch = writeBatch(db)
    ids.slice(i, i + 500).forEach(x => batch.delete(doc(db, col, x)))
    await batch.commit()
  }
}

export async function deleteLista(itens, listId) {
  await deleteInBatches('compras_itens', itens.filter(i => i.listId === listId).map(i => i.id)) // itens primeiro: sem órfãos
  await deleteDoc(doc(db, 'listas', listId))
}

export async function addItem(listId, name) {
  await addDoc(collection(db, 'compras_itens'), {
    listId, name: name.trim(), done: false, createdAt: serverTimestamp(),
  })
}

export async function toggleItem(id, done) {
  await updateDoc(doc(db, 'compras_itens', id), { done })
}

export async function deleteItem(id) {
  await deleteDoc(doc(db, 'compras_itens', id))
}

export async function clearDone(itens, listId) {
  await deleteInBatches('compras_itens', itens.filter(i => i.listId === listId && i.done).map(i => i.id))
}
