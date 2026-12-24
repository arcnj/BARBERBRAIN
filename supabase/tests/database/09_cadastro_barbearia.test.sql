-- Etapa 1.0f · Cadastro da barbearia pela página de vendas
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Dono novo se cadastra pela página de vendas (metadados do formulário)
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000020', 'novo-dono@barberbrain.test',
   '{"full_name": "Novo Dono", "barbershop_name": "Barbearia Nova", "barbershop_slug": "barbearia-nova"}');

select is((select status from public.barbershops where slug = 'barbearia-nova'), 'trial',
  'barbearia nasce em período de teste');
select ok((select trial_ends_at > now() + interval '6 days' from public.barbershops where slug = 'barbearia-nova'),
  'teste de 7 dias');
select is(
  (select m.role::text from public.barbershop_members m join public.barbershops b on b.id = m.barbershop_id
   where b.slug = 'barbearia-nova' and m.user_id = 'a0000000-0000-0000-0000-000000000020'),
  'admin', 'quem se cadastrou é o admin');
select is((select role::text from public.user_roles where user_id = 'a0000000-0000-0000-0000-000000000020'),
  'admin', 'a tela abre o painel do dono');
select is((select count(*)::int from public.barbershop_members where user_id = 'a0000000-0000-0000-0000-000000000020'),
  1, 'não entra como cliente de outra barbearia');
select is(
  (select s.name from public.barbershop_settings s join public.barbershops b on b.id = s.barbershop_id
   where b.slug = 'barbearia-nova'),
  'Barbearia Nova', 'configurações padrão criadas');
select is(
  (select count(*)::int from public.birthday_settings s join public.barbershops b on b.id = s.barbershop_id
   where b.slug = 'barbearia-nova'),
  1, 'configuração de aniversário criada');

-- Endereço já usado: a conta é criada, a barbearia não
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000021', 'outro-dono@barberbrain.test',
   '{"full_name": "Outro Dono", "barbershop_name": "Outra", "barbershop_slug": "barbearia-nova"}');
select is((select count(*)::int from public.barbershop_members where user_id = 'a0000000-0000-0000-0000-000000000021'),
  0, 'endereço tomado: conta criada sem barbearia (a tela pede para finalizar)');

set local role authenticated;

-- Finaliza pela RPC com outro endereço
set local request.jwt.claims = '{"sub": "a0000000-0000-0000-0000-000000000021", "role": "authenticated"}';
select throws_like($$select public.create_barbershop('Outra', 'barbearia-nova')$$,
  '%já está em uso%', 'avisa que o endereço já está em uso');
select is(public.is_barbershop_slug_available('barbearia-nova'), false, 'endereço ocupado');
select isnt(public.create_barbershop('Outra', 'outra-barbearia'), null, 'finaliza com outro endereço');
select throws_like($$select public.create_barbershop('Mais uma', 'mais-uma')$$,
  '%já tem uma barbearia%', 'uma barbearia por dono');

-- O dono novo não vê nada da barbearia nº 1
set local request.jwt.claims = '{"sub": "a0000000-0000-0000-0000-000000000020", "role": "authenticated"}';
select is((select count(*)::int from public.orders), 0, 'dono novo não vê pedidos de outra barbearia');

-- Cliente da barbearia nº 1 que abre a própria barbearia: os cadastros do painel vão para a dele
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-0000-0000-000000000004", "role": "authenticated"}';
select public.create_barbershop('Barbearia do Carlos', 'barbearia-do-carlos');
select is(public.current_barbershop_id(), (select id from public.barbershops where slug = 'barbearia-do-carlos'),
  'quem é cliente de outra barbearia usa a própria no painel');

-- Visitante só consulta se o endereço está livre
reset role;
set local role anon;
select is(public.is_barbershop_slug_available('endereco-livre'), true, 'visitante consulta endereço livre');
reset role;

select * from finish();
rollback;
