-- TypeLink 2: Tramo 11 is the protected Champion stage, 12 is the secret postgame, 13 is the protected ending.
-- Existing players who had reached the old Tramo 12 were already champions; preserve that status as Tramo 11.
update public.player_tramo_progress
set current_tramo = 11, updated_at = pg_catalog.now()
where current_tramo = 12;

create or replace function app_private.enforce_typelink_tramo_limit()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.current_tramo > 13 then
    raise exception 'El Tramo 13 es el final de la aventura. No existen más tramos.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

create or replace function app_private.block_card_plays_against_champion()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_target_tramo integer := 0;
begin
  if new.activity_type <> 'play'
     or new.target_id is null
     or new.actor_id is null
     or new.actor_id = new.target_id then
    return new;
  end if;

  select coalesce(pt.current_tramo, 0)
    into v_target_tramo
  from public.player_tramo_progress pt
  where pt.owner_id = new.target_id;

  if coalesce(v_target_tramo, 0) in (11, 13) then
    raise exception 'Este entrenador está protegido en este tramo. No puedes lanzarle cartas.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$function$;
