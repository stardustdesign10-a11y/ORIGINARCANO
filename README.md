# ARCANO — plataforma de e-commerce

Site oficial da marca ARCANO: pré-lançamento "ARCANO IS COMING" hoje, loja completa amanhã.
Next.js (App Router) + Supabase (banco, login, arquivos) + Cloudflare (hospedagem).

## Estado atual (Fase 1)

| Item | Situação |
|---|---|
| Página de pré-lançamento (design aprovado) | Pronta, em `public/prelaunch.html` |
| Cadastro de e-mail com consentimento (LGPD) | Pronto: `POST /api/subscribe` |
| Painel: login, verificação em duas etapas | Pronto |
| Painel: dashboard, lista de espera (busca e CSV), conteúdo editável, usuários e permissões | Pronto |
| Banco de dados completo (catálogo, estoque, pedidos, pagamentos, cupons...) | Pronto, em `supabase/migrations` |
| Páginas de Privacidade, Termos e Trocas | Rascunho. Revisar com advogado |
| Módulos de produtos, estoque, pedidos, pagamentos, carrinho, checkout, conta | Estrutura de rotas pronta; construção nas Fases 2 e 3 |

> Este código foi escrito sem poder rodar `npm install` nem o build no ambiente de criação.
> Rode `npm install`, `npm run typecheck` e `npm run build` antes de publicar e corrija o que aparecer.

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
- Proteção anti-robô no cadastro (Cloudflare Turnstile) além do limite de requisições.
- Preencher os campos [entre colchetes] das páginas legais.
- Frase institucional e redes sociais: editar em `/admin/conteudo`.

## Segurança em uma linha

Chaves só no servidor, permissões por papel no banco (RLS), validação no servidor, nenhum dado de cartão armazenado.
