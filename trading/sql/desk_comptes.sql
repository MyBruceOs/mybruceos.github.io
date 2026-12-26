-- Changer de compte sur le site (financé, démo, prochain compte) : préparé le 26/12/2026
-- Chaque compte MT5 garde ses propres trades pris, lots et réglages. Le compte marqué « main » reste celui affiché par défaut.
begin;

-- 1. Setups par compte (Desk Key 1.21 joint le numéro du compte, champ « acc »)
create table if not exists public.desk_setup_accounts (
  space_id uuid not null references public.desk_spaces(id) on delete cascade,
  login text not null,
  profile text not null,
  date date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (space_id, login, profile, date)
);
create index if not exists desk_setup_accounts_maj on public.desk_setup_accounts (space_id, login, updated_at);
alter table public.desk_setup_accounts enable row level security;
revoke all on public.desk_setup_accounts from anon, authenticated;

-- compte principal d'un espace
create or replace function public.desk_main_login(p_sid uuid) returns text
language sql stable security definer set search_path to '' as $$
  select login from public.desk_accounts where space_id = p_sid and main
$$;
revoke all on function public.desk_main_login(uuid) from public, anon, authenticated;

-- ce qu'une nouvelle version d'un setup garde de l'ancienne. Trades pris et lot : seulement si c'est le même compte.
create or replace function public.desk_setup_merge(o jsonb, n jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select n
    || case when m and o ? 'pris' and not n ? 'pris' then jsonb_build_object('pris', o->'pris') else '{}'::jsonb end
    || case when m and o ? 'pris2' and not n ? 'pris2' then jsonb_build_object('pris2', o->'pris2') else '{}'::jsonb end
    || case when o ? 'live' then '{"live":true}'::jsonb else '{}'::jsonb end
    || case when m and o ? 'lot' and not n ? 'lot' then jsonb_build_object('lot', o->'lot', 'tpR', o->'tpR') else '{}'::jsonb end
    -- heures de sortie : gardées si une version plus ancienne renvoie le même trade sans elles
    || case when o ? 'out' and not n ? 'out' and (o->>'fill') is not distinct from (n->>'fill') then jsonb_build_object('out', o->'out') else '{}'::jsonb end
  from (select (o->>'acc') is null or (n->>'acc') is null or (o->>'acc') = (n->>'acc') as m) x
$$;
revoke all on function public.desk_setup_merge(jsonb, jsonb) from public, anon, authenticated;

create or replace function public.desk_setup_push(p_key text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare sid uuid; r jsonb; n int := 0; pr text; lg text; ml text;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  if octet_length(p_rows::text) > 200000 then raise exception 'payload too large'; end if;
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'array expected'; end if;
  ml := public.desk_main_login(sid);
  for r in select value from jsonb_array_elements(p_rows) loop
    continue when (r->>'profile') is null or (r->>'date') is null;
    pr := left(r->>'profile', 20);
    -- ligne envoyée en direct (le jour même) : marquée « live »
    if r ? 'auto' then r := r || '{"live":true}'::jsonb; end if;
    -- versions avant 1.21 : pas de numéro de compte, comptées sur le compte principal (sauf le robot en test)
    lg := nullif(nullif(r->>'acc', ''), '0');
    if lg is null then r := r - 'acc'; end if;
    if lg is null and ml is not null and pr <> 'XAUPB' then lg := ml; r := r || jsonb_build_object('acc', ml); end if;
    if lg is not null and pr <> 'XAUPB' then
      insert into public.desk_setup_accounts as x (space_id, login, profile, date, data)
      values (sid, left(lg, 30), pr, (r->>'date')::date, r)
      on conflict (space_id, login, profile, date) do update
        set data = public.desk_setup_merge(x.data, excluded.data), updated_at = now()
        where x.data is distinct from excluded.data;
    end if;
    -- table commune (historique des signaux) : jamais écrite par un compte secondaire
    if pr = 'XAUPB' or lg is null or ml is null or lg = ml then
      insert into public.desk_setups as x (space_id, profile, date, data, updated_at)
      values (sid, pr, (r->>'date')::date, r, now())
      on conflict (space_id, profile, date) do update
        set data = public.desk_setup_merge(x.data, excluded.data), updated_at = now()
        where x.data is distinct from excluded.data;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- 2. Lecture des setups pour un compte (sans p_login : compte principal).
--    Ligne propre au compte si elle existe, sinon le signal commun sans ce qui appartient à un autre compte.
drop function if exists public.desk_setups_since(text, double precision, integer);
create or replace function public.desk_setups_since(p_key text, p_since double precision default 0, p_days integer default 400, p_login text default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare sid uuid; ml text; lg text; d0 date; t0 timestamptz;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  ml := public.desk_main_login(sid);
  lg := coalesce(nullif(p_login, ''), ml);
  d0 := current_date - least(greatest(p_days, 1), 2000);
  t0 := to_timestamp(coalesce(p_since, 0)) - interval '5 seconds';
  return jsonb_build_object('now', extract(epoch from now()), 'login', lg, 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('profile', y.profile, 'date', y.date, 'data', y.data, 'at', extract(epoch from y.updated_at)) order by y.date desc, y.profile)
      from (
        select a.profile, a.date, a.data, a.updated_at from public.desk_setup_accounts a
         where a.space_id = sid and a.login = lg and a.date >= d0 and a.updated_at > t0
        union all
        select s.profile, s.date,
               case when s.profile = 'XAUPB' or lg is null or (s.data->>'acc') = lg
                      -- compte principal : aussi les anciens setups sans numéro, ou d'un compte d'avant ce suivi (challenge)
                      or (lg is not distinct from ml and not exists (select 1 from public.desk_accounts k where k.space_id = sid and k.login = s.data->>'acc')) then s.data
                    else s.data - array['acc','pris','pris2','ordre','ordre2','lot','tpR','auto','protection','second','rMode','rVal','rUsd'] end,
               s.updated_at
          from public.desk_setups s
         where s.space_id = sid and s.date >= d0 and s.updated_at > t0
           and not exists (select 1 from public.desk_setup_accounts a where a.space_id = sid and a.login = lg and a.profile = s.profile and a.date = s.date)
      ) y), '[]'::jsonb));
