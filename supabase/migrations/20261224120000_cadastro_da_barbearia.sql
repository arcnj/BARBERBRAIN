-- Etapa 1.0f · Cadastro da barbearia (self-service)
--
-- O dono se cadastra sozinho pela página de vendas (/assinar). Numa transação:
-- a barbearia nasce em período de teste, ele vira o admin dela e as configurações
-- padrão são criadas. A cobrança do BarberBrain vem na etapa 1.9.
--
-- Dois caminhos usam a mesma regra:
--   · cadastro novo: o gatilho handle_new_user lê barbershop_name/barbershop_slug dos
--     metadados e cria a barbearia (funciona mesmo com confirmação de e-mail ligada);
--   · quem já tem conta (ex.: era cliente): RPC create_barbershop.

alter table public.barbershops add column trial_ends_at timestamptz;

-- ---------------------------------------------------------------------------
-- 1. Regra única de criação
-- ---------------------------------------------------------------------------
create or replace function private.create_barbershop_for(p_user uuid, p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_name, ''));
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_shop uuid;
begin
  if p_user is null then
    raise exception 'Entre na sua conta para cadastrar a barbearia.' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'O nome da barbearia precisa ter entre 2 e 80 caracteres.' using errcode = '23514';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 60 then
    raise exception 'Endereço do link inválido: use de 3 a 60 letras minúsculas, números e hífens.' using errcode = '23514';
  end if;
  -- uma barbearia por dono no cadastro self-service (evita criação em massa)
  if exists (select 1 from public.barbershop_members where user_id = p_user and role = 'admin') then
    raise exception 'Você já tem uma barbearia cadastrada. Entre no painel para gerenciá-la.' using errcode = '23505';
  end if;

  begin
    insert into public.barbershops (name, slug, status, trial_ends_at)
    values (v_name, v_slug, 'trial', now() + interval '7 days')
    returning id into v_shop;
  exception when unique_violation then
    raise exception 'O endereço "%" já está em uso. Escolha outro.', v_slug using errcode = '23505';
  end;

  insert into public.barbershop_members (barbershop_id, user_id, role)
  values (v_shop, p_user, 'admin')
  on conflict (barbershop_id, user_id) do update set role = 'admin';

  -- papel usado pela tela para abrir o painel do dono
  update public.user_roles set role = 'admin' where user_id = p_user;
  if not found then
    insert into public.user_roles (user_id, role) values (p_user, 'admin');
  end if;

  -- configurações padrão da barbearia (horário, aniversário, satisfação, lembretes)
  insert into public.barbershop_settings (barbershop_id, name) values (v_shop, v_name);
  insert into public.birthday_settings (barbershop_id) values (v_shop);
  insert into public.satisfaction_settings (barbershop_id) values (v_shop);
  insert into public.subscription_reminder_settings (barbershop_id) values (v_shop);

  return v_shop;
end;
$$;

revoke all on function private.create_barbershop_for(uuid, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Quem já tem conta cria a barbearia pela RPC
-- ---------------------------------------------------------------------------
create or replace function public.create_barbershop(p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  return private.create_barbershop_for(auth.uid(), p_name, p_slug);
end;
$$;

revoke all on function public.create_barbershop(text, text) from public, anon;
grant execute on function public.create_barbershop(text, text) to authenticated, service_role;

-- Endereço livre? (para o formulário avisar antes de enviar). O endereço da barbearia
-- é público (é o link que ela divulga), então não revela nada sigiloso.
create or replace function public.is_barbershop_slug_available(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (select 1 from public.barbershops where slug = lower(trim(p_slug)))
$$;

revoke all on function public.is_barbershop_slug_available(text) from public;
grant execute on function public.is_barbershop_slug_available(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Cadastro novo pela página de vendas
-- ---------------------------------------------------------------------------
-- Quem vem da página de vendas não entra como cliente de outra barbearia, e a barbearia
-- é criada junto. Se a criação falhar (ex.: endereço tomado no mesmo segundo), a conta
-- é criada mesmo assim e a tela pede para finalizar o cadastro da barbearia.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_shop uuid;
  v_new_shop_name text := nullif(trim(new.raw_user_meta_data ->> 'barbershop_name'), '');
begin
  insert into public.profiles (user_id, full_name, email, phone, birth_date)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    case when new.raw_user_meta_data ->> 'birth_date' is not null
         then (new.raw_user_meta_data ->> 'birth_date')::date end
  );

  insert into public.user_roles (user_id, role) values (new.id, 'customer');

  if v_new_shop_name is not null then
    begin
      perform private.create_barbershop_for(new.id, v_new_shop_name, new.raw_user_meta_data ->> 'barbershop_slug');
    exception when others then
      raise warning 'Cadastro da barbearia de % falhou: %', new.id, sqlerrm;
    end;
    return new;
  end if;

  -- cliente: entra na barbearia do link ou, na transição, na única barbearia existente
  select id into v_shop from public.barbershops
  where slug = new.raw_user_meta_data ->> 'barbershop_slug';
  if v_shop is null then
    select case when count(*) = 1 then min(id::text)::uuid end into v_shop from public.barbershops;
  end if;
  if v_shop is not null then
    insert into public.barbershop_members (barbershop_id, user_id, role)
    values (v_shop, new.id, 'customer')
    on conflict (barbershop_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Barbearia "implícita" (transição): quem é da equipe de uma barbearia e cliente de
--    outra (ex.: cliente que abriu a própria barbearia) usa a barbearia onde trabalha.
-- ---------------------------------------------------------------------------
create or replace function public.current_barbershop_id()
returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case when count(*) = 1 then min(barbershop_id::text)::uuid end
       from public.barbershop_members where user_id = auth.uid() and role in ('admin', 'barber')),
    (select case when count(*) = 1 then min(barbershop_id::text)::uuid end
       from public.barbershop_members where user_id = auth.uid()),
    (select case when count(*) = 1 then min(id::text)::uuid end
       from public.barbershops)
  )
$$;
