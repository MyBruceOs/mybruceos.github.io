-- Une clé Claude par personne (service « desk-agent ») : 28/12/2026. À passer après desk_agent.sql.
-- Chaque espace (desk_spaces) a sa clé, son compteur et ses plafonds. La clé est chiffrée par Supabase Vault :
-- seule la fonction desk_agent_cle la rend, au service, le temps d'une question. La page n'a que ses 4 derniers caractères.
create table if not exists public.desk_agent_cles (
  space_id uuid primary key references public.desk_spaces(id) on delete cascade,
  secret_id uuid not null,                  -- la clé chiffrée, dans vault.secrets
  fin text not null check (length(fin) = 4),
  posee_le timestamptz not null default now()
);
alter table public.desk_agent_cles enable row level security;
revoke all on public.desk_agent_cles from public, anon, authenticated;

-- une clé retirée, ou un espace supprimé : la clé chiffrée part avec
create or replace function public.desk_agent_cle_efface() returns trigger
language plpgsql security definer set search_path to '' as $$
begin delete from vault.secrets where id = old.secret_id; return null; end $$;
drop trigger if exists desk_agent_cle_efface on public.desk_agent_cles;
create trigger desk_agent_cle_efface after delete on public.desk_agent_cles for each row execute function public.desk_agent_cle_efface();

-- poser ou remplacer
create or replace function public.desk_agent_cle_pose(p_space uuid, p_cle text) returns void
language plpgsql security definer set search_path to '' as $$
declare s uuid;
begin
  if length(coalesce(p_cle, '')) < 20 then raise exception 'cle trop courte'; end if;
  perform pg_advisory_xact_lock(hashtext('desk_agent_cle' || p_space));   -- deux envois en même temps ne laissent pas de clé orpheline
  select secret_id into s from public.desk_agent_cles where space_id = p_space;
  if s is null then
    s := vault.create_secret(p_cle, 'desk_agent_' || p_space, 'Clé Claude de l''agent Desk US');
    insert into public.desk_agent_cles (space_id, secret_id, fin) values (p_space, s, right(p_cle, 4));
  else
    perform vault.update_secret(s, p_cle);
    update public.desk_agent_cles set fin = right(p_cle, 4), posee_le = now() where space_id = p_space;
  end if;
end $$;

create or replace function public.desk_agent_cle_retire(p_space uuid) returns void
language sql security definer set search_path to '' as $$ delete from public.desk_agent_cles where space_id = p_space; $$;

-- un seul espace peut se servir de la clé posée dans les secrets de Supabase (DESK_ANTHROPIC_KEY) : celui du propriétaire
alter table public.desk_agent_reglages add column if not exists space_service uuid references public.desk_spaces(id) on delete set null;

-- la clé à utiliser pour une question : {cle, service}
create or replace function public.desk_agent_cle(p_space uuid) returns jsonb
language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'cle', (select d.decrypted_secret from public.desk_agent_cles c join vault.decrypted_secrets d on d.id = c.secret_id where c.space_id = p_space),
    'service', exists (select 1 from public.desk_agent_reglages where space_service = p_space));
$$;

-- le compteur devient propre à chaque espace
alter table public.desk_agent_usage add column if not exists space_id uuid references public.desk_spaces(id) on delete cascade;
update public.desk_agent_usage set space_id = (select space_service from public.desk_agent_reglages) where space_id is null;
delete from public.desk_agent_usage where space_id is null;
alter table public.desk_agent_usage drop constraint if exists desk_agent_usage_pkey, alter column space_id set not null, add primary key (space_id, jour);
drop function if exists public.desk_agent_reserve(boolean);
drop function if exists public.desk_agent_note(date, numeric, numeric);

-- ce que la page montre : jamais la clé
create or replace function public.desk_agent_etat(p_space uuid) returns jsonb
language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('fin', c.fin, 'posee_le', c.posee_le, 'service', coalesce(r.space_service = p_space, false), 'modele', r.modele, 'max_mois', r.max_mois, 'max_questions', r.max_questions,
    'cout_mois', (select coalesce(sum(u.cout), 0) from public.desk_agent_usage u where u.space_id = p_space and u.jour >= date_trunc('month', now() at time zone 'Europe/Paris')::date))
  from public.desk_agent_reglages r left join public.desk_agent_cles c on c.space_id = p_space;
$$;

-- avant chaque appel : refuse si un plafond de cet espace est atteint, sinon bloque la réserve.
-- p_suite : l'agent continue la même question après un calcul de la page, elle n'est pas recomptée.
create or replace function public.desk_agent_reserve(p_space uuid, p_suite boolean) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare j date := (now() at time zone 'Europe/Paris')::date; r public.desk_agent_reglages; u public.desk_agent_usage; m numeric;
begin
  perform pg_advisory_xact_lock(hashtext('desk_agent_usage' || p_space));   -- deux questions en même temps ne passent pas le plafond
  select * into r from public.desk_agent_reglages;
  if not found then return jsonb_build_object('ok', false, 'motif', 'reglages'); end if;
  insert into public.desk_agent_usage (space_id, jour) values (p_space, j) on conflict (space_id, jour) do nothing;
  select * into u from public.desk_agent_usage where space_id = p_space and jour = j;
  select coalesce(sum(cout), 0) into m from public.desk_agent_usage where space_id = p_space and jour >= date_trunc('month', j)::date;
  if m + r.reserve > r.max_mois then return jsonb_build_object('ok', false, 'motif', 'mois'); end if;
  if u.appels >= r.max_appels or (not p_suite and u.questions >= r.max_questions) then return jsonb_build_object('ok', false, 'motif', 'jour'); end if;
  update public.desk_agent_usage set questions = questions + (not p_suite)::int, appels = appels + 1, cout = cout + r.reserve where space_id = p_space and jour = j;
  return jsonb_build_object('ok', true, 'jour', j, 'reserve', r.reserve, 'modele', r.modele, 'effort', r.effort, 'prix', r.prix,
    'restantes', r.max_questions - u.questions - (not p_suite)::int);
end $$;

-- après l'appel : le coût réel remplace la réserve
create or replace function public.desk_agent_note(p_space uuid, p_jour date, p_reserve numeric, p_cout numeric) returns void
language sql security definer set search_path to '' as $$
  update public.desk_agent_usage set cout = greatest(0, cout - greatest(0, p_reserve) + greatest(0, p_cout)) where space_id = p_space and jour = p_jour;
$$;

revoke all on function public.desk_agent_cle_efface(), public.desk_agent_cle_pose(uuid, text), public.desk_agent_cle_retire(uuid), public.desk_agent_cle(uuid), public.desk_agent_etat(uuid),
  public.desk_agent_reserve(uuid, boolean), public.desk_agent_note(uuid, date, numeric, numeric) from public, anon, authenticated;
grant execute on function public.desk_agent_cle_pose(uuid, text), public.desk_agent_cle_retire(uuid), public.desk_agent_cle(uuid), public.desk_agent_etat(uuid),
  public.desk_agent_reserve(uuid, boolean), public.desk_agent_note(uuid, date, numeric, numeric) to service_role;

-- À poser à la main, une fois : l'espace du propriétaire, seul à se servir de la clé de Supabase.
-- update public.desk_agent_reglages set space_service = '…';
