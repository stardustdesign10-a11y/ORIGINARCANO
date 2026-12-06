-- Dados iniciais. Não contém produtos, preços nem coleções.

-- Categorias previstas no projeto (estrutura, sem produtos).
insert into categories (slug, name, position) values
  ('camisetas', 'Camisetas', 1),
  ('camisas',   'Camisas',   2),
  ('calcas',    'Calças',    3),
  ('moletons',  'Moletons',  4),
  ('jaquetas',  'Jaquetas',  5),
  ('acessorios','Acessórios',6)
on conflict (slug) do nothing;

-- Conteúdo editável da página de pré-lançamento (valores iniciais provisórios).
insert into site_content (key, value) values
  ('tagline',   to_jsonb('Roupa como símbolo.'::text)),
  ('email',     to_jsonb(''::text)),
  ('instagram', to_jsonb(''::text)),
  ('whatsapp',  to_jsonb(''::text)),
  ('launch_at', to_jsonb(''::text))
on conflict (key) do nothing;
