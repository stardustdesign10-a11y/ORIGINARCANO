# ARCANO — plataforma de e-commerce

Site oficial da marca ARCANO: pré-lançamento "ARCANO IS COMING" hoje, loja completa amanhã.
Next.js (App Router) + Supabase (banco, login, arquivos) + Cloudflare (hospedagem).

## Estado atual (Fase 1)

| Item | Situação |
|---|---|
| Página de pré-lançamento (inclui o oráculo) | Disponível na rota `/`, servida por `public/prelaunch.html` |
| Cadastro de e-mail com consentimento (LGPD) | `POST /api/subscribe`, com validação, honeypot e limite por instância |
| Painel: login, papel de equipe e MFA | Implementado; exige configuração de Supabase e `ADMIN_REQUIRE_MFA=true` |
| Painel: lista de espera, cancelamento de avisos e conteúdo/banner editável | Implementado; requer aplicar a migração `0005_phase1_content.sql` |
| Banco de dados completo (catálogo, estoque, pedidos, pagamentos, cupons...) | Pronto, em `supabase/migrations` |
| Páginas de Privacidade, Termos e Trocas | Cobrem o pré-lançamento; falta publicar a identificação e o canal formal da controladora e revisar juridicamente |
| Módulos de produtos, estoque, pedidos, pagamentos, carrinho, checkout, conta | Estrutura de rotas pronta; construção nas Fases 2 e 3 |

O cadastro usa Supabase no servidor e não requer um provedor de e-mail para gravar a inscrição. O limite em memória é apenas uma proteção complementar; configure também o rate limiting da Cloudflare descrito em `docs/DEPLOY.md`.

## Como rodar localmente

```bash
npm install
cp .env.example .env.local      # preencha com as chaves do Supabase
npm run dev                     # http://localhost:3000
```

Para testar como na Cloudflare: copie `.dev.vars.example` para `.dev.vars` e rode `npm run preview`.

## Publicação

Siga `docs/DEPLOY.md` (GitHub, Supabase, Cloudflare).
Banco de dados e primeiro administrador: `supabase/README.md`.

## Documentação

- `docs/ARQUITETURA.md`: áreas, pastas, papéis, regras de segurança e fases.
- `supabase/README.md`: banco de dados e primeiro acesso.

## Pendências conhecidas

- Definir provedor de pagamento (Pix e cartão) e de frete antes da Fase 2.
- Política de segurança de conteúdo (CSP) mais restrita: hoje a página estática usa scripts e estilos em linha.
- Configurar Supabase (migrations, credenciais em secrets, usuário owner e MFA), regra WAF/rate limiting e domínio/URLs de autenticação antes do cadastro real.
- Publicar a identificação legal da pessoa controladora e seu canal de privacidade/atendimento; revisar as páginas legais com assessoria jurídica.
- Frase institucional e redes sociais: editar em `/admin/conteudo`.

## Segurança em uma linha

Chaves só no servidor, permissões por papel no banco (RLS), validação no servidor, nenhum dado de cartão armazenado.
