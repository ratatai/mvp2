create or replace function member_hub.run(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); target uuid:=(args->>'item')::uuid; peer uuid:=(args->>'peer')::uuid;
 owner_id uuid; ids uuid[]; visible boolean; result jsonb;
begin
 if op in ('seller','view','save','send','rate','read') then
   select user_id,status='active' and moderation_status='approved' into owner_id,visible from public.listings where id=target;
   if owner_id is null or (op in ('seller','view','save') and not visible) then raise exception 'unavailable'; end if;
 end if;
 if op='seller' then
   return jsonb_build_object('name',(select display_name from public.profiles where id=owner_id),
   'stars',(select round(avg(stars),1) from member_hub.ratings where seller=owner_id),
   'votes',(select count(*) from member_hub.ratings where seller=owner_id),
   'items',(select jsonb_agg(jsonb_build_object('title',title,'slug',slug,'price',price) order by updated_at desc)
    from public.listings where user_id=owner_id and status='active' and moderation_status='approved'));
 end if;
 if me is null then raise exception 'login'; end if;
 if op='view' then
   if me<>owner_id then insert into member_hub.visits(member,item) values(me,target) on conflict do nothing; end if;
   return jsonb_build_object('mine',me=owner_id,'saved',exists(select from member_hub.likes where member=me and item=target));
 elsif op='save' then
   insert into member_hub.likes(member,item) values(me,target) on conflict do nothing;
 elsif op='forget' then
   delete from member_hub.likes where member=me and item=target;
 elsif op='send' then
   if me<>owner_id then peer:=owner_id; end if;
   if (me=owner_id or not visible) and not exists(select from member_hub.messages where item=target and recipient=me and sender=peer)
   then raise exception 'no conversation'; end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(me::text));
   if (select count(*) from member_hub.messages where sender=me and sent>now()-interval '1 minute')>=12 then raise exception 'limit'; end if;
   insert into member_hub.messages(item,sender,recipient,body) values(target,me,peer,trim(args->>'body'));
 elsif op='read' then
   update member_hub.messages set seen=true where recipient=me and sender=peer and item=target and not seen and id in (select value::uuid from jsonb_array_elements_text(args->'ids'));
 elsif op='rate' then
   if not exists(select from member_hub.messages where item=target and sender=owner_id and recipient=me) then raise exception 'no reply'; end if;
   insert into member_hub.ratings values(me,owner_id,(args->>'stars')::int)
    on conflict(member,seller) do update set stars=excluded.stars;
 elsif op in ('trash','restore','archive','sold') then
   select array_agg(distinct value::uuid) into ids from jsonb_array_elements_text(args->'ids');
   if coalesce(cardinality(ids),0) not between 1 and 100 then raise exception 'size'; end if;
   perform id from public.listings where id=any(ids) and user_id=me order by id for update;
   if (select count(*) from public.listings where id=any(ids) and user_id=me)<>cardinality(ids) then raise exception 'ownership'; end if;
   if op='restore' then
     if (select count(*) from member_hub.bin where item=any(ids))<>cardinality(ids) then raise exception 'not in bin'; end if;
     delete from member_hub.bin where item=any(ids);
     if (select count(*) from public.listings where id=any(ids) and status='archived')<>cardinality(ids) then raise exception 'status'; end if;
     update public.listings set status='draft' where id=any(ids);
   else
     if exists(select from member_hub.bin where item=any(ids)) or (op='sold' and exists(select from public.listings where id=any(ids) and status<>'active')) then raise exception 'status'; end if;
     update public.listings set status=case when op='sold' then 'sold' else 'archived' end where id=any(ids);
     if op='trash' then insert into member_hub.bin(item) select unnest(ids); end if;
   end if;
 elsif op='close' then
   insert into member_hub.closures(member) values(me) on conflict do nothing;
 elsif op='cancel' then
   delete from member_hub.closures where member=me;
 elsif op='overview' then
   return jsonb_build_object('unread',(select count(*) from member_hub.messages where recipient=me and not seen),
    'closing',exists(select from member_hub.closures where member=me),
    'stats',(select jsonb_object_agg(l.id,jsonb_build_object('removed',b.removed,
    'views',(select count(*) from member_hub.visits v where v.item=l.id),
    'likes',(select count(*) from member_hub.likes f where f.item=l.id))) from public.listings l left join member_hub.bin b on b.item=l.id where l.user_id=me));
 elsif op='favorites' then
   select jsonb_agg(jsonb_build_object('item',f.item,'title',l.title,'slug',l.slug,'price',l.price,'city',l.city) order by f.saved desc)
    into result from member_hub.likes f left join public.listings l on l.id=f.item and l.status='active' and l.moderation_status='approved' where f.member=me;
   return coalesce(result,'[]');
 elsif op='wallet' then
   return jsonb_build_object('balance',(select coalesce(sum(cents),0) from member_hub.ledger where member=me),
    'entries',coalesce((select jsonb_agg(jsonb_build_object('id',id,'amount',cents,'reason',reason,'date',posted) order by posted desc) from member_hub.ledger where member=me),'[]'::jsonb));
 elsif op='inbox' then
   select jsonb_agg(jsonb_build_object('item',m.item,'id',m.id,'name',p.display_name,'peer',p.id,
    'mine',m.sender=me,'seen',m.seen,'date',m.sent,'body',m.body,'seller',l.user_id=me,
    'title',case when l.status='active' and l.moderation_status='approved' or l.user_id=me then l.title end,
    'rating',(select stars from member_hub.ratings where member=me and seller=p.id)) order by m.sent desc,m.id)
    into result from member_hub.messages m join public.listings l on l.id=m.item
    join public.profiles p on p.id=case when m.sender=me then m.recipient else m.sender end
    where me in (m.sender,m.recipient);
   return coalesce(result,'[]');
 else raise exception 'invalid'; end if;
 return 'true';
end $$;
revoke all on function member_hub.run(text,jsonb) from public,anon,authenticated;
grant execute on function member_hub.run(text,jsonb) to authenticated,anon;