end $$;
revoke all on function public.desk_setups_since(text, double precision, integer, text) from public;
grant execute on function public.desk_setups_since(text, double precision, integer, text) to anon, authenticated, service_role;

-- 3. Enregistrement d'un compte : état et relevé du jour (utilisé par le déclencheur et par desk_push)
create or replace function public.desk_account_note(p_sid uuid, a jsonb, p_positions jsonb) returns void
language plpgsql security definer set search_path to '' as $$
declare lg text; e numeric; b numeric; m timestamptz; i numeric; d date;
begin
  lg := a->>'login';
  if lg is null or lg in ('', '0') then return; end if;
  e := (a->>'eq')::numeric; b := (a->>'bal')::numeric;
  -- MT5 déconnecté : soldes à zéro, on n'enregistre rien
  if e is null or b is null or (e = 0 and b = 0) then return; end if;
  -- jour : minuit envoyé par le pont, pour qu'il corresponde toujours à day_start
  m := to_timestamp((a->>'mid')::double precision);
  if m is null or m < now() - interval '26 hours' or m > now() + interval '1 hour' then m := now(); end if;
  d := (m at time zone 'Europe/Paris')::date;
  i := nullif((a->>'init')::numeric, 0);
  insert into public.desk_accounts as x (space_id, login, account, positions)
  values (p_sid, lg, a, coalesce(p_positions, '[]'::jsonb))
  on conflict (space_id, login) do update set account = excluded.account, positions = excluded.positions, updated_at = now();
  insert into public.desk_account_days as x (space_id, login, date, day_start, bal, eq, eq_min, eq_max, init)
  values (p_sid, lg, d, coalesce((a->>'day_start')::numeric, b), b, e, e, e, i)
  on conflict (space_id, login, date) do update set bal = excluded.bal, eq = excluded.eq,
    eq_min = least(x.eq_min, excluded.eq), eq_max = greatest(x.eq_max, excluded.eq), init = coalesce(excluded.init, x.init)
    where x.bal is distinct from excluded.bal or x.eq is distinct from excluded.eq
       or x.init is distinct from coalesce(excluded.init, x.init);
