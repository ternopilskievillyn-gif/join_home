# Cronograma de Limpeza Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar ao app uma área "Limpeza" com cronograma semanal (seg–sex) que divide as tarefas da casa entre a usuária e o André, com revezamento semanal e marcação de tarefas feitas em tempo real.

**Architecture:** Lógica pura de calendário em `src/lib/cronograma.js` (testada com Vitest). Tarefas concluídas ficam na coleção Firestore `limpeza` (um doc por tarefa/dia, id determinístico). UI em uma rota nova `/limpeza` com abas "Hoje" e "Semana"; identidade "sou eu" no `localStorage`.

**Tech Stack:** React 18, Vite, React Router 6, Firebase Firestore 10, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-cronograma-limpeza-design.md`

## Global Constraints

- Idioma da interface: pt-BR com acentuação correta.
- Dias úteis = segunda a sexta. Sábado e domingo: "fim de semana livre", sem tarefas.
- Pessoas: chaves `'ela'` e `'andre'`. Nomes exibidos em um único objeto `NOMES` em `cronograma.js` (`ela: 'Esposa'` é placeholder; `andre: 'André'`).
- Âncora da paridade: segunda-feira `2025-12-29` = índice de semana 0. Índice par = grade base; índice ímpar = lados invertidos. Não usar semana ISO.
- Datas são strings locais `AAAA-MM-DD` (nunca UTC via `toISOString`).
- Id do documento de conclusão: `${dateKey}_${taskId}`; coleção `limpeza`; campos `date`, `taskId`, `doneBy`, `doneAt`.
- Não alterar a coleção `nodes` nem as regras dela. Usar o tema existente (`--yellow`, `--line` etc.) e ícones SVG de `Icons.jsx`.
- Atrasada = tarefa de dia útil anterior, na mesma semana (seg–dom) de hoje, não marcada. Na segunda-feira nada é atrasado.

## Review Focus

- Virada de ano / ano com 53 semanas: `2026-12-28` (índice 52) e `2027-01-04` (índice 53) têm paridades diferentes.
- Sábado/domingo: sem tarefas; atrasadas mostram a semana útil que acabou de terminar.
- Data local às 23:30: a chave do dia é a local, não UTC.
- Marcar duas vezes / desmarcar: idempotente (mesmo id), desmarcar apaga o doc.
- Quem não escolheu "sou eu": o app mostra o seletor e não deixa marcar até escolher.
- Totais de peso: iguais entre os dois ao somar duas semanas consecutivas (numa semana isolada diferem: 18 × 14).

---

### Task 1: Lógica do cronograma

**Files:**
- Create: `src/lib/cronograma.js`
- Test: `src/lib/cronograma.test.js`

**Interfaces:**
- Produces (todas exportadas de `src/lib/cronograma.js`):
  - `NOMES: { ela: string, andre: string }`
  - `TAREFAS: Record<string, { id: string, nome: string, tipo: 'diaria'|'semanal', peso: number, itens: string[], icone: string }>` — ids: `louca`, `banheiro-dia`, `roupa-lavar`, `roupa-guardar`, `quarto`, `sala-closet`, `jantar`, `cozinha-completa`, `banheiro-completo`, `escritorio`, `garagem`. `icone` é um nome de ícone de `Icons.jsx` (`kitchen`, `bath`, `washer`, `bed`, `sofa`, `desk`, `car`).
  - `toDateKey(date: Date): string`
  - `weekIndex(dateKey: string): number`
  - `isSwapWeek(dateKey: string): boolean`
  - `weekDays(dateKey: string): string[]` — as 5 chaves seg–sex da semana (seg–dom) que contém a data
  - `dayAssignments(dateKey: string): { ela: string[], andre: string[] } | null` — `null` em sáb/dom
  - `taskDocId(dateKey: string, taskId: string): string`
  - `overdue(todayKey: string, doneIds: Set<string>): Array<{ dateKey: string, person: 'ela'|'andre', taskId: string }>`
  - `weekLoad(dateKey: string): { ela: number, andre: number }` — soma de `peso` por pessoa na semana

- [ ] **Step 1: Escrever os testes que falham** em `src/lib/cronograma.test.js`, com estes casos exatos:
  - `weekIndex`: `'2025-12-29'`→0, `'2026-01-04'`→0, `'2026-01-05'`→1, `'2026-12-22'`→51, `'2026-12-28'`→52, `'2027-01-04'`→53.
  - `isSwapWeek`: `'2026-12-22'` true; `'2026-12-14'` false; `'2026-12-28'` false e `'2027-01-04'` true (virada de ano).
  - `toDateKey(new Date(2026, 11, 22, 23, 30))` → `'2026-12-22'`.
  - `weekDays('2026-12-23')` e `weekDays('2026-12-27')` (domingo) → `['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25']`.
  - `dayAssignments('2026-12-14')` (seg, não invertida) → `{ ela: ['louca','roupa-lavar'], andre: ['banheiro-dia','quarto'] }`; `dayAssignments('2026-12-21')` (seg, invertida) → `{ ela: ['banheiro-dia','quarto'], andre: ['louca','roupa-lavar'] }`; `dayAssignments('2026-12-26')` e `'2026-12-27'` → `null`.
  - Grade base completa (semana não invertida, `2026-12-14` a `2026-12-18`), ela/andre: Seg `[louca, roupa-lavar]`/`[banheiro-dia, quarto]`; Ter `[banheiro-dia, sala-closet]`/`[louca, roupa-guardar]`; Qua `[louca, cozinha-completa]`/`[banheiro-dia, escritorio]`; Qui `[banheiro-dia, jantar]`/`[louca, banheiro-completo]`; Sex `[louca, garagem]`/`[banheiro-dia]`.
  - Toda tarefa listada na grade existe em `TAREFAS` e `TAREFAS.roupa-lavar.itens` contém "separar" (checklist vem da descrição da usuária).
  - `taskDocId('2026-12-22','louca')` → `'2026-12-22_louca'`.
  - `overdue('2026-12-23', new Set(['2026-12-21_louca']))`: não contém `{dateKey:'2026-12-21', taskId:'louca'}`, contém `{dateKey:'2026-12-21', person:'ela', taskId:'banheiro-dia'}` (semana invertida), não contém nenhum item de `2026-12-23`; `overdue('2026-12-21', new Set())` → `[]`; `overdue('2026-12-26', new Set())` tem 5 dias de itens (sábado mostra a semana útil toda).
  - `weekLoad('2026-12-14')` → `{ ela: 18, andre: 14 }`; `weekLoad('2026-12-21')` → `{ ela: 14, andre: 18 }`.
- [ ] **Step 2: Rodar e ver falhar:** `npx vitest run src/lib/cronograma.test.js` — Expected: FAIL (módulo não existe).
- [ ] **Step 3: Implementar `src/lib/cronograma.js`** com as assinaturas acima. Pesos: louca 2, banheiro-dia 1, roupa-lavar 2, roupa-guardar 2, quarto 2, sala-closet 2, jantar 1, cozinha-completa 3, banheiro-completo 2, escritorio 1, garagem 2. Checklists (`itens`) a partir da descrição da usuária, ex.: `louca`: lavar a louça, limpar o fogão, guardar a louça; `banheiro-dia`: lavar o vaso, limpar a pia (principalmente o ralinho); `banheiro-completo`: vaso, pia e ralinho, box e cantos que enchem de sujeira, jogar produtos vazios, varrer, passar pano; `cozinha-completa`: tirar pó dos armários, tirar comidas estragadas da geladeira e demais espaços, varrer, passar pano; `roupa-lavar`: pegar todas as roupas sujas, separar, lavar, pendurar; `roupa-guardar`: recolher, dobrar, guardar; `quarto`: tirar pó, trocar o forro da cama, varrer, passar pano, colocar itens fora do lugar no lugar; `sala-closet`: limpar mofo, varrer, passar pano, colocar itens no lugar; `jantar`: limpar mesa e cadeiras, tirar pó, varrer, passar pano; `escritorio`: limpar o escritório (pó, organizar, varrer); `garagem`: varrer, limpar a mesa, esfregar e secar. Índice de semana: dias entre a âncora e a data via `Date.UTC` (sem DST), `Math.floor(dias / 7)`. Trocar lados quando o índice é ímpar.
- [ ] **Step 4: Rodar e ver passar:** `npx vitest run src/lib/cronograma.test.js` — Expected: PASS, todos os casos.
- [ ] **Step 5: Commit**
```bash
git add src/lib/cronograma.js src/lib/cronograma.test.js
git commit -m "feat: lógica do cronograma de limpeza"
```

---

### Task 2: Dados (regras do Firestore, API e hook)

**Files:**
- Modify: `firestore.rules` (adicionar `match /limpeza/{id}`; manter `nodes` intacto)
- Create: `src/lib/limpezaApi.js`
- Create: `src/hooks/useLimpeza.js`

**Interfaces:**
- Consumes: `taskDocId`, de `src/lib/cronograma.js` (Task 1).
- Produces:
  - `setTarefaFeita(dateKey: string, taskId: string, person: 'ela'|'andre', done: boolean): Promise<void>` em `limpezaApi.js` — `done` true: `setDoc` de `limpeza/{taskDocId}` com `{date, taskId, doneBy, doneAt: serverTimestamp()}`; false: `deleteDoc`.
  - `useLimpeza(): { done: Map<string, { doneBy: string }>, loading: boolean, error: Error | null }` em `useLimpeza.js` — chave do `Map` é o id do doc (`dateKey_taskId`); usa `onSnapshot` na coleção `limpeza`, mesmo padrão de `useNodes.js`.

- [ ] **Step 1: Regras.** Em `firestore.rules`, dentro de `match /databases/{database}/documents`, adicionar `match /limpeza/{id}` com `allow read, delete: if true;` e `allow create, update:` exigindo `date` string de 10 caracteres, `taskId` string de 1 a 50 caracteres, `doneBy in ["ela","andre"]` e `id == date + "_" + taskId`.
- [ ] **Step 2: Implementar** `limpezaApi.js` e `useLimpeza.js` conforme Interfaces.
- [ ] **Step 3: Verificar:** `npm run build` — Expected: build conclui sem erros. (As regras não têm teste automatizado neste projeto; ver Step 4.)
- [ ] **Step 4: Aviso de publicação.** Registrar no resumo final ao usuário que as regras novas só valem após `npx firebase-tools deploy --only firestore:rules`; **não executar o deploy**, é ação externa que o usuário decide.
- [ ] **Step 5: Commit**
```bash
git add firestore.rules src/lib/limpezaApi.js src/hooks/useLimpeza.js
git commit -m "feat: dados da limpeza no Firestore"
```

---

### Task 3: Interface (rota, abas Hoje/Semana, identidade)

**Files:**
- Modify: `src/components/Icons.jsx` (adicionar ícones `broom` e `check` em `P`; não mexer em `KEYWORDS`)
- Modify: `src/App.jsx` (rota `/limpeza`; link na topbar com ícone `broom`, `aria-label="Limpeza"`; busca do inventário continua só no inventário)
- Create: `src/hooks/useEu.js` — `useEu(): [eu: 'ela'|'andre'|null, setEu: (p) => void]`, persistido em `localStorage` na chave `limpeza-eu`
- Create: `src/components/LimpezaPage.jsx` — carrega `useLimpeza()`, mostra o seletor "Quem é você?" (dois botões com `NOMES`) quando `eu` é null, abas "Hoje" | "Semana"
- Create: `src/components/LimpezaHoje.jsx` — em dia útil: duas seções (a de `eu` primeiro) com cartões de tarefa (ícone, nome, checklist, botão marcar/desmarcar → `setTarefaFeita`), mais lista "Atrasadas" via `overdue`; em sáb/dom: mensagem "Fim de semana livre" e as atrasadas, se houver. Marcar fica desabilitado com `eu` null.
- Create: `src/components/LimpezaSemana.jsx` — grade seg–sex × duas pessoas, hoje destacado, tarefas feitas riscadas com `check`, atrasadas em `--danger`
- Modify: `src/styles.css` — estilos novos usando as variáveis existentes
- Modify: `README.md` — seção "Cronograma de limpeza" (o que faz, nota de que `firestore.rules` precisa ser publicado, como mudar nomes/dias em `cronograma.js`)

**Interfaces:**
- Consumes: de `cronograma.js`: `NOMES`, `TAREFAS`, `toDateKey`, `weekDays`, `dayAssignments`, `taskDocId`, `overdue`; de `limpezaApi.js`: `setTarefaFeita`; de `useLimpeza.js`: `useLimpeza`.
- Produces: rota `/limpeza`; sem API para outras tarefas.

- [ ] **Step 1: Ícones e rota.** Adicionar `broom` e `check` (stroke, viewBox 24, mesmo estilo dos existentes). Registrar `<Route path="/limpeza" element={<LimpezaPage />} />` em `App.jsx` e o link na topbar. Verificar com `npm run build`.
- [ ] **Step 2: Identidade e página.** Implementar `useEu` e `LimpezaPage` (seletor, abas).
- [ ] **Step 3: Aba Hoje.** Implementar `LimpezaHoje` conforme descrição acima; erros de `setTarefaFeita` aparecem como texto `.error` na tela (padrão do app).
- [ ] **Step 4: Aba Semana.** Implementar `LimpezaSemana`.
- [ ] **Step 5: Estilos e README.** Layout mobile first, alvos de toque ≥ 44px, contraste do tema amarelo/branco.
- [ ] **Step 6: Verificar tudo:** `npm test` — Expected: todos os testes passam (os 2 arquivos antigos + `cronograma.test.js`); `npm run build` — Expected: sem erros.
- [ ] **Step 7: Verificação manual.** `npm run dev`, abrir `/limpeza` em tela de celular: escolher "sou eu", marcar e desmarcar uma tarefa, confirmar que a marcação aparece na aba Semana e em uma segunda aba do navegador; confirmar o inventário (`/`) intacto. Se não for possível testar contra o Firebase real (sem `.env` ou regras ainda não publicadas), dizer isso explicitamente em vez de afirmar que funciona.
- [ ] **Step 8: Commit**
```bash
git add src README.md
git commit -m "feat: telas do cronograma de limpeza"
```

---

## Self-Review

- Cobertura do design: tarefas e checklists (T1), revezamento e paridade (T1), atrasadas (T1/T3), coleção e regras (T2), abas Hoje/Semana e "sou eu" (T3), nomes em um lugar (T1 `NOMES`). Sem lacunas.
- Consistência de nomes: `taskDocId`, `setTarefaFeita`, `useLimpeza`, `dayAssignments`, `overdue`, `weekDays` iguais entre tarefas.
- Cada linha do Review Focus tem teste na T1, exceto "sem `eu`" e "marcar idempotente", cobertos por T2/T3 (id determinístico; botão desabilitado) e pela verificação manual.
