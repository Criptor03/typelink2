-- TypeLink 2: full event reset for the pre-event adaptation period.
-- Keeps accounts, roles, coaches, profiles and synced Pokémon data.
-- Resets only gameplay/event state so the real adventure can start cleanly.

create or replace function app_private.admin_reset_event_core()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_player_count integer := 0;
  v_cards_deleted integer := 0;
  v_effects_deleted integer := 0;
  v_unlocks_deleted integer := 0;
  v_activity_deleted integer := 0;
  v_notifications_deleted integer := 0;
  v_type_rows_reset integer := 0;
  v_typeleague_matches_deleted integer := 0;
begin
  perform app_private.require_admin();

  perform pg_catalog.pg_advisory_xact_lock(987654321);

  select count(*)::integer
    into v_player_count
  from public.profiles
  where event_role = 'player';

  -- Remove event gameplay state first.
  delete from public.player_cards
  where owner_id in (
    select id from public.profiles where event_role = 'player'
  );
  get diagnostics v_cards_deleted = row_count;

  delete from public.player_effects
  where owner_id in (
    select id from public.profiles where event_role = 'player'
  );
  get diagnostics v_effects_deleted = row_count;

  delete from public.player_roulette_unlocks
  where owner_id in (
    select id from public.profiles where event_role = 'player'
  );
  get diagnostics v_unlocks_deleted = row_count;

  -- Reset every Pokémon type to its initial available state.
  update public.player_type_status pts
  set is_enabled = true,
      updated_at = pg_catalog.now()
  where pts.owner_id in (
    select id from public.profiles where event_role = 'player'
  );
  get diagnostics v_type_rows_reset = row_count;

  -- Recreate clean progression rows for all current players.
  delete from public.player_tramo_progress
  where owner_id in (
    select id from public.profiles where event_role = 'player'
  );

  insert into public.player_tramo_progress (
    owner_id,
    current_tramo,
    spins_remaining,
    bonus_spins_remaining
  )
  select
    p.id,
    0,
    0,
    0
  from public.profiles p
  where p.event_role = 'player';

  -- Reset the global event progression marker as well.
  update public.event_settings
  set current_tramo = 0,
      updated_at = pg_catalog.now()
  where singleton = true;

  -- The wall/history is event state too: start the real event with an empty log.
  delete from public.card_activity;
  get diagnostics v_activity_deleted = row_count;

  -- Remove all event notifications so no participant enters the real event
  -- with old test alerts.
  delete from public.notifications;
  get diagnostics v_notifications_deleted = row_count;

  -- Test tournament results are also event state and must not carry over.
  delete from public.typeleague_matches;
  get diagnostics v_typeleague_matches_deleted = row_count;

  return pg_catalog.jsonb_build_object(
    'success', true,
    'players_reset', v_player_count,
    'cards_deleted', v_cards_deleted,
    'effects_deleted', v_effects_deleted,
    'roulette_unlocks_deleted', v_unlocks_deleted,
    'type_status_rows_reset', v_type_rows_reset,
    'activity_deleted', v_activity_deleted,
    'notifications_deleted', v_notifications_deleted,
    'typeleague_matches_deleted', v_typeleague_matches_deleted,
    'tramo_reset_to', 0,
    'spins_reset_to', 0,
    'bonus_spins_reset_to', 0,
    'event_settings_tramo_reset_to', 0,
    'synced_pokemon_preserved', true,
    'profiles_preserved', true,
    'roles_and_coaches_preserved', true
  );
end;
$function$;

create or replace function public.admin_reset_event()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select app_private.admin_reset_event_core();
$function$;

revoke all on function app_private.admin_reset_event_core() from public, anon;
grant execute on function app_private.admin_reset_event_core() to authenticated;

revoke all on function public.admin_reset_event() from public, anon;
grant execute on function public.admin_reset_event() to authenticated;
