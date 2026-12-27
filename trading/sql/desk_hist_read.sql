-- Page Graphiques : lecture des bougies M1 enregistrées par le pont, par tranche de 10 jours au plus (lecture seule).
-- Les journées exportées avant le pont 1.08 ont une heure de trop pendant l'heure d'été américaine : corrigé ici,
-- comme dans desk_hist_agg ; quand la même journée a été renvoyée à la bonne heure, seule la bonne est donnée.
create or replace function public.desk_hist_read(p_key text, p_sym text, p_from bigint, p_before bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare sid uuid;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  return (
    with r as (
      select h.t0, h.bars, (h.updated_at < '2026-12-01' and extract(epoch from (to_timestamp(h.t0) at time zone 'America/New_York') - (to_timestamp(h.t0) at time zone 'UTC')) = -14400) as vieux
      from public.desk_hist h
      where h.space_id = sid and h.sym = p_sym and h.tf = 'M1'
        and h.t0 >= greatest(p_from, p_before - 10 * 86400) and h.t0 < p_before
    )
    select coalesce(jsonb_agg(case when r.vieux
        then (select coalesce(jsonb_agg(jsonb_set(x, '{0}', to_jsonb((x->>0)::bigint - 3600)) order by o), '[]'::jsonb) from jsonb_array_elements(r.bars) with ordinality q(x, o))
        else r.bars end order by r.t0), '[]'::jsonb)
    from r
    where not (r.vieux and exists (select 1 from public.desk_hist h2 where h2.space_id = sid and h2.sym = p_sym and h2.tf = 'M1' and h2.t0 = r.t0 - 3600)));
end $function$;
revoke all on function public.desk_hist_read(text, text, bigint, bigint) from public;
grant execute on function public.desk_hist_read(text, text, bigint, bigint) to anon, authenticated;
