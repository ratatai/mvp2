-- Promotional AI credits only. No relation to orders or cash balances.
create table member_hub.ai_credits (
  member uuid not null references public.profiles(id) on delete cascade,
  id uuid primary key default gen_random_uuid(),
  reason text not null,
  amount integer not null,
  posted timestamptz not null default now(),
  check ((reason='welcome' and amount=500) or (reason='photo' and amount=-10))
);
alter table member_hub.ai_credits enable row level security;
revoke all on member_hub.ai_credits from public,anon,authenticated;
create unique index one_ai_welcome on member_hub.ai_credits(member) where reason='welcome';
create index ai_history on member_hub.ai_credits(member,posted desc);

create function member_hub.welcome_credit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into member_hub.ai_credits(member,reason,amount) values(new.id,'welcome',500)
    on conflict do nothing;
  return new;
end $$;
revoke all on function member_hub.welcome_credit() from public,anon,authenticated;
create trigger welcome_credit after insert on public.profiles
  for each row execute function member_hub.welcome_credit();

create function member_hub.credits(action text, ticket uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  remaining bigint;
begin
  if me is null then raise exception 'login'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('credits-'||me::text));
  select coalesce(sum(amount),0) into remaining from member_hub.ai_credits where member=me;
  if action='balance' then return to_jsonb(remaining); end if;
  if action='wallet' then
    return jsonb_build_object('balance',remaining,'entries',coalesce(
      (select jsonb_agg(jsonb_build_object('id',id,'reason',reason,'amount',amount,'date',posted)
       order by posted desc,id) from member_hub.ai_credits where member=me),'[]'::jsonb));
  end if;
  if action='photo' and ticket is not null then
    if exists(select from member_hub.ai_credits where member=me and id=ticket and reason='photo')
      then return 'true'; end if;
    if remaining<10 then return 'false'; end if;
    insert into member_hub.ai_credits(member,id,reason,amount) values(me,ticket,'photo',-10);
    return 'true';
  end if;
  raise exception 'invalid';
end $$;
revoke all on function member_hub.credits(text,uuid) from public,anon,authenticated;
grant execute on function member_hub.credits(text,uuid) to authenticated;
create function public.agent_credits(action text,ticket uuid default null) returns jsonb
language sql security invoker set search_path='' as $$
  select member_hub.credits(action,ticket)
$$;
revoke all on function public.agent_credits(text,uuid) from public,anon;
grant execute on function public.agent_credits(text,uuid) to authenticated;