exception when others then
  return;   -- le suivi ne doit jamais bloquer l'envoi du pont MT5
end $$;
revoke all on function public.desk_account_note(uuid, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.desk_account_track() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  perform public.desk_account_note(new.space_id, new.account, new.positions);
  return null;
end $$;
revoke all on function public.desk_account_track() from public, anon, authenticated;

-- 4. Pont MT5 : tant que le compte principal envoie (moins de 2 minutes), un autre ordinateur ne prend plus sa place dans l'état en direct
create or replace function public.desk_push(p_key text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare sid uuid; t jsonb; lg text; second boolean := false;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  if octet_length(p_payload::text) > 400000 then raise exception 'payload too large'; end if;

  if jsonb_typeof(p_payload->'account') = 'object' then
    lg := coalesce(p_payload->'account'->>'login', '');
    second := exists (select 1 from public.desk_accounts a where a.space_id = sid and a.main and a.login <> lg and a.updated_at > now() - interval '2 minutes');
  end if;

  if second then
    perform public.desk_account_note(sid, p_payload->'account', p_payload->'positions');
  else
    insert into public.desk_state as s (space_id, account, quotes, positions, bars, ea_version, updated_at, bars_updated_at)
    values (sid, p_payload->'account', p_payload->'quotes', coalesce(p_payload->'positions', '[]'::jsonb),
            p_payload->'bars', p_payload->>'v', now(), case when p_payload ? 'bars' then now() end)
    on conflict (space_id) do update set
      account = coalesce(excluded.account, s.account),
      quotes = coalesce(excluded.quotes, s.quotes),
      positions = excluded.positions,
      bars = coalesce(excluded.bars, s.bars),
      ea_version = coalesce(excluded.ea_version, s.ea_version),
      updated_at = now(),
      bars_updated_at = coalesce(excluded.bars_updated_at, s.bars_updated_at);
  end if;

  if jsonb_typeof(p_payload->'trades') = 'array' then
    for t in select value from jsonb_array_elements(p_payload->'trades') loop
      continue when (t->>'id') is null;
      insert into public.desk_trades as x (space_id, position_id, data, close_time, updated_at)
      values (sid, (t->>'id')::bigint, t, to_timestamp((t->>'tc')::double precision), now())
      on conflict (space_id, position_id) do update
        set data = excluded.data, close_time = excluded.close_time, updated_at = now()
        where x.data is distinct from excluded.data
          -- même numéro de position chez deux courtiers : le trade déjà enregistré ne change pas de compte
          and ((x.data->>'acc') is null or (x.data->>'acc') = (excluded.data->>'acc'));
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'at', extract(epoch from now()));
end $$;

-- 5. Lecture d'un compte (sans p_login : le principal) et liste des comptes connus
drop function if exists public.desk_account_read(text);
create or replace function public.desk_account_read(p_key text, p_login text default null, p_light boolean default false) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare sid uuid; r jsonb;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  select jsonb_build_object('login', a.login, 'main', a.main, 'account', a.account, 'positions', a.positions, 'meta', a.meta,
           'updated_at', extract(epoch from a.updated_at))
         || case when p_light then '{}'::jsonb else jsonb_build_object(
           'days', coalesce((select jsonb_agg(jsonb_build_object('date', d.date, 'start', d.day_start, 'bal', d.bal, 'eq', d.eq, 'min', d.eq_min, 'max', d.eq_max, 'init', d.init) order by d.date)
                             from public.desk_account_days d where d.space_id = sid and d.login = a.login and d.date > current_date - 800), '[]'::jsonb)) end
    into r from public.desk_accounts a
   where a.space_id = sid and case when nullif(p_login, '') is null then a.main else a.login = p_login end;
  r := coalesce(r, '{}'::jsonb) || jsonb_build_object('now', extract(epoch from now()));
  if not p_light then
    r := r || jsonb_build_object('accounts', coalesce((
      select jsonb_agg(jsonb_build_object('login', a.login, 'main', a.main, 'meta', a.meta, 'server', a.account->>'server', 'cur', a.account->>'cur',
               'bal', a.account->'bal', 'eq', a.account->'eq', 'init', a.account->'init', 'updated_at', extract(epoch from a.updated_at)) order by a.main desc, a.updated_at desc)
        from public.desk_accounts a where a.space_id = sid), '[]'::jsonb));
  end if;
  return r;
end $$;
revoke all on function public.desk_account_read(text, text, boolean) from public;
grant execute on function public.desk_account_read(text, text, boolean) to anon, authenticated, service_role;

-- 6. Fiche d'un compte : nom, type, règles FTMO ; et choix du compte principal
create or replace function public.desk_account_save(p_key text, p_login text, p_meta jsonb default '{}'::jsonb, p_main boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare sid uuid; m jsonb := '{}'::jsonb; k text; v numeric;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  perform 1 from public.desk_accounts where space_id = sid and login = p_login for update;
  if not found then raise exception 'unknown account'; end if;
  p_meta := coalesce(p_meta, '{}'::jsonb);
  if jsonb_typeof(p_meta) <> 'object' then raise exception 'object expected'; end if;
  if p_meta ? 'label' then m := m || jsonb_build_object('label', left(btrim(coalesce(p_meta->>'label', '')), 40)); end if;
  if p_meta ? 'phase' then
    if (p_meta->>'phase') not in ('challenge', 'verification', 'funded', 'demo', 'perso') then raise exception 'bad phase'; end if;
    m := m || jsonb_build_object('phase', p_meta->>'phase');
  end if;
  if p_meta ? 'start' then m := m || jsonb_build_object('start', to_char(nullif(p_meta->>'start', '')::date, 'YYYY-MM-DD')); end if;
  foreach k in array array['init', 'daily', 'max', 'target'] loop
    if p_meta ? k then
      v := nullif(p_meta->>k, '')::numeric;
      if v is not null and (v < 0 or v > 100000000) then raise exception 'bad %', k; end if;
      m := m || jsonb_build_object(k, v);
    end if;
  end loop;
  update public.desk_accounts set meta = meta || m where space_id = sid and login = p_login;
  if p_main then
    update public.desk_accounts set main = false where space_id = sid and main and login <> p_login;
    update public.desk_accounts set main = true where space_id = sid and login = p_login and not main;
  end if;
  return (select jsonb_build_object('ok', true, 'login', login, 'main', main, 'meta', meta) from public.desk_accounts where space_id = sid and login = p_login);
end $$;
revoke all on function public.desk_account_save(text, text, jsonb, boolean) from public;
grant execute on function public.desk_account_save(text, text, jsonb, boolean) to anon, authenticated, service_role;

-- 7. Reprise : les setups déjà pris portent le compte du trade enregistré, et sont copiés dans la fiche de ce compte
with t as (
  select s.space_id, s.profile, s.date, coalesce(x.data->>'acc', public.desk_main_login(s.space_id)) as acc
    from public.desk_setups s
    left join public.desk_trades x on x.space_id = s.space_id and x.position_id::text = coalesce(s.data->'pris'->>'id', s.data->'pris2'->>'id')
   where s.profile <> 'XAUPB' and (s.data ? 'pris' or s.data ? 'pris2') and not s.data ? 'acc'
)
update public.desk_setups s set data = s.data || jsonb_build_object('acc', t.acc), updated_at = now()
  from t where t.acc is not null and s.space_id = t.space_id and s.profile = t.profile and s.date = t.date;
insert into public.desk_setup_accounts (space_id, login, profile, date, data, updated_at)
select space_id, data->>'acc', profile, date, data, updated_at from public.desk_setups where data ? 'acc' and profile <> 'XAUPB'
on conflict do nothing;

commit;
notify pgrst, 'reload schema';
