# Fase 2 (parte A): catálogo e estoque no painel

## Como aplicar
1. Extraia este zip DENTRO da pasta do projeto, aceitando substituir os arquivos que já existem
   (`layout.tsx` e `page.tsx` do painel, e as páginas "em breve" de produtos, coleções e estoque).
2. No Supabase (SQL Editor), rode `supabase/migrations/0004_catalog_admin.sql`.
3. No PowerShell: `npm run typecheck` e `npm run build`. Se aparecer erro, mande o texto.
4. Crie uma branch, faça commit, abra o PR e faça o merge. Aguarde o deploy.

## O que entra
- Categorias: criar, renomear, ordenar, ativar e excluir.
- Coleções: criar, editar, agendar lançamento (horário de Brasília), vincular produtos.
- Produtos: cadastro completo, preço e preço promocional, status, duplicar, ações em lote.
- Variantes (tamanho x cor), com alerta de estoque baixo.
- Fotos: envio direto para o Supabase Storage, ordem, descrição e exclusão.
- Estoque: entrada, saída e ajuste com histórico, e filtros de estoque baixo e zerado.
- Dashboard com produtos publicados, estoque baixo e sem estoque.

## Teste sugerido
1. Categorias: confira as 6 criadas e adicione uma de teste.
2. Produto de teste: código `TESTE-001`, preço 10,00. Adicione a variante M / Preto com estoque 5.
3. Envie 1 foto e mude o status para Publicado.
4. Estoque: registre uma saída de 2 e veja o saldo e o histórico.
5. Duplique o produto e exclua o teste depois (marque na lista e use "Excluir"; produtos com
   histórico de estoque não podem ser excluídos, use "Arquivar").
