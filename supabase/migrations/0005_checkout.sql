-- =====================================================================
-- ARCANO — Fase 2 (parte C): criação de pedido, pagamento e cancelamento atômicos.
-- Rode no SQL Editor do Supabase DEPOIS de 0001 a 0004.
-- Chamadas feitas só pelo backend (service role).
-- =====================================================================

-- Cria o pedido: confere estoque, reserva, copia nome e preço (do banco, nunca do navegador)
-- e conta o uso do cupom, tudo na mesma transação. Devolve o número do pedido.
create or replace function create_order(
  p_user uuid, p_address jsonb, p_method text, p_shipping int,
  p_coupon uuid, p_discount int, p_items jsonb, p_hold_minutes int default 30
) returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_order uuid; v_num bigint; it record; v product_variants%rowtype; pr products%rowtype;
  subtotal int := 0; unit int; n int;
begin
  if p_shipping < 0 or p_discount < 0 then raise exception 'valores_invalidos'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then raise exception 'carrinho_invalido'; end if;

  insert into orders (user_id, status, subtotal_cents, shipping_cents, discount_cents, total_cents,
                      shipping_method, shipping_address, reserved_until)
  values (p_user, 'awaiting_payment', 0, p_shipping, 0, p_shipping, p_method, p_address,
          now() + make_interval(mins => p_hold_minutes))
  returning id, number into v_order, v_num;

  -- Ordem fixa por variante evita travamentos entre pedidos simultâneos.
  for it in select (e->>'v')::uuid as vid, (e->>'q')::int as q
              from jsonb_array_elements(p_items) e order by (e->>'v')::uuid loop
    if it.q < 1 or it.q > 10 then raise exception 'quantidade_invalida'; end if;
    select * into v from product_variants where id = it.vid for update;
    if not found or not v.active then raise exception 'item_indisponivel'; end if;
    select * into pr from products where id = v.product_id;
    if pr.status <> 'published' or not pr.active then raise exception 'item_indisponivel'; end if;
    if v.stock_on_hand - v.stock_reserved < it.q then raise exception 'sem_estoque'; end if;

    update product_variants set stock_reserved = stock_reserved + it.q where id = v.id;
    insert into inventory_movements (variant_id, kind, quantity, order_id, reason)
    values (v.id, 'reserve', it.q, v_order, 'reserva do pedido');

    unit := coalesce(pr.promo_price_cents, pr.price_cents);
    insert into order_items (order_id, variant_id, product_name, sku, size, color, unit_cents, quantity)
    values (v_order, v.id, pr.name, v.sku, v.size, v.color, unit, it.q);
    subtotal := subtotal + unit * it.q;
  end loop;

  if p_discount > subtotal then raise exception 'desconto_invalido'; end if;

  if p_coupon is not null then
    update coupons set used_count = used_count + 1
     where id = p_coupon and active and (max_uses is null or used_count < max_uses)
       and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now());
    get diagnostics n = row_count;
    if n = 0 then raise exception 'cupom_indisponivel'; end if;
  end if;

  update orders set subtotal_cents = subtotal, discount_cents = p_discount,
         total_cents = subtotal + p_shipping - p_discount, coupon_id = p_coupon
   where id = v_order;
  insert into order_status_history (order_id, to_status, note, changed_by)
  values (v_order, 'awaiting_payment', 'pedido criado', p_user);
  return v_num;
end $$;

-- Pagamento aprovado: baixa definitiva do estoque. Só age uma vez (idempotente).
create or replace function mark_order_paid(
  p_order uuid, p_provider text, p_ref text, p_method payment_method
) returns boolean language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where id = p_order for update;
  if not found or o.status <> 'awaiting_payment' then return false; end if;
  if o.reserved_until is not null and o.reserved_until < now() then return false; end if;

  insert into payments (order_id, provider, provider_ref, method, status, amount_cents, paid_at)
  values (p_order, p_provider, p_ref, p_method, 'approved', o.total_cents, now());
  update orders set status = 'paid' where id = p_order;
  insert into order_status_history (order_id, from_status, to_status, note)
  values (p_order, 'awaiting_payment', 'paid', 'pagamento aprovado (' || p_provider || ')');
  perform commit_stock(p_order);
  return true;
end $$;

-- Cancela pedido que ainda aguarda pagamento: libera a reserva e devolve o uso do cupom.
create or replace function cancel_order(p_order uuid, p_note text, p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where id = p_order for update;
  if not found or o.status <> 'awaiting_payment' then return false; end if;
  perform release_stock(p_order);
  update orders set status = 'cancelled' where id = p_order;
  if o.coupon_id is not null then
    update coupons set used_count = greatest(0, used_count - 1) where id = o.coupon_id;
  end if;
  insert into order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order, 'awaiting_payment', 'cancelled', p_note, p_user);
  return true;
end $$;

revoke all on function create_order(uuid,jsonb,text,int,uuid,int,jsonb,int), mark_order_paid(uuid,text,text,payment_method), cancel_order(uuid,text,uuid) from public, anon, authenticated;
grant execute on function create_order(uuid,jsonb,text,int,uuid,int,jsonb,int), mark_order_paid(uuid,text,text,payment_method), cancel_order(uuid,text,uuid) to service_role;
