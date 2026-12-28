-- Discussion libre avec l'agent (service « desk-agent ») : 28/12/2026
-- Un compteur par jour, et une ligne de réglages. Rien n'est lisible depuis la page : seul le service y touche.
create table if not exists public.desk_agent_usage (
  jour date primary key,                    -- heure de Paris
  questions integer not null default 0,     -- questions posées
  appels integer not null default 0,        -- appels à Claude (une question peut en demander plusieurs)
  cout numeric(12,6) not null default 0     -- en dollars : coût réel, plus la réserve des appels en cours
);
create table if not exists public.desk_agent_reglages (
  seul boolean primary key default true check (seul),
  modele text not null,                     -- le modèle utilisé : une valeur en base, jamais dans le code
  effort text not null default 'medium',
  max_questions integer not null default 60,    -- par jour
  max_appels integer not null default 400,      -- par jour
  max_mois numeric not null default 10,         -- en dollars, par mois
  reserve numeric not null default 0.25,        -- bloqué avant chaque appel, remplacé par le coût réel ensuite
  prix jsonb not null                           -- dollars par million de jetons : entree, ecriture, lecture, sortie
);
alter table public.desk_agent_usage enable row level security;
alter table public.desk_agent_reglages enable row level security;
revoke all on public.desk_agent_usage, public.desk_agent_reglages from public, anon, authenticated;

-- Depuis le 28/12/2026 au soir, le compteur est par personne : desk_agent_cles.sql, à passer ensuite, remplace les deux fonctions ci-dessous.
-- avant chaque appel : refuse si un plafond est atteint, sinon bloque la réserve.
-- p_suite : l'agent continue la même question après un calcul de la page, elle n'est pas recomptée.
create or replace function public.desk_agent_reserve(p_suite boolean) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare j date := (now() at time zone 'Europe/Paris')::date; r public.desk_agent_reglages; u public.desk_agent_usage; m numeric;
begin
  perform pg_advisory_xact_lock(hashtext('desk_agent_usage'));   -- deux questions en même temps ne passent pas le plafond
  select * into r from public.desk_agent_reglages;
  if not found then return jsonb_build_object('ok', false, 'motif', 'reglages'); end if;
  insert into public.desk_agent_usage (jour) values (j) on conflict (jour) do nothing;
  select * into u from public.desk_agent_usage where jour = j;
  select coalesce(sum(cout), 0) into m from public.desk_agent_usage where jour >= date_trunc('month', j)::date;
  if m + r.reserve > r.max_mois then return jsonb_build_object('ok', false, 'motif', 'mois'); end if;
  if u.appels >= r.max_appels or (not p_suite and u.questions >= r.max_questions) then return jsonb_build_object('ok', false, 'motif', 'jour'); end if;
  update public.desk_agent_usage set questions = questions + (not p_suite)::int, appels = appels + 1, cout = cout + r.reserve where jour = j;
  return jsonb_build_object('ok', true, 'jour', j, 'reserve', r.reserve, 'modele', r.modele, 'effort', r.effort, 'prix', r.prix,
    'restantes', r.max_questions - u.questions - (not p_suite)::int);
end $$;

-- après l'appel : le coût réel remplace la réserve
create or replace function public.desk_agent_note(p_jour date, p_reserve numeric, p_cout numeric) returns void
language sql security definer set search_path to '' as $$
  update public.desk_agent_usage set cout = greatest(0, cout - greatest(0, p_reserve) + greatest(0, p_cout)) where jour = p_jour;
$$;
revoke all on function public.desk_agent_reserve(boolean), public.desk_agent_note(date, numeric, numeric) from public, anon, authenticated;
grant execute on function public.desk_agent_reserve(boolean), public.desk_agent_note(date, numeric, numeric) to service_role;

-- La ligne de réglages se pose à la main, une fois (le nom du modèle et ses prix du jour) :
-- insert into public.desk_agent_reglages (modele, prix) values ('…', '{"entree":…,"ecriture":…,"lecture":…,"sortie":…}');
