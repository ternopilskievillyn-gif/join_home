# Inventário da Casa

App web para saber **onde cada coisa da casa está guardada**.

Você organiza tudo em uma árvore livre de pastas (Casa → Cozinha → Armário) e cadastra os itens com a quantidade ou a localização exata. Uma busca no topo responde "onde está a carteira?" mostrando o caminho completo.

## Exemplo

```
Casa
├── Cozinha
│   └── Armário
│       ├── Arroz: meio pacote
│       └── Feijão: 3 pacotes fechados
└── Quarto
    └── Sapateira
        └── Ferro de passar: último compartimento
```

Buscar `ferro` mostra: **Ferro de passar — último compartimento** em *Casa › Quarto › Sapateira*.

## Funcionalidades

- Pastas dentro de pastas, em qualquer profundidade.
- Itens com nome, quantidade/observação em texto livre (ex.: "3 pacotes fechados") e notas.
- Criar, editar, mover e excluir pastas e itens. Excluir uma pasta apaga tudo que está dentro dela, com confirmação que mostra quantos itens serão removidos.
- Busca por nome, quantidade e notas, sem diferenciar acentos nem maiúsculas ("cafe" encontra "Café"). Cada resultado mostra o caminho completo.
- Sem login: quem tiver o link usa o app. Por isso o endereço não deve ser divulgado.
- Dados em tempo real, com cache offline do Firestore.
- Interface pensada para celular, com tema claro e escuro automático.

## Cronograma de limpeza

Em `/limpeza` (ícone de vassoura no topo) fica o cronograma de segunda a sexta, dividido entre os dois moradores, com fim de semana livre.

- Manutenção diária (louça + fogão, banheiro) alterna entre os dois a cada dia; cada um também faz uma faxina semanal por dia.
- Os lados se invertem a cada semana, automaticamente (contagem contínua de semanas desde 29/12/2025).
- Aba **Hoje**: tarefas dos dois com checklist, botão de marcar como feita e lista de atrasadas. Aba **Semana**: grade seg–sex.
- "Sou ..." é escolhido uma vez e salvo no navegador; as marcações ficam na coleção `limpeza` do Firestore e aparecem em tempo real para os dois.
- Para mudar nomes, tarefas, pesos ou a grade dos dias, edite `src/lib/cronograma.js`.
- As regras novas precisam ser publicadas: `npx firebase-tools deploy --only firestore:rules`.

## Compras

Em `/compras` (ícone de carrinho no topo) ficam as listas de compras, compartilhadas em tempo real.

- Crie várias listas, cada uma com uma categoria (Mercado, Casa, Farmácia, Outros).
- Ao digitar um item, o app mostra se ele já existe no inventário ("Já tem: meio pacote · Cozinha › Armário"). A conferência é só leitura.
- Itens de listas anteriores aparecem como sugestões de um toque.
- Marque o que foi comprado; "Limpar marcados" remove os riscados.
- Dados nas coleções `listas` e `compras_itens`. As regras novas precisam ser publicadas: `npx firebase-tools deploy --only firestore:rules`.

## Tecnologias

React 18, Vite, React Router, Firebase (Firestore e Hosting) e Vitest.

## Como os dados são guardados

Uma coleção `nodes` no Firestore. Cada documento é uma pasta ou um item:

```
{ type: "folder" | "item", name, parentId (null = raiz), quantity, notes, createdAt, updatedAt }
```

O caminho não é gravado: é calculado a partir de `parentId`. Assim, renomear ou mover uma pasta não exige reescrever os filhos.

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha com a config do seu projeto Firebase
npm run dev
```

Testes: `npm test`

## Configurar o Firebase e publicar

1. No [console do Firebase](https://console.firebase.google.com), crie um projeto, crie o banco **Firestore** e registre um app web. Copie o `firebaseConfig` para o `.env`.
2. `npx firebase-tools login` e `npx firebase-tools use --add` para vincular o projeto.
3. Publique: `npm run build && npx firebase-tools deploy`.

**Segurança:** as regras em `firestore.rules` liberam leitura e escrita para qualquer pessoa com o link, com limites de tamanho nos campos. Para restringir a um usuário, é preciso reativar o login com Google e trocar as regras por uma checagem de `request.auth.uid`.

## Estrutura

```
src/lib/tree.js       caminho, filhos, descendentes, validação de destino (puro, testado)
src/lib/search.js     busca sem acentos com caminho completo (puro, testado)
src/lib/nodesApi.js   criar, editar e excluir no Firestore
src/hooks/useNodes.js dados em tempo real
src/components/       telas e diálogos
firestore.rules       regras de segurança (acesso aberto, com validação)
docs/superpowers/     spec de design e plano de implementação
```
