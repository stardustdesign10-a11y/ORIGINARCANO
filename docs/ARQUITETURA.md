# Arquitetura

Um único projeto Next.js com três áreas separadas por rota e por permissão.

| Área | Rotas | Acesso |
|---|---|---|
| Pública | `/` (pré-lançamento estático), `/privacidade`, `/termos`, `/trocas`, `/colecoes`, `/produto/[slug]` | Qualquer pessoa |
| Comprador | `/entrar`, `/cadastro`, `/carrinho`, `/checkout`, `/conta` | Cliente logado (`/conta` e `/checkout` protegidos pelo middleware) |
| Administrativa | `/admin/...` | Equipe com papel. Verificação em duas etapas quando `ADMIN_REQUIRE_MFA=true` |

## Pastas

```
public/prelaunch.html        página de pré-lançamento (design aprovado), acessada em "/" pela rota Next
src/app/api/subscribe        cadastro de e-mail (consentimento, honeypot, limite complementar)
src/app/api/content          textos e links editáveis (leitura pública, cache de 60 s)
src/app/api/webhooks/payments  esqueleto do webhook de pagamentos (Fase 2/3)
src/app/admin/(auth)         login e verificação em duas etapas
src/app/admin/(panel)        painel: dashboard, lista de espera, conteúdo, usuários + módulos das fases 2 e 3
src/lib/supabase             clientes: servidor (sessão), navegador, admin (service role) e middleware
src/lib/auth.ts              requireStaff(): login + papel + MFA
src/lib/audit.ts             registro de ações administrativas
supabase/migrations          esquema do banco, regras de estoque, RLS e dados iniciais
```

## Papéis do painel

| Papel | Acessa |
|---|---|
| owner | Tudo, inclusive usuários e configurações |
| operations | Produtos, estoque, pedidos, clientes, entregas |
| finance | Pagamentos e relatórios |
| marketing | Conteúdo, lista de espera, coleções, cupons |

## Regras que não podem ser quebradas

1. A chave `SUPABASE_SERVICE_ROLE_KEY` só existe no servidor. Nunca use `NEXT_PUBLIC_` nela.
2. Preço, estoque, cupom e frete são sempre recalculados no servidor.
3. O navegador nunca fala direto com o gateway de pagamento, o frete ou o e-mail.
4. Cada evento de webhook é processado uma única vez (`payment_events`).
5. O estoque só muda pelas funções `reserve_stock`, `commit_stock` e `release_stock`.
6. Nenhum dado de cartão passa pelo nosso servidor ou banco.

## Fases

- **Fase 1:** pré-lançamento, cadastro de e-mail, painel inicial (login, MFA, dashboard, lista de espera, conteúdo/banner, usuários), banco e páginas legais do pré-lançamento. Supabase, WAF, domínio e dados legais ainda exigem configuração/publicação.
- **Fase 2:** produtos, coleções, estoque, carrinho, checkout, contas de compradores, pagamentos em teste.
- **Fase 3:** catálogo real, pagamentos e entregas ativos, e-mails transacionais, relatórios, nota fiscal.
