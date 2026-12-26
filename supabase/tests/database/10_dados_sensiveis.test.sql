-- Etapa 1.2 · O cliente não vê dados sensíveis de barbeiros e produtos
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into public.barbershops (id, name, slug, status) values
  ('00000000-0000-0000-0000-000000000002', 'Barbearia Dois', 'barbearia-dois', 'active');
insert into public.barbers (barbershop_id, name, email, phone, active) values
  ('00000000-0000-0000-0000-000000000002', 'Barbeiro da Dois', 'b2@x.test', '11911112222', true);

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-0000-0000-000000000004", "role": "authenticated"}';

-- Cliente
select is((select count(*)::int from public.barbers), 0, 'cliente não lê a tabela de barbeiros (e-mail, telefone)');
select is((select count(*)::int from public.products), 0, 'cliente não lê a tabela de produtos (preço de custo)');
select ok((select count(*) from public.barbers_public where barbershop_id = '00000000-0000-0000-0000-000000000001') >= 2,
  'cliente vê os barbeiros da barbearia dele pela view');
select is((select count(*)::int from public.barbers_public where barbershop_id = '00000000-0000-0000-0000-000000000002'),
  0, 'view não mostra barbeiros de outra barbearia');
select ok((select count(*) from public.products_public) >= 1, 'cliente vê os produtos ativos pela view');
select throws_like($$select email from public.barbers_public$$, '%column "email" does not exist%',
  'view não tem e-mail do barbeiro');
select throws_like($$select cost_price from public.products_public$$, '%column "cost_price" does not exist%',
  'view não tem preço de custo');

-- Barbeiro (equipe) continua lendo a tabela
set local request.jwt.claims = '{"sub": "a0000000-0000-0000-0000-000000000002", "role": "authenticated"}';
select ok((select count(*) from public.barbers where email is not null) >= 1, 'equipe continua vendo e-mail e telefone');
select ok((select count(*) from public.products) >= 1, 'equipe continua vendo os produtos');

-- Visitante
reset role;
set local role anon;
select throws_like($$select * from public.barbers_public$$, '%permission denied%', 'visitante não lê a view');
reset role;

select * from finish();
rollback;
