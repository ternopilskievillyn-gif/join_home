import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import { taskDocId } from './cronograma.js'

export async function setTarefaFeita(dateKey, taskId, person, done) {
  const ref = doc(db, 'limpeza', taskDocId(dateKey, taskId))
  if (done) await setDoc(ref, { date: dateKey, taskId, doneBy: person, doneAt: serverTimestamp() })
  else await deleteDoc(ref)
}
