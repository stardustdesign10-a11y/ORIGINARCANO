# Publicação passo a passo

## 1. GitHub
1. Crie um repositório (privado) chamado `arcano`.
2. Envie o conteúdo desta pasta: `git init && git add . && git commit -m "Fase 1" && git branch -M main && git remote add origin <URL> && git push -u origin main`.
3. Depois da primeira instalação local (`npm install`), faça commit do `package-lock.json`.

## 2. Supabase
1. Crie o projeto e anote **URL**, **anon key** e **service_role key** (Settings > API).
2. Rode `supabase/migrations/0001_schema.sql`, `0002_seed.sql` e `0005_phase1_content.sql` no SQL Editor.
3. Crie seu usuário e o papel `owner` (veja `supabase/README.md`).
4. Authentication > Providers: mantenha e-mail/senha ligado. Habilite **MFA (TOTP)**.
5. Authentication > URL Configuration: coloque o endereço do site em **Site URL**.

## 3. Cloudflare (Workers)
1. Workers & Pages > Create > Import a repository (GitHub) > escolha `arcano`.
2. Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx wrangler deploy`.
3. Em **Variables** (build e runtime) adicione `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` e `ADMIN_REQUIRE_MFA=true`.
4. Em **Secrets** adicione `SUPABASE_SERVICE_ROLE_KEY` e, se for usar e-mail, `RESEND_API_KEY` e `EMAIL_FROM`.
5. Domínio: Workers > Settings > Domains & Routes > adicione `arcano.com.br` e `admin.` se quiser subdomínio.
6. Cloudflare > Security > WAF > Rate limiting: crie uma regra para `POST /api/subscribe` (por exemplo, 5 requisições por 10 minutos por IP). O limite em memória da aplicação é complementar e não substitui esta regra entre instâncias.
7. Configure o domínio próprio em Workers e no Supabase Authentication > URL Configuration (Site URL e Redirect URLs) antes de divulgar a página. Cadastre `NEXT_PUBLIC_SITE_URL` com a URL pública final.
8. Confirme a identificação legal da pessoa controladora, o canal de privacidade/atendimento e a revisão jurídica das páginas públicas antes de divulgar o cadastro.

## 4. Teste final (antes de divulgar)
- Abrir `/` no celular e no computador.
- Cadastrar um e-mail e ver o registro em `/admin/leads`.
- Editar a frase em `/admin/conteudo` e ver a mudança na página.
- Entrar no painel com e sem verificação em duas etapas.
