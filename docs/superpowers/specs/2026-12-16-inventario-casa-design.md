# Inventário da Casa — Design

Data: 2026-12-16

## Objetivo

App web hospedado no Firebase para saber onde cada coisa da casa está guardada. O usuário organiza tudo em uma árvore livre de pastas (ex.: Casa → Cozinha → Armário), registra itens com quantidade/observação e usa uma busca no menu principal que mostra o caminho completo de cada resultado.

Exemplos:
- Casa → Cozinha → Armário: "Arroz: meio pacote"; "Feijão: 3 pacotes fechados"
- Casa → Quarto → Sapateira: "Ferro de passar: último compartimento"
- Busca por "carteira" → mostra o cômodo e o local onde está.

## Decisões

- **Acesso:** login com Google, somente o dono (um único UID autorizado).
- **Hierarquia:** árvore livre, com pastas dentro de pastas em qualquer profundidade; itens dentro de qualquer pasta.
- **Stack:** React + Vite, Firebase Auth (Google), Firestore, Firebase Hosting.
- **Busca:** feita no navegador sobre os dados já carregados.
- **Layout:** mobile-first, tema claro/escuro automático, alvos de toque grandes.

## Arquitetura

SPA com `react-router`. O `firebase.json` redireciona todas as rotas para `index.html`; o build vai para `dist/`.

### Telas

- **Login:** botão "Entrar com Google". Usuário com UID diferente do autorizado vê "acesso negado", com o UID exibido para configuração.
- **Início:** barra de busca fixa no topo, lista das pastas raiz e botão "Nova pasta".
- **Pasta (`/pasta/:id`):** breadcrumb, subpastas e itens da pasta. Criar subpasta/item, editar, mover e excluir.
- **Resultados da busca:** nome do item/pasta + caminho completo ("Casa › Quarto › Sapateira"); clicar abre a pasta onde ele está.

### Unidades de código

- `firebase.js`: inicialização do app a partir de variáveis `VITE_*`.
- `useAuth`: estado de login e logout.
- `nodesStore`: assina a coleção `nodes` em tempo real e expõe `nodes`, `create`, `update`, `remove`.
- `tree.js` (funções puras): caminho de um nó, filhos de um nó, descendentes (para exclusão em cascata), validação de movimento (impede mover uma pasta para dentro de si mesma).
- `search.js` (função pura): normaliza texto (sem acentos, sem diferenciar maiúsculas) e filtra por `name` e `notes`/`quantity`.
- Componentes: `SearchBar`, `Breadcrumb`, `FolderView`, `NodeForm`, `ConfirmDialog`.

## Modelo de dados

Coleção `nodes`:

```
{
  type: "folder" | "item",
  name: string,            // obrigatório, não vazio
  parentId: string | null, // null = pasta raiz
  quantity: string,        // texto livre, apenas em item (ex.: "3 pacotes fechados")
  notes: string,           // opcional
  createdAt, updatedAt
}
```

- O caminho NÃO é gravado; é calculado a partir de `parentId` na árvore em memória. Renomear ou mover uma pasta não exige reescrever os filhos.
- Mover um nó altera apenas `parentId`.
- O app assina a coleção inteira (`onSnapshot`) com cache offline do Firestore. Árvore e busca rodam em memória.
- Excluir uma pasta apaga a pasta e todos os descendentes, após confirmação que informa quantos itens serão removidos (batch writes, em lotes de até 500).

## Segurança

Regras do Firestore:

```
match /nodes/{id} {
  allow read: if request.auth != null && request.auth.uid == "<SEU_UID>";
  allow write: if request.auth != null && request.auth.uid == "<SEU_UID>"
               && request.resource.data.type in ["folder", "item"]
               && request.resource.data.name is string
               && request.resource.data.name.size() > 0;
}
```

(`write` também cobre delete; a checagem de `request.resource` só se aplica a create/update, então a regra de delete é separada na implementação.)

O UID só é conhecido após o primeiro login: o placeholder é substituído uma vez, usando o UID mostrado na tela de acesso negado. O cliente também impede nome vazio e `parentId` inexistente.

## Deploy

1. Criar projeto no console do Firebase, ativar Auth (Google) e Firestore, registrar app web.
2. Colocar o `firebaseConfig` em `.env` (fora do git).
3. `firebase login` (interativo, executado pelo usuário), `firebase init`.
4. `npm run build && firebase deploy` publica Hosting e regras do Firestore.

## Testes

Vitest para `search.js` e `tree.js` (caminho, descendentes, cascata, bloqueio de movimento circular, busca com acentos).

## Fora de escopo (YAGNI)

Fotos dos itens, múltiplos usuários, histórico de alterações, controle de estoque numérico, exportação.
