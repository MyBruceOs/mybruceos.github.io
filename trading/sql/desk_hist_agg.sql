-- Page Graphiques : bougies M1 enregistrées, regroupées en 1 heure ou en journée du serveur FTMO (lecture seule).
-- Jusqu'à 70 jours par appel. Les journées exportées avant le pont 1.08 ont une heure de trop pendant
-- l'heure d'été américaine : corrigé ici (vérifié le 25/12/2026, 113 journées identiques aux bougies D1 de MT5).
create or replace function public.desk_hist_agg(p_key text, p_sym text, p_step int, p_from bigint, p_before bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare sid uuid;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  if p_step not in (3600, 86400) then raise exception 'step 3600 ou 86400'; end if;
  return (
    with r as (
      select h.t0, h.bars, z.ny + 25200 as o, (h.updated_at < '2026-12-01' and z.ny = -14400) as vieux
      from public.desk_hist h
      cross join lateral (select extract(epoch from (to_timestamp(h.t0) at time zone 'America/New_York') - (to_timestamp(h.t0) at time zone 'UTC'))::bigint as ny) z
      where h.space_id = sid and h.sym = p_sym and h.tf = 'M1'
        and h.t0 >= greatest(p_from, p_before - 70 * 86400) and h.t0 < p_before
    ), b as (
      select (x->>0)::bigint - case when r.vieux then 3600 else 0 end as t, r.o, x
      from r cross join lateral jsonb_array_elements(r.bars) x
      where not (r.vieux and exists (select 1 from public.desk_hist h2 where h2.space_id = sid and h2.sym = p_sym and h2.tf = 'M1' and h2.t0 = r.t0 - 3600))
    ), g as (
      select case when p_step = 3600 then t - t % 3600 else (t + o) - (t + o) % 86400 - o end as k,
        (array_agg(x->1 order by t))[1] as op, max((x->>2)::numeric) as hi, min((x->>3)::numeric) as lo, (array_agg(x->4 order by t desc))[1] as cl
      from b group by 1
    )
    select coalesce(jsonb_agg(jsonb_build_array(k, op, hi, lo, cl) order by k), '[]'::jsonb) from g);
end $function$;
revoke all on function public.desk_hist_agg(text, text, int, bigint, bigint) from public;
grant execute on function public.desk_hist_agg(text, text, int, bigint, bigint) to anon, authenticated;
