# Fase 2, parte B2: contas de comprador

## Antes de aplicar: Supabase (Authentication)
1. URL Configuration > Site URL: https://originarcano.walysonandradeeee.workers.dev
2. URL Configuration > Redirect URLs: adicione https://originarcano.walysonandradeeee.workers.dev/*
3. Providers > Email: e-mail e senha ligados e "Confirm email" ligado.
Quando o domínio próprio entrar, repita 1 e 2 com o novo endereço.

## Como aplicar (PowerShell, DENTRO da pasta do projeto, onde está o package.json)
1. Coloque o arcano-b2.zip nessa pasta.
2. Expand-Archive -Path .\arcano-b2.zip -DestinationPath . -Force
3. Test-Path .\src\lib\cart-sync.ts   (deve responder True)
4. git checkout -b fase2b2-contas
   git add -A
   git commit -m "Fase 2 B2: contas de comprador, favoritos e carrinho salvo"
   git push -u origin fase2b2-contas
5. No GitHub: Pull Request, merge no main e aguarde o deploy.
6. Apague o arcano-b2.zip da pasta antes do git add (ou use git rm --cached).

## O que entra
- /cadastro, /entrar, /recuperar-senha e /auth/callback (link dos e-mails).
- /conta: dados, endereços (até 5, com padrão), trocar senha, sair.
- /conta/favoritos e botão de favoritar na página do produto.
- Carrinho salvo na conta: ao entrar, junta o carrinho do navegador com o da conta.
- Cabeçalho mostra "Entrar" ou "Minha conta".

## Teste sugerido
1. Em /cadastro crie uma conta com um e-mail seu. Abra o link do e-mail NO MESMO navegador.
2. Em /conta salve nome, telefone e um endereço.
3. Favorite um produto e veja em /conta/favoritos.
4. Adicione uma peça ao carrinho, saia, entre de novo e confira o carrinho.
5. Em /recuperar-senha peça o link e troque a senha.

## Ainda não existe
- Checkout, frete, cupom e pagamento (B3). Pedidos aparecem na conta quando existirem.
- E-mails com remetente próprio (o Supabase limita os envios padrão por hora).
