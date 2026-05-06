-- Fix: pg_advisory_xact_lock has signatures (bigint) and (int, int), NOT (bigint, bigint).
-- The original create_dm passed two bigints and failed at runtime with:
--   "function pg_advisory_xact_lock(bigint, bigint) does not exist"
-- This rewrites the lock key as a single composite bigint hash that is order-independent.

CREATE OR REPLACE FUNCTION public.create_dm(other_uuid uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  cid uuid;
  pair_key bigint;
begin
  if me is null then raise exception 'Not authenticated'; end if;
  if other_uuid is null then raise exception 'other_uuid required'; end if;
  if other_uuid = me then raise exception 'Cannot DM yourself'; end if;

  if not exists (
    select 1 from public.profiles
     where id = other_uuid and is_active = true
  ) then
    raise exception 'Target user not found or inactive';
  end if;

  -- Stable per-pair advisory lock key (order-independent, single bigint).
  pair_key := hashtextextended(
    least(me::text, other_uuid::text) || '|' || greatest(me::text, other_uuid::text),
    0
  );
  perform pg_advisory_xact_lock(pair_key);

  select c.id into cid
    from public.conversations c
   where c.kind = 'dm'
     and exists (
       select 1 from public.conversation_members m1
        where m1.conversation_id = c.id and m1.user_id = me
     )
     and exists (
       select 1 from public.conversation_members m2
        where m2.conversation_id = c.id and m2.user_id = other_uuid
     )
     and (
       select count(*) from public.conversation_members mc
        where mc.conversation_id = c.id
     ) = 2
   limit 1;

  if cid is not null then return cid; end if;

  insert into public.conversations (kind, created_by)
       values ('dm', me)
    returning id into cid;

  insert into public.conversation_members (conversation_id, user_id)
       values (cid, me), (cid, other_uuid);

  return cid;
end;
$function$;
