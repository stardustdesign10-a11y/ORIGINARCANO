# Banco de dados (Supabase)

Execute no **SQL Editor** do Supabase, nesta ordem:

1. `migrations/0001_schema.sql`: tabelas, regras de estoque e permissões (RLS).
2. `migrations/0002_seed.sql`: categorias e conteúdo inicial.
3. `migrations/0005_phase1_content.sql`: chave do banner opcional da página inicial.

## Criar o primeiro administrador

1. No Supabase, vá em **Authentication > Users > Add user** e crie seu usuário (e-mail e senha).
2. Copie o `UUID` do usuário e rode no SQL Editor:

```sql
insert into staff_roles (user_id, role) values ('COLE-O-UUID-AQUI', 'owner');
```

3. Entre em `/admin/login`. Com `ADMIN_REQUIRE_MFA=true`, o painel pedirá a verificação em duas etapas
   no primeiro acesso (habilite **Authentication > Multi-Factor > TOTP** no Supabase).

## Regras importantes

- Valores em centavos. Nenhum dado de cartão é guardado.
- `subscribers`, `payment_events`, `email_outbox` e `audit_log` só recebem escrita pelo backend (service role).
- Estoque: use sempre `reserve_stock`, `commit_stock` e `release_stock` (funções atômicas), nunca `update` direto.
