# Fase 2, parte B1: vitrine, página de produto e carrinho

## Como aplicar (PowerShell, DENTRO da pasta do projeto, onde está o package.json)
1. Coloque o arquivo arcano-b1.zip nessa pasta.
2. Rode: Expand-Archive -Path .\arcano-b1.zip -DestinationPath . -Force
3. Confira: Test-Path .\src\lib\cart.ts   (deve responder True)
4. git checkout -b fase2b1-loja
   git add -A
   git commit -m "Fase 2 B1: vitrine, produto e carrinho"
   git push -u origin fase2b1-loja
5. No GitHub: abra o Pull Request, faça o merge no main e aguarde o deploy.
6. Apague o arcano-b1.zip da pasta (ou não o inclua no commit).

## O que entra
- /colecoes e /colecoes/[endereço]: coleções publicadas e as peças de cada uma.
- /loja: todas as peças publicadas, com filtro por categoria.
- /produto/[endereço]: fotos, preço (e promoção), descrição, composição, guia de medidas,
  escolha de tamanho e cor com aviso de estoque e botão de adicionar ao carrinho.
- /carrinho: itens, quantidades, remover e subtotal. Preço e estoque vêm sempre do banco.
- Cabeçalho com Coleções, Peças e Carrinho (com a contagem de itens).

## O que ainda NÃO existe (próximas etapas)
- Login de compradores, carrinho salvo na conta e favoritos.
- Checkout, frete, cupom e pagamento.

## Atenção
- Peça com status Publicado já aparece em /loja e em /produto/..., mesmo com a página
  de pré-lançamento no ar. Para esconder, deixe o produto como Rascunho.
- Não precisa rodar nada novo no Supabase.
