-- Page Graphiques : dessins et réglages synchronisés entre appareils. Une ligne par dessin ou par réglage.
-- u : heure du dernier changement (ms, heure du serveur). v : numéro d'ordre, croissant par espace.
-- data null = supprimé. Aucun accès direct : tout passe par desk_charts_sync, protégée par la clé MT5.
create table if not exists public.desk_charts (
  space_id uuid not null references public.desk_spaces(id) on delete cascade,
  id text not null,
  data jsonb,
  u bigint not null,
  v bigint not null,
  primary key (space_id, id)
);
create index if not exists desk_charts_v on public.desk_charts (space_id, v);
alter table public.desk_charts enable row level security;
revoke all on public.desk_charts from public, anon, authenticated;

-- Envoie les changements locaux (p_items : [{id, u, data}]) et rend ceux des autres appareils depuis p_since.
-- Pour chaque élément envoyé, rend la ligne gardée (la plus récente des deux) ou un refus : jamais d'erreur globale.
create or replace function public.desk_charts_sync(p_key text, p_since bigint default 0, p_items jsonb default null)
returns jsonb language plpgsql volatile security definer set search_path to '' as $function$
declare
  sid uuid; now_ms bigint; vmax bigint; vivants int; it jsonb; iid text; iu bigint; idata jsonb;
  cur public.desk_charts; acks jsonb := '[]'::jsonb; lignes jsonb; suite bigint; n int; pas constant int := 300;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  now_ms := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  if p_items is not null and jsonb_typeof(p_items) = 'array' and jsonb_array_length(p_items) > 0 then
    -- un seul enregistrement à la fois par espace : v suit l'ordre de validation, un lecteur ne saute rien
    perform pg_advisory_xact_lock(hashtextextended('desk_charts:' || sid::text, 0));
    select coalesce(max(c.v), 0), count(c.data) into vmax, vivants from public.desk_charts c where c.space_id = sid;
    for it in select e from jsonb_array_elements(p_items) with ordinality t(e, o) where o <= 200 order by o loop
      iid := it->>'id';
      idata := nullif(it->'data', 'null'::jsonb);
      if iid is null or iid !~ '^[A-Za-z0-9:._-]{1,120}$' or jsonb_typeof(it->'u') is distinct from 'number'
         or (idata is not null and jsonb_typeof(idata) <> 'object') then
        acks := acks || jsonb_build_object('id', iid, 'err', 'format'); continue;
      end if;
      if octet_length(idata::text) > 65536 then
        acks := acks || jsonb_build_object('id', iid, 'err', 'taille'); continue;
      end if;
      iu := greatest(1, least(trunc((it->>'u')::numeric), now_ms))::bigint;
      select * into cur from public.desk_charts c where c.space_id = sid and c.id = iid;
      if not found or iu > cur.u then
        if idata is not null and (cur.id is null or cur.data is null) then
          if vivants >= 5000 then acks := acks || jsonb_build_object('id', iid, 'err', 'nombre'); continue; end if;
          vivants := vivants + 1;
        elsif idata is null and cur.data is not null then vivants := vivants - 1;
        end if;
        vmax := vmax + 1;
        insert into public.desk_charts as c (space_id, id, data, u, v) values (sid, iid, idata, iu, vmax)
          on conflict (space_id, id) do update set data = excluded.data, u = excluded.u, v = excluded.v
          returning * into cur;
      end if;
      acks := acks || jsonb_build_object('id', cur.id, 'u', cur.u, 'data', cur.data);
    end loop;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'u', r.u, 'data', r.data) order by r.v), '[]'::jsonb), max(r.v), count(*)
    into lignes, suite, n
    from (select c.id, c.u, c.data, c.v from public.desk_charts c where c.space_id = sid and c.v > coalesce(p_since, 0) order by c.v limit pas) r;
  return jsonb_build_object('now', now_ms, 'cur', coalesce(suite, coalesce(p_since, 0)), 'more', n = pas, 'rows', lignes, 'acks', acks);
end $function$;
revoke all on function public.desk_charts_sync(text, bigint, jsonb) from public;
grant execute on function public.desk_charts_sync(text, bigint, jsonb) to anon, authenticated;
