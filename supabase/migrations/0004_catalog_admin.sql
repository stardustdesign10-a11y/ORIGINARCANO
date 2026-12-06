-- =====================================================================
-- ARCANO — Fase 2 (parte A): imagens de produtos e movimentação de estoque
-- Rode no SQL Editor do Supabase DEPOIS de 0001, 0002 e 0003.
-- =====================================================================

-- Pasta de fotos (leitura pública; só JPG, PNG e WebP; até 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Movimentação de estoque atômica (entrada, saída e ajuste)
create or replace function apply_stock_movement(
  p_variant uuid, p_kind movement_kind, p_qty int, p_reason text, p_user uuid
) returns void language plpgsql security definer set search_path = public as $$
declare v product_variants%rowtype; delta int;
begin
  select * into v from product_variants where id = p_variant for update;   -- trava a linha
  if not found then raise exception 'variante_inexistente'; end if;

  if p_kind = 'entry' then
    if p_qty <= 0 then raise exception 'quantidade_invalida'; end if;
    delta := p_qty;
  elsif p_kind = 'exit' then
    if p_qty <= 0 then raise exception 'quantidade_invalida'; end if;
    if v.stock_on_hand - v.stock_reserved < p_qty then raise exception 'saldo_insuficiente'; end if;
    delta := -p_qty;
  elsif p_kind = 'adjustment' then            -- p_qty = novo saldo total
    if p_qty < 0 then raise exception 'quantidade_invalida'; end if;
    if p_qty < v.stock_reserved then raise exception 'abaixo_do_reservado'; end if;
    delta := p_qty - v.stock_on_hand;
  else
    raise exception 'tipo_invalido';
  end if;

  update product_variants set stock_on_hand = stock_on_hand + delta where id = p_variant;
  insert into inventory_movements (variant_id, kind, quantity, reason, created_by)
  values (p_variant, p_kind, delta, p_reason, p_user);
end $$;

revoke all on function apply_stock_movement(uuid, movement_kind, int, text, uuid) from public, anon, authenticated;
grant execute on function apply_stock_movement(uuid, movement_kind, int, text, uuid) to service_role;
