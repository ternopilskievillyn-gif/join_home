// Cronograma de limpeza: tarefas, grade da semana e revezamento.
// Datas são strings locais 'AAAA-MM-DD'. Para mudar nomes, dias ou pesos, edite este arquivo.

export const NOMES = { ela: 'Esposa', andre: 'André' } // 'Esposa' é provisório

const ANCORA = '2025-12-29' // segunda-feira = semana de índice 0

const t = (id, nome, tipo, peso, icone, itens) => [id, { id, nome, tipo, peso, icone, itens }]

export const TAREFAS = Object.fromEntries([
  t('louca', 'Louça e fogão', 'diaria', 2, 'kitchen', [
    'Lavar a louça', 'Limpar o fogão', 'Guardar a louça',
  ]),
  t('banheiro-dia', 'Banheiro do dia', 'diaria', 1, 'bath', [
    'Lavar o vaso', 'Limpar a pia, principalmente o ralinho',
  ]),
  t('roupa-lavar', 'Roupa: lavar', 'semanal', 2, 'washer', [
    'Pegar todas as roupas sujas', 'Separar', 'Lavar', 'Pendurar',
  ]),
  t('roupa-guardar', 'Roupa: recolher e guardar', 'semanal', 2, 'washer', [
    'Recolher', 'Dobrar', 'Guardar',
  ]),
  t('quarto', 'Quarto', 'semanal', 2, 'bed', [
    'Tirar o pó', 'Trocar o forro da cama', 'Varrer', 'Passar pano',
    'Colocar no lugar os itens que estiverem fora',
  ]),
  t('sala-closet', 'Sala/Closet', 'semanal', 2, 'sofa', [
    'Limpar o mofo', 'Varrer', 'Passar pano', 'Colocar os itens no lugar',
  ]),
  t('jantar', 'Sala de jantar', 'semanal', 1, 'sofa', [
    'Limpar a mesa e as cadeiras', 'Tirar o pó', 'Varrer', 'Passar pano',
  ]),
  t('cozinha-completa', 'Cozinha completa', 'semanal', 3, 'kitchen', [
    'Tirar o pó dos armários', 'Tirar comidas estragadas da geladeira e demais espaços',
    'Varrer', 'Passar pano',
  ]),
  t('banheiro-completo', 'Banheiro completo', 'semanal', 2, 'bath', [
    'Lavar o vaso', 'Limpar a pia e o ralinho', 'Limpar o box e os cantos que enchem de sujeira',
    'Jogar fora produtos vazios', 'Varrer', 'Passar pano',
  ]),
  t('escritorio', 'Escritório', 'semanal', 1, 'desk', [
    'Tirar o pó', 'Organizar', 'Varrer',
  ]),
  t('garagem', 'Garagem', 'semanal', 2, 'car', [
    'Varrer', 'Limpar a mesa', 'Esfregar e secar',
  ]),
])

// Grade base (índice de semana par), de segunda (0) a sexta (4).
const GRADE = [
  { ela: ['louca', 'roupa-lavar'], andre: ['banheiro-dia', 'quarto'] },
  { ela: ['banheiro-dia', 'sala-closet'], andre: ['louca', 'roupa-guardar'] },
  { ela: ['louca', 'cozinha-completa'], andre: ['banheiro-dia', 'escritorio'] },
  { ela: ['banheiro-dia', 'jantar'], andre: ['louca', 'banheiro-completo'] },
  { ela: ['louca', 'garagem'], andre: ['banheiro-dia'] },
]

const pad = n => String(n).padStart(2, '0')

export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const dayNumber = key => {
  const [y, m, d] = key.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + n))
}

// 0 = segunda ... 6 = domingo
const weekday = key => (dayNumber(key) + 3) % 7

export function weekIndex(key) {
  return Math.floor((dayNumber(key) - dayNumber(ANCORA)) / 7)
}

export function isSwapWeek(key) {
  return Math.abs(weekIndex(key) % 2) === 1
}

export function weekDays(key) {
  const monday = addDays(key, -weekday(key))
  return [0, 1, 2, 3, 4].map(i => addDays(monday, i))
}

export function dayAssignments(key) {
  const wd = weekday(key)
  if (wd > 4) return null
  const { ela, andre } = GRADE[wd]
  return isSwapWeek(key) ? { ela: andre, andre: ela } : { ela, andre }
}

export function taskDocId(key, taskId) {
  return `${key}_${taskId}`
}

export function overdue(todayKey, doneIds) {
  const out = []
  for (const dateKey of weekDays(todayKey)) {
    if (dateKey >= todayKey) break
    const a = dayAssignments(dateKey)
    for (const person of ['ela', 'andre']) {
      for (const taskId of a[person]) {
        if (!doneIds.has(taskDocId(dateKey, taskId))) out.push({ dateKey, person, taskId })
      }
    }
  }
  return out
}

export function weekLoad(key) {
  const load = { ela: 0, andre: 0 }
  for (const d of weekDays(key)) {
    const a = dayAssignments(d)
    for (const p of ['ela', 'andre']) for (const id of a[p]) load[p] += TAREFAS[id].peso
  }
  return load
}
