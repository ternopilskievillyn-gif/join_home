# Compras (listas de compras) — design curto

## Intenção
O casal não sabe o que já tem em casa e esquece de comprar coisas quando chega ao mercado. A feature adiciona uma área **Compras** com várias listas (comida, farmácia, casa etc.), compartilhadas em tempo real entre os dois celulares, que conferem o que já existe no inventário.

## Objetivos
- Criar, renomear e excluir listas, cada uma com uma categoria (ícone).
- Adicionar itens rapidamente na hora em que lembram; riscar no mercado; o outro celular vê na hora.
- Ao digitar um item, mostrar se já existe no inventário (quantidade e caminho), para decidir se compra.
- Sugestões de itens de listas anteriores, com um toque.

## Não objetivos
- Atualizar o inventário automaticamente ao comprar (abordagem C, rejeitada: quantidade em texto livre torna isso frágil).
- Preços, quantidades numéricas, login, notificações.

## Antiobjetivo
A conferência com o inventário atrapalhar a digitação ou alterar dados do inventário (é somente leitura).

## Abordagens consideradas
A) Listas simples (não resolve "o que já tem"). **B) Listas + conferência com inventário + sugestões (escolhida).** C) Integração completa com atualização do inventário (rejeitada por ora).

## Design
- Rota `/compras` (lista de listas) e `/compras/:id` (uma lista). Ícone de carrinho na barra de cima, ao lado da vassoura.
- Firestore: coleção `listas` `{ name, category, createdAt, updatedAt }` e coleção `compras_itens` `{ listId, name, done, createdAt }`. Excluir lista apaga seus itens (em lotes, itens primeiro). Regras novas com validação, mesmo padrão do inventário.
- Categorias fixas: Mercado, Casa, Farmácia, Outros (cada uma com ícone SVG).
- Lista: itens pendentes no alto, marcados embaixo; botão "Limpar marcados"; contador "3 de 8".
- Conferência: função pura `inventoryMatches(nodes, itemName)` reutiliza `normalize`/`searchNodes` de `search.js`, restrita a nós do tipo item, até 2 resultados, mostrando quantidade e caminho. Aparece enquanto digita e junto ao item na lista.
- Sugestões: nomes de itens (case/acento normalizados) das listas existentes, mais frequentes primeiro, excluindo os já presentes na lista aberta, até 8.
- Lógica pura com testes (Vitest); UI sem teste automatizado (como no resto do app).

## Decisões minhas (não confirmadas por você)
- Categorias fixas em vez de livres, só para dar ícone.
- Sugestões vêm só das listas existentes: excluir uma lista apaga também a memória dela.
- Duplicados: adicionar um item que já está pendente na lista mostra aviso em vez de duplicar.
- Evitar nomes de estilo CSS já usados (a Limpeza sobrescreveu `.chip`; já corrigido).

## Deixado para quem constrói
Visual dentro do tema, textos, nomes de componentes.
