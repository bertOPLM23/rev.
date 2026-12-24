-- 24/12/2026 : envoi avec vérification (projet Supabase « Mes révisions », jamais « Suivi J »).
-- Ce fichier ne se déploie pas avec le site : il garde la trace de la fonction ajoutée au serveur.
-- Problème : revis_n_push ne sait pas si l'appareil a vu la dernière version d'un paquet. Un envoi plus ancien était refusé sans prévenir,
-- un envoi plus récent écrasait ce qu'un autre appareil venait d'écrire : dans les deux cas une carte ajoutée pouvait disparaître.
-- p_seen = « rev » rendu par la lecture (revis_n_pull) qui précède l'envoi. Un nœud écrit par quelqu'un d'autre depuis cette lecture n'est pas remplacé :
-- son identifiant est rendu dans « ko », et l'appareil relit, fusionne puis renvoie.
-- « av » = dernier « rev » juste avant l'envoi : s'il dépasse ce que l'appareil a vu, quelqu'un a écrit entre-temps (même dans un autre paquet) et l'appareil relit.
-- Fonction ajoutée, rien de modifié : revis_n_push reste en place pour les anciennes versions de l'app. Aucune table ni aucun droit de table ne change.
create or replace function public.revis_n_push2(p_hash text, p_nodes jsonb, p_seen bigint)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare mx bigint; av bigint; ko jsonb;
begin
  if char_length(p_hash) <> 64 or p_seen is null or jsonb_typeof(p_nodes) <> 'array'
     or jsonb_array_length(p_nodes) > 500 or pg_column_size(p_nodes) > 4000000 then
    raise exception 'invalid';
  end if;
  if exists (select 1 from jsonb_array_elements(p_nodes) n
             where jsonb_typeof(n) <> 'object' or char_length(coalesce(n->>'id', '')) not between 1 and 100) then
    raise exception 'invalid';
  end if;
  perform pg_advisory_xact_lock(hashtext('revis:' || p_hash));
  if (select count(*) from public.revis_node where code_hash = p_hash) > 20000 then
    raise exception 'quota';
  end if;
  select coalesce(max(rev), 0) into av from public.revis_node where code_hash = p_hash;
  with x as (
    select distinct on (n->>'id') n, n->>'id' as nid, coalesce(nullif(n->>'u', '')::numeric, 0)::bigint as nu
    from jsonb_array_elements(p_nodes) n
    order by n->>'id', coalesce(nullif(n->>'u', '')::numeric, 0) desc
  ), w as (
    insert into public.revis_node (code_hash, id, data, u, rev)
    select p_hash, x.nid, x.n, x.nu, nextval('public.revis_node_rev_seq') from x
    on conflict (code_hash, id) do update
      set data = excluded.data, u = excluded.u, rev = excluded.rev, updated_at = now()
      where revis_node.rev <= p_seen and excluded.u >= revis_node.u
    returning id
  )
  select coalesce(jsonb_agg(x.nid order by x.nid), '[]'::jsonb) into ko
  from x where not exists (select 1 from w where w.id = x.nid);
  select coalesce(max(rev), 0) into mx from public.revis_node where code_hash = p_hash;
  return jsonb_build_object('rev', mx, 'av', av, 'ko', ko);
end $function$;

revoke all on function public.revis_n_push2(text, jsonb, bigint) from public;
grant execute on function public.revis_n_push2(text, jsonb, bigint) to anon, authenticated;

-- Retour arrière : drop function public.revis_n_push2(text, jsonb, bigint);  (l'app reprend alors seule l'ancien envoi)
