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
- Login com Google restrito ao dono: só o seu UID lê e escreve.
- Dados em tempo real, com cache offline do Firestore.
- Interface pensada para celular, com tema claro e escuro automático.

## Tecnologias

React 18, Vite, React Router, Firebase (Authentication, Firestore e Hosting) e Vitest.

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

1. No [console do Firebase](https://console.firebase.google.com), crie um projeto, ative **Authentication → Google** e o **Firestore**, e registre um app web. Copie o `firebaseConfig` para o `.env`.
2. `npx firebase-tools login` e `npx firebase-tools use --add` para vincular o projeto.
3. Publique uma primeira vez: `npm run build && npx firebase-tools deploy`.
4. Abra o site e entre com Google. A tela "Acesso negado" mostra o seu **UID**.
5. Coloque o UID em `VITE_OWNER_UID` no `.env` e no lugar de `SEU_UID` em `firestore.rules`.
6. Publique de novo: `npm run build && npx firebase-tools deploy`.

Enquanto `SEU_UID` não for trocado, as regras negam todo acesso.

## Estrutura

```
src/lib/tree.js       caminho, filhos, descendentes, validação de destino (puro, testado)
src/lib/search.js     busca sem acentos com caminho completo (puro, testado)
src/lib/nodesApi.js   criar, editar e excluir no Firestore
src/hooks/            useAuth (login) e useNodes (dados em tempo real)
src/components/       telas e diálogos
firestore.rules       regras de segurança (só o dono)
docs/superpowers/     spec de design e plano de implementação
```
