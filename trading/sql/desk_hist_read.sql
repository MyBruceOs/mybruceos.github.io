-- Page Graphiques : lecture des bougies M1 enregistrées par le pont, par tranche de 10 jours au plus (lecture seule)
create or replace function public.desk_hist_read(p_key text, p_sym text, p_from bigint, p_before bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare sid uuid;
begin
  sid := public.desk_space_for(p_key);
  if sid is null then raise exception 'unknown key' using errcode = '28000'; end if;
  return (select coalesce(jsonb_agg(h.bars order by h.t0), '[]'::jsonb) from public.desk_hist h
          where h.space_id = sid and h.sym = p_sym and h.tf = 'M1'
            and h.t0 >= greatest(p_from, p_before - 10 * 86400) and h.t0 < p_before);
end $function$;
revoke all on function public.desk_hist_read(text, text, bigint, bigint) from public;
grant execute on function public.desk_hist_read(text, text, bigint, bigint) to anon, authenticated;
