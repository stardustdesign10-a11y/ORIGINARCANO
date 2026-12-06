-- =====================================================================
-- ARCANO — esquema do banco de dados (Supabase / PostgreSQL)
-- Cobre: pré-lançamento, catálogo, estoque, carrinho, pedidos,
-- pagamentos, entregas, cupons, conteúdo, usuários e auditoria.
-- Valores em CENTAVOS (integer). Nenhum dado de cartão é armazenado.
-- Execute no SQL Editor do Supabase, na ordem em que está escrito.
-- =====================================================================

create extension if not exists citext;

-- ---------- Tipos ----------
create type app_role       as enum ('owner','operations','finance','marketing');
create type publish_status as enum ('draft','scheduled','published','archived');
create type order_status   as enum ('awaiting_payment','paid','preparing','shipped','in_transit','delivered','cancelled','refunded');
create type payment_status as enum ('pending','approved','refused','cancelled','refunded');
create type payment_method as enum ('pix','credit_card','debit_card','other');
create type movement_kind  as enum ('entry','exit','adjustment','reserve','release','sale');
create type coupon_kind    as enum ('percent','fixed');

-- ---------- Utilitários ----------
create or replace function set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- Pessoas ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  document    text,                       -- CPF: coletar só se necessário (LGPD)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_profiles_updated before update on profiles for each row execute function set_updated_at();

create table staff_roles (                 -- quem acessa o painel ADM
  user_id uuid not null references auth.users(id) on delete cascade,
  role    app_role not null,
  primary key (user_id, role)
);

create table addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  label       text,
  recipient   text not null,
  zip_code    text not null,
  street      text not null,
  number      text not null,
  complement  text,
  district    text not null,
  city        text not null,
  state       char(2) not null,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------- Pré-lançamento ----------
create table subscribers (
  id               uuid primary key default gen_random_uuid(),
  email            citext not null unique,
  consent          boolean not null,
  consent_at       timestamptz not null default now(),
  source           text default 'prelaunch',
  unsubscribed_at  timestamptz,
  created_at       timestamptz not null default now(),
  check (consent is true)
);

-- ---------- Catálogo ----------
create table categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  position   int  not null default 0,
  active     boolean not null default true
);

create table collections (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  description  text,
  cover_url    text,
  status       publish_status not null default 'draft',
  launch_at    timestamptz,               -- publicação agendada
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger trg_collections_updated before update on collections for each row execute function set_updated_at();

create table products (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null unique,        -- código interno
  slug                text not null unique,
  name                text not null,
  description         text,
  category_id         uuid references categories(id),
  collection_id       uuid references collections(id),
  price_cents         int  not null check (price_cents >= 0),
  promo_price_cents   int  check (promo_price_cents >= 0 and promo_price_cents < price_cents),
  composition         text,
  size_guide          jsonb,                       -- tabela de medidas
  status              publish_status not null default 'draft',
  active              boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on products (status, active);
create index on products (category_id);
create index on products (collection_id);
create trigger trg_products_updated before update on products for each row execute function set_updated_at();

create table product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  url         text not null,
  alt         text,
  position    int not null default 0
);

create table product_variants (              -- tamanho x cor = unidade de estoque
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null references products(id) on delete cascade,
  sku             text not null unique,
  size            text not null,
  color           text not null,
  stock_on_hand   int  not null default 0 check (stock_on_hand >= 0),
  stock_reserved  int  not null default 0 check (stock_reserved >= 0),
  low_stock_alert int  not null default 3,
  active          boolean not null default true,
  unique (product_id, size, color),
  check (stock_reserved <= stock_on_hand)
);

create table inventory_movements (
  id          bigint generated always as identity primary key,
  variant_id  uuid not null references product_variants(id),
  kind        movement_kind not null,
  quantity    int not null,
  reason      text,
  order_id    uuid,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now()
);
create index on inventory_movements (variant_id, created_at desc);

-- ---------- Cupons ----------
create table coupons (
  id               uuid primary key default gen_random_uuid(),
  code             citext not null unique,
  kind             coupon_kind not null,
  value            int  not null check (value > 0),   -- % ou centavos
  min_order_cents  int  not null default 0,
  max_uses         int,
  used_count       int  not null default 0,
  starts_at        timestamptz,
  ends_at          timestamptz,
  active           boolean not null default true
);
create table coupon_scopes (                -- restringe a produtos/coleções
  coupon_id      uuid not null references coupons(id) on delete cascade,
  product_id     uuid references products(id) on delete cascade,
  collection_id  uuid references collections(id) on delete cascade,
  check (product_id is not null or collection_id is not null)
);

-- ---------- Carrinho e favoritos ----------
create table carts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  session_id  text,                         -- visitante não logado
  coupon_id   uuid references coupons(id),
  updated_at  timestamptz not null default now(),
  check (user_id is not null or session_id is not null)
);
create table cart_items (
  cart_id     uuid not null references carts(id) on delete cascade,
  variant_id  uuid not null references product_variants(id),
  quantity    int  not null check (quantity > 0),
  primary key (cart_id, variant_id)
);
create table favorites (
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid not null references products(id) on delete cascade,
  primary key (user_id, product_id)
);

