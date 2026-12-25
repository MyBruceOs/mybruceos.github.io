-- Suivi du compte principal (compte FTMO financé) : 25/12/2026
-- Un état par compte MT5, et un relevé par jour (heure de Paris, comme la perte du jour FTMO).
-- Le compte marqué « main » reste affiché même si un autre ordinateur envoie un autre compte.
create table if not exists public.desk_accounts (
  space_id uuid not null references public.desk_spaces(id) on delete cascade,
  login text not null,
  account jsonb not null,
  positions jsonb not null default '[]'::jsonb,
  main boolean not null default false,
  meta jsonb not null default '{}'::jsonb,
  first_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (space_id, login)
);
create unique index if not exists desk_accounts_main on public.desk_accounts (space_id) where main;
create table if not exists public.desk_account_days (
  space_id uuid not null,
  login text not null,
  date date not null,
  day_start numeric, bal numeric, eq numeric, eq_min numeric, eq_max numeric,
  init numeric,   -- somme des dépôts et retraits vue par MT5 : baisse à chaque versement
  primary key (space_id, login, date),
  foreign key (space_id, login) references public.desk_accounts (space_id, login) on delete cascade
);
alter table public.desk_account_days add column if not exists init numeric;
alter table public.desk_accounts enable row level security;
alter table public.desk_account_days enable row level security;
revoke all on public.desk_accounts, public.desk_account_days from anon, authenticated;

create or replace function public.desk_account_track() returns trigger
language plpgsql security definer set search_path to '' as $$
declare lg text; a jsonb := new.account; e numeric; b numeric; m timestamptz; i numeric; d date;
begin
  lg := a->>'login';
  if lg is null or lg in ('', '0') then return null; end if;
  e := (a->>'eq')::numeric; b := (a->>'bal')::numeric;
  -- MT5 déconnecté : soldes à zéro, on n'enregistre rien
  if e is null or b is null or (e = 0 and b = 0) then return null; end if;
  -- jour : minuit envoyé par le pont, pour qu'il corresponde toujours à day_start
  m := to_timestamp((a->>'mid')::double precision);
  if m is null or m < now() - interval '26 hours' or m > now() + interval '1 hour' then m := now(); end if;
  d := (m at time zone 'Europe/Paris')::date;
  i := nullif((a->>'init')::numeric, 0);
  insert into public.desk_accounts as x (space_id, login, account, positions)
  values (new.space_id, lg, a, coalesce(new.positions, '[]'::jsonb))
  on conflict (space_id, login) do update set account = excluded.account, positions = excluded.positions, updated_at = now();
  insert into public.desk_account_days as x (space_id, login, date, day_start, bal, eq, eq_min, eq_max, init)
  values (new.space_id, lg, d, coalesce((a->>'day_start')::numeric, b), b, e, e, e, i)
  on conflict (space_id, login, date) do update set bal = excluded.bal, eq = excluded.eq,
    eq_min = least(x.eq_min, excluded.eq), eq_max = greatest(x.eq_max, excluded.eq), init = coalesce(excluded.init, x.init)
    where x.bal is distinct from excluded.bal or x.eq is distinct from excluded.eq
       or x.init is distinct from coalesce(excluded.init, x.init);
  return null;
exception when others then
  return null;   -- le suivi ne doit jamais bloquer l'envoi du pont MT5
end $$;
revoke all on function public.desk_account_track() from public, anon, authenticated;
drop trigger if exists desk_account_track on public.desk_state;
create trigger desk_account_track after insert or update of account on public.desk_state
  for each row execute function public.desk_account_track();

create or replace function public.desk_account_read(p_key text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare sid uuid; r jsonb;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  select jsonb_build_object('login', a.login, 'account', a.account, 'positions', a.positions, 'meta', a.meta,
           'updated_at', extract(epoch from a.updated_at),
           'days', coalesce((select jsonb_agg(jsonb_build_object('date', d.date, 'start', d.day_start, 'bal', d.bal, 'eq', d.eq, 'min', d.eq_min, 'max', d.eq_max, 'init', d.init) order by d.date)
                             from public.desk_account_days d where d.space_id = sid and d.login = a.login and d.date > current_date - 800), '[]'::jsonb))
    into r from public.desk_accounts a where a.space_id = sid and a.main;
  return coalesce(r, '{}'::jsonb) || jsonb_build_object('now', extract(epoch from now()));
end $$;
revoke all on function public.desk_account_read(text) from public;
grant execute on function public.desk_account_read(text) to anon, authenticated, service_role;
