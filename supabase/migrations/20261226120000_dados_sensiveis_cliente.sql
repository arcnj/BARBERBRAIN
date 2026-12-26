-- Etapa 1.2 · Dados sensíveis (A-03)
--
-- O cliente lia as tabelas barbers e products inteiras (e-mail, telefone e user_id dos
-- barbeiros; preço de custo dos produtos). Agora ele lê só pelas views públicas, que
-- mostram apenas as colunas da vitrine e só das barbearias de que ele participa.
-- A equipe (admin e barbeiro) continua lendo as tabelas pelas políticas de staff.

-- As views rodam com o dono (sem security_invoker) para poder esconder colunas: por isso
-- o filtro de barbearia fica dentro delas. security_barrier impede que um filtro do
-- usuário rode antes do filtro da view e vaze linhas.

-- Barbeiros: inclui os inativos (o histórico de atendimentos mostra o nome deles);
-- as telas de agendamento já filtram active = true.
create or replace view public.barbers_public
with (security_invoker = off, security_barrier = on) as
select id, name, avatar_url, active, barbershop_id
from public.barbers
where public.is_member(barbershop_id);

create or replace view public.products_public
with (security_invoker = off, security_barrier = on) as
select id, name, description, price, image_url, category, stock_quantity, active, created_at, updated_at,
       barbershop_id
from public.products
where active and public.is_member(barbershop_id);

revoke all on public.barbers_public, public.products_public from anon;
grant select on public.barbers_public, public.products_public to authenticated, service_role;

-- O cliente deixa de ler as tabelas (as views substituem estas políticas).
drop policy "customer select active barbers" on public.barbers;
drop policy "customer select active products" on public.products;
