-- TypeLink 2: card targets may only be event players.
-- Coaches and spectators must never be valid recipients of targeted cards,
-- even if someone bypasses the client-side player selector.

do $patch$
declare
  v_definition text;
  v_old text := $old$
  if v_card.target_scope in ('opponent', 'either') and v_target_id is not null then
    if not exists (select 1 from public.profiles p where p.id = v_target_id) then
      raise exception 'El entrenador seleccionado no existe.' using errcode = 'P0002';
    end if;
  end if;
$old$;
  v_new text := $new$
  if v_card.target_scope in ('opponent', 'either') and v_target_id is not null then
    if not exists (
      select 1
      from public.profiles p
      where p.id = v_target_id
        and p.event_role = 'player'
    ) then
      raise exception 'Solo puedes lanzar cartas a jugadores.' using errcode = '42501';
    end if;
  end if;
$new$;
begin
  select pg_catalog.pg_get_functiondef(
    'app_private.play_card_core(uuid,uuid)'::regprocedure
  ) into v_definition;

  if position('and p.event_role = ''player''' in v_definition) = 0 then
    if position(v_old in v_definition) = 0 then
      raise exception 'No se encontró la validación de objetivo esperada en play_card_core.';
    end if;
    v_definition := replace(v_definition, v_old, v_new);
    execute v_definition;
  end if;
end;
$patch$;
