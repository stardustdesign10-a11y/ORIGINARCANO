# Correção do erro 404 (rota "/")

## Causa
O merge "Integra historico do main mantendo a Fase 2" usou a estratégia "ours" e descartou
as correções que já estavam no main (PRs #8 a #13). Com isso:
- `src/app/page.tsx` sumiu e `/` virou um rewrite para `/prelaunch.html` no `next.config.mjs`.
  No Cloudflare (OpenNext) o arquivo de `public/` só existe como arquivo estático, o Next não
  o encontra e responde com a página 404.
- `wrangler.jsonc` perdeu `nodejs_compat_populate_process_env` (variáveis não chegam ao código).
- `runtime-env.ts`, fontes locais e demais ajustes do Supabase também foram perdidos.

## O que este pacote faz
Devolve ao projeto os arquivos que funcionavam no main, mantendo todo o código da Fase 2.

## Como aplicar (PowerShell, na pasta do projeto)
1. Extraia este zip DENTRO da pasta `arcano`, aceitando substituir os arquivos.
2. `git checkout -b fix-404-home`
3. `git add .`
4. `git commit -m "Corrige 404 na home e restaura ajustes do Cloudflare"`
5. `git push -u origin fix-404-home`
6. No GitHub: abra o Pull Request, faça o merge no main e aguarde o deploy na Cloudflare.
7. Teste: abrir `/` (deve ir para a página de pré-lançamento) e `/admin/login`.