-- ---------- Pedidos ----------
create sequence order_number_seq start 1001;
create table orders (
  id                 uuid primary key default gen_random_uuid(),
  number             bigint not null unique default nextval('order_number_seq'),
  user_id            uuid not null references auth.users(id),
  status             order_status not null default 'awaiting_payment',
  subtotal_cents     int not null,
  shipping_cents     int not null default 0,
  discount_cents     int not null default 0,
  total_cents        int not null,
  coupon_id          uuid references coupons(id),
  shipping_method    text,
  shipping_address   jsonb not null,         -- cópia do endereço no momento da compra
  reserved_until     timestamptz,            -- validade da reserva de estoque
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (total_cents = subtotal_cents + shipping_cents - discount_cents)
);
create index on orders (user_id, created_at desc);
create index on orders (status);
create trigger trg_orders_updated before update on orders for each row execute function set_updated_at();

create table order_items (                  -- cópia dos dados: preço e nome não mudam depois
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id) on delete cascade,
  variant_id    uuid not null references product_variants(id),
  product_name  text not null,
  sku           text not null,
  size          text not null,
  color         text not null,
  unit_cents    int not null,
  quantity      int not null check (quantity > 0)
);
create table order_status_history (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  from_status order_status,
  to_status   order_status not null,
  note        text,
  changed_by  uuid references auth.users(id),   -- nulo = automático (webhook)
  created_at  timestamptz not null default now()
);

-- ---------- Pagamentos ----------
create table payments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id),
  provider      text not null,                 -- ex.: mercadopago, pagarme, stripe
  provider_ref  text not null,
  method        payment_method not null,
  status        payment_status not null default 'pending',
  amount_cents  int not null,
  installments  int not null default 1,
  paid_at       timestamptz,
  created_at    timestamptz not null default now(),
  unique (provider, provider_ref)
);
create table payment_events (                  -- webhooks: garante idempotência
  id                 bigint generated always as identity primary key,
  provider           text not null,
  provider_event_id  text not null,
  payload            jsonb not null,
  processed_at       timestamptz,
  created_at         timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- ---------- Entregas ----------
create table shipments (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null unique references orders(id),
  carrier        text,
  tracking_code  text,
  shipped_at     timestamptz,
  delivered_at   timestamptz
);

-- ---------- Atendimento, conteúdo, configuração ----------
create table support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id),
  order_id    uuid references orders(id),
  subject     text not null,
  message     text not null,
  status      text not null default 'open',
  created_at  timestamptz not null default now()
);
create table site_content (                    -- banners, textos, página "sobre a marca"
  key         text primary key,
  value       jsonb not null,
  updated_by  uuid references auth.users(id),
  updated_at  timestamptz not null default now()
);
create table settings (                         -- dados da loja, políticas, e-mail, frete
  key    text primary key,
  value  jsonb not null,
  is_secret boolean not null default false      -- segredos ficam no cofre, não aqui
);
create table email_outbox (
  id          bigint generated always as identity primary key,
  to_email    text not null,
  template    text not null,
  payload     jsonb not null default '{}',
  status      text not null default 'pending',
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);
create table audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references auth.users(id),
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);

-- =====================================================================
-- ESTOQUE: reserva atômica (evita vender duas vezes o mesmo item)
-- Chamadas feitas só pelo backend (service role).
-- =====================================================================
create or replace function reserve_stock(p_variant uuid, p_qty int, p_order uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok int;
begin
  update product_variants
     set stock_reserved = stock_reserved + p_qty
   where id = p_variant and active
     and stock_on_hand - stock_reserved >= p_qty;     -- só reserva se houver saldo
  get diagnostics ok = row_count;
  if ok = 0 then return false; end if;
  insert into inventory_movements(variant_id, kind, quantity, order_id, reason)
  values (p_variant, 'reserve', p_qty, p_order, 'reserva do pedido');
  return true;
end $$;

create or replace function release_stock(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update product_variants v set stock_reserved = stock_reserved - i.quantity
    from order_items i where i.order_id = p_order and i.variant_id = v.id;
  insert into inventory_movements(variant_id, kind, quantity, order_id, reason)
  select variant_id, 'release', quantity, p_order, 'pedido cancelado ou expirado'
    from order_items where order_id = p_order;
end $$;

create or replace function commit_stock(p_order uuid)   -- ao aprovar o pagamento
returns void language plpgsql security definer set search_path = public as $$
begin
  update product_variants v
     set stock_on_hand = stock_on_hand - i.quantity,
         stock_reserved = stock_reserved - i.quantity
    from order_items i where i.order_id = p_order and i.variant_id = v.id;
  insert into inventory_movements(variant_id, kind, quantity, order_id, reason)
  select variant_id, 'sale', quantity, p_order, 'venda confirmada'
    from order_items where order_id = p_order;
end $$;

revoke all on function reserve_stock(uuid,int,uuid), release_stock(uuid), commit_stock(uuid) from public, anon, authenticated;

-- =====================================================================
-- PERMISSÕES (RLS)
-- =====================================================================
create or replace function has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid() and (role = r or role = 'owner'))
$$;
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid())
$$;

