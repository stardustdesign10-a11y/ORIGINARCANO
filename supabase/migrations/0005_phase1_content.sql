-- Conteúdo editável da página de pré-lançamento.
insert into site_content (key, value)
values ('banner_text', to_jsonb(''::text))
on conflict (key) do nothing;
