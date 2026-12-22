# Cronograma de limpeza da casa — design curto

## Intenção
O casal demora para limpar a casa e acaba fazendo um mutirão quando já está muito suja. A feature cria um cronograma justo, de segunda a sexta, que divide as tarefas entre os dois (a usuária e o André) para a casa ficar sempre limpa. Fim de semana livre.

## Objetivos
- Divisão justa por **esforço** (peso), não só por contagem de tarefas.
- Revezamento semanal: semana ímpar e semana par têm os lados invertidos, automaticamente pelo calendário.
- Manutenção diária (louça + fogão; banheiro) alternando entre os dois a cada dia.
- Cada tarefa mostra seu checklist (o que inclui).
- Marcar como feita, visível em tempo real para os dois. Tarefa não feita fica como atrasada.

## Não objetivos
- Login/contas, notificações push, tarefas personalizáveis pela interface, histórico/estatísticas.

## Antiobjetivo
Um dos dois ficar sempre com as tarefas piores ou o app exigir configuração toda semana.

## Restrições
- App existente: React 18 + Vite + Firebase (Firestore), sem login, regras abertas validadas. Mobile first, tema branco e amarelo, ícones SVG em `Icons.jsx`.
- O inventário existente não pode ser afetado.

## Abordagens consideradas
1. **Semana fixa** (rejeitada): um dos dois fica sempre com as piores tarefas.
2. **Revezamento semanal com tarefas e dias definidos em código** (escolhida): justo ao longo do tempo, sem configuração recorrente; ajustes de dias/pesos são uma edição de arquivo.
3. **Cronograma editável pela interface** (rejeitada por ora): mais flexível, mas muito mais código para um uso de 2 pessoas.

## Design
- **Semana 1** (a semana seguinte inverte os lados):

```
         Pessoa A                          Pessoa B
Seg   Louça+fogão · Roupa (lavar)       Banheiro · Quarto
Ter   Banheiro · Sala/Closet            Louça+fogão · Roupa (recolher, dobrar, guardar)
Qua   Louça+fogão · Cozinha completa    Banheiro · Escritório
Qui   Banheiro · Sala de jantar         Louça+fogão · Banheiro completo
Sex   Louça+fogão · Garagem             Banheiro · (dia leve)
```
- `src/lib/cronograma.js`: tarefas (id, nome, checklist, peso), grade da semana 1 e funções puras: paridade da semana (contagem contínua, ver decisões), quem faz o quê numa data, atrasos. Com testes (Vitest).
- Firestore: coleção `limpeza`, um documento por tarefa feita no dia, com id determinístico `AAAA-MM-DD_tarefa` (marcar/desmarcar idempotente). Campos: `date`, `taskId`, `doneBy`, `doneAt`. Regras novas com validação de campos, mesmo padrão do inventário.
- UI: nova aba "Limpeza" ao lado do inventário. Subtelas "Hoje" (tarefas dos dois, checklist, marcar) e "Semana" (grade, hoje destacado, atrasadas marcadas). "Sou eu" escolhido uma vez e salvo no `localStorage`.
- Nomes: o do André e o da usuária, configurados em um único lugar no código.

## Decisões minhas (não confirmadas por você)
- Paridade da semana: contagem contínua de semanas desde a segunda-feira 2025-12-29 (índice 0). Índice par = grade como escrita acima; índice ímpar = lados invertidos. Não usa semana ISO, que tem 53 semanas em alguns anos (2026) e quebraria o revezamento na virada do ano. Hoje (2026-12-22) é índice 51, então esta semana já é a invertida.
- Atrasada = tarefa de dia anterior, dentro da semana corrente, não marcada.
- Nome da usuária: placeholder até ela informar.

## Deixado para quem constrói
Estilo visual dentro do tema existente, textos, nomes de componentes, detalhes de testes.