alter table profiles             enable row level security;
alter table staff_roles          enable row level security;
alter table addresses            enable row level security;
alter table subscribers          enable row level security;
alter table categories           enable row level security;
alter table collections          enable row level security;
alter table products             enable row level security;
alter table product_images       enable row level security;
alter table product_variants     enable row level security;
alter table inventory_movements  enable row level security;
alter table coupons              enable row level security;
alter table coupon_scopes        enable row level security;
alter table carts                enable row level security;
alter table cart_items           enable row level security;
alter table favorites            enable row level security;
alter table orders               enable row level security;
alter table order_items          enable row level security;
alter table order_status_history enable row level security;
alter table payments             enable row level security;
alter table payment_events       enable row level security;
alter table shipments            enable row level security;
alter table support_tickets      enable row level security;
alter table site_content         enable row level security;
alter table settings             enable row level security;
alter table email_outbox         enable row level security;
alter table audit_log            enable row level security;

-- Público: só enxerga o que está publicado
create policy "catalogo publico" on products         for select using (status = 'published' and active);
create policy "imagens publicas" on product_images   for select using (exists (select 1 from products p where p.id = product_id and p.status = 'published' and p.active));
create policy "variantes publicas" on product_variants for select using (active and exists (select 1 from products p where p.id = product_id and p.status = 'published' and p.active));
create policy "categorias publicas" on categories    for select using (active);
create policy "colecoes publicas" on collections     for select using (status = 'published' or (status = 'scheduled' and launch_at <= now()));
create policy "conteudo publico" on site_content     for select using (true);

-- Comprador: só os próprios dados
create policy "meu perfil" on profiles               for all using (id = auth.uid()) with check (id = auth.uid());
create policy "meus enderecos" on addresses          for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meu carrinho" on carts                for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "itens do meu carrinho" on cart_items  for all using (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "meus favoritos" on favorites          for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meus pedidos" on orders               for select using (user_id = auth.uid());
create policy "itens dos meus pedidos" on order_items for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "historico dos meus pedidos" on order_status_history for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "meus pagamentos" on payments          for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "minhas entregas" on shipments         for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "meus chamados" on support_tickets     for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Equipe: cada papel acessa só o seu módulo
create policy "equipe ve a equipe" on staff_roles    for select using (is_staff());
create policy "dono gerencia equipe" on staff_roles  for all using (has_role('owner')) with check (has_role('owner'));

create policy "ops gerencia produtos" on products         for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops gerencia imagens" on product_images    for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops gerencia variantes" on product_variants for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops gerencia categorias" on categories     for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops estoque" on inventory_movements        for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops pedidos" on orders                     for all using (has_role('operations')) with check (has_role('operations'));
create policy "financeiro ve pedidos" on orders           for select using (has_role('finance'));
create policy "ops itens" on order_items                  for select using (has_role('operations') or has_role('finance'));
create policy "ops historico" on order_status_history     for select using (has_role('operations') or has_role('finance'));
create policy "ops entregas" on shipments                 for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops atendimento" on support_tickets        for all using (has_role('operations')) with check (has_role('operations'));
create policy "ops clientes" on profiles                  for select using (has_role('operations'));
create policy "financeiro pagamentos" on payments         for select using (has_role('finance'));
create policy "marketing colecoes" on collections        for all using (has_role('marketing')) with check (has_role('marketing'));
create policy "marketing cupons" on coupons               for all using (has_role('marketing')) with check (has_role('marketing'));
create policy "marketing escopo cupons" on coupon_scopes  for all using (has_role('marketing')) with check (has_role('marketing'));
create policy "marketing conteudo" on site_content        for all using (has_role('marketing')) with check (has_role('marketing'));
create policy "marketing leads" on subscribers            for select using (has_role('marketing'));
create policy "dono configuracoes" on settings            for all using (has_role('owner')) with check (has_role('owner'));
create policy "dono auditoria" on audit_log               for select using (has_role('owner'));

-- Sem policy de escrita para: subscribers, payment_events, email_outbox, audit_log
-- -> só o backend (Edge Functions com service role) grava nessas tabelas.
-- Pagamentos, pedidos e estoque também mudam apenas pelo backend.
