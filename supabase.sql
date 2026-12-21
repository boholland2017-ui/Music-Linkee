-- Music Linkee v2.2. Run in a NEW Supabase project's SQL editor.
-- All deck access goes through authenticated RPCs. No client table access.
begin;
create table if not exists public.ml_decks (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 100),
 kind text not null check (kind in ('private','collaborative')),
 cards jsonb not null default '[]'::jsonb check (jsonb_typeof(cards)='array'),
 version integer not null default 1, updated_at timestamptz not null default now()
);
create table if not exists public.ml_members (
 deck_id uuid references public.ml_decks(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 role text not null check (role in ('editor','viewer')), primary key(deck_id,user_id)
);
create table if not exists public.ml_invites (
 code text primary key, deck_id uuid not null references public.ml_decks(id) on delete cascade,
 mode text not null check (mode in ('editor','viewer','copy')), expires_at timestamptz not null default now()+interval '7 days',
 created_at timestamptz not null default now()
);
alter table public.ml_decks enable row level security;
alter table public.ml_members enable row level security;
alter table public.ml_invites enable row level security;
revoke all on public.ml_decks,public.ml_members,public.ml_invites from public,anon,authenticated;
-- Helper functions are deliberately not exposed to API roles.
create or replace function public.ml_role(p_id uuid) returns text language sql stable security definer set search_path='' as $$
 select case when d.owner_id=auth.uid() then 'owner' else (select m.role from public.ml_members m where m.deck_id=d.id and m.user_id=auth.uid()) end from public.ml_decks d where d.id=p_id
$$;
create or replace function public.ml_row(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',d.id,'name',d.name,'kind',d.kind,'cards',d.cards,'version',d.version,'role',public.ml_role(d.id),'invite',case when d.owner_id=auth.uid() then (select jsonb_build_object('code',i.code,'mode',i.mode,'expires',i.expires_at) from public.ml_invites i where i.deck_id=d.id and i.expires_at>now() order by i.created_at desc limit 1) else null end) from public.ml_decks d where d.id=p_id and public.ml_role(d.id) is not null
$$;
create or replace function public.ml_validate(p_cards jsonb) returns void language plpgsql immutable set search_path='' as $$
declare c jsonb; s jsonb;
begin
 if p_cards is null or jsonb_typeof(p_cards)<>'array' or jsonb_array_length(p_cards)>10000 or octet_length(p_cards::text)>12000000 then raise exception 'Invalid or oversized deck'; end if;
 for c in select value from jsonb_array_elements(p_cards) loop
  if jsonb_typeof(c)<>'object' or coalesce(c->>'id','')='' or coalesce(c->>'answer','')='' or jsonb_typeof(c->'songs') is distinct from 'array' or coalesce(c->>'letter','') !~ '^[0-5]$' then raise exception 'Invalid card'; end if;
  if jsonb_array_length(c->'songs')<>4 then raise exception 'Four songs required'; end if;
  for s in select value from jsonb_array_elements(c->'songs') loop
   if coalesce(s->>'title','')='' or coalesce(s->>'artist','')='' or coalesce(s->>'clue','')='' then raise exception 'Invalid song'; end if;
  end loop;
 end loop;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_cards))<>jsonb_array_length(p_cards) then raise exception 'Duplicate card ID'; end if;
end $$;
create or replace function public.ml_list() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(public.ml_row(d.id) order by d.updated_at desc),'[]'::jsonb) from public.ml_decks d where auth.uid() is not null and public.ml_role(d.id) is not null
$$;
create or replace function public.ml_create(p_name text,p_kind text,p_cards jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 perform public.ml_validate(p_cards);
 insert into public.ml_decks(owner_id,name,kind,cards) values(auth.uid(),p_name,p_kind,p_cards) returning id into v_id;
 return public.ml_row(v_id);
end $$;
create or replace function public.ml_update(p_id uuid,p_version integer,p_name text,p_kind text,p_cards jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare r text; d public.ml_decks%rowtype; v integer;
begin
 select * into d from public.ml_decks where id=p_id for update;
 r:=public.ml_role(p_id);
 if r is null or r not in ('owner','editor') then raise exception 'No edit permission'; end if;
 if d.version is distinct from p_version then raise exception 'Version conflict; sync again'; end if;
 if r='editor' and (d.name is distinct from p_name or d.kind is distinct from p_kind) then raise exception 'Only the owner can change deck settings'; end if;
 perform public.ml_validate(p_cards);
 update public.ml_decks set name=p_name,kind=p_kind,cards=p_cards,version=version+1,updated_at=now() where id=p_id returning version into v;
 if d.kind='collaborative' and p_kind='private' then delete from public.ml_members where deck_id=p_id; delete from public.ml_invites where deck_id=p_id; end if;
 return v;
end $$;
create or replace function public.ml_invite(p_id uuid,p_mode text) returns text language plpgsql security definer set search_path='' as $$
declare k text; c text;
begin
 select kind into k from public.ml_decks where id=p_id and owner_id=auth.uid() for update;
 if not found then raise exception 'Only the owner can invite'; end if;
 if p_mode not in ('editor','viewer','copy') or (k<>'collaborative' and p_mode<>'copy') then raise exception 'Invalid invitation mode'; end if;
 c:=upper(replace(gen_random_uuid()::text,'-',''));
 insert into public.ml_invites(code,deck_id,mode) values(c,p_id,p_mode);
 return c;
end $$;
create or replace function public.ml_join(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.ml_invites%rowtype; d public.ml_decks%rowtype; v_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select * into i from public.ml_invites where code=upper(trim(p_code)) and expires_at>now();
 if not found then raise exception 'Invalid or expired invitation'; end if;
 select * into d from public.ml_decks where id=i.deck_id for update;
 -- Recheck after acquiring deck lock in case the owner revoked access.
 if not exists(select 1 from public.ml_invites where code=i.code and expires_at>now()) then raise exception 'Invitation revoked'; end if;
 if i.mode='copy' then
  insert into public.ml_decks(owner_id,name,kind,cards) values(auth.uid(),d.name,'private',d.cards) returning id into v_id;
  return public.ml_row(v_id);
 end if;
 if d.kind<>'collaborative' then raise exception 'Deck is private'; end if;
 if d.owner_id<>auth.uid() then insert into public.ml_members(deck_id,user_id,role) values(d.id,auth.uid(),i.mode) on conflict(deck_id,user_id) do update set role=case when public.ml_members.role='editor' then 'editor' else excluded.role end; end if;
 return public.ml_row(d.id);
end $$;
create or replace function public.ml_revoke(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.ml_decks where id=p_id and owner_id=auth.uid() for update;
 if not found then raise exception 'Only the owner can revoke'; end if;
 delete from public.ml_invites where deck_id=p_id;
end $$;
create or replace function public.ml_remove(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if exists(select 1 from public.ml_decks where id=p_id and owner_id=auth.uid()) then delete from public.ml_decks where id=p_id and owner_id=auth.uid();
 else delete from public.ml_members where deck_id=p_id and user_id=auth.uid(); end if;
end $$;
revoke all on function public.ml_role(uuid),public.ml_row(uuid),public.ml_validate(jsonb),public.ml_list(),public.ml_create(text,text,jsonb),public.ml_update(uuid,integer,text,text,jsonb),public.ml_invite(uuid,text),public.ml_join(text),public.ml_revoke(uuid),public.ml_remove(uuid) from public,anon,authenticated;
grant execute on function public.ml_list(),public.ml_create(text,text,jsonb),public.ml_update(uuid,integer,text,text,jsonb),public.ml_invite(uuid,text),public.ml_join(text),public.ml_revoke(uuid),public.ml_remove(uuid) to authenticated;
create table if not exists public.ml_user_favourites (
 user_id uuid not null references auth.users(id) on delete cascade,
 card_key text not null check (char_length(card_key) between 1 and 300),
 selected boolean not null, primary key(user_id,card_key)
);
alter table public.ml_user_favourites enable row level security;
revoke all on public.ml_user_favourites from public,anon,authenticated;
create or replace function public.ml_favourites(p_changes jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare k text; v jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(p_changes) is distinct from 'object' or octet_length(p_changes::text)>1000000 then raise exception 'Invalid favourites'; end if;
 for k,v in select key,value from jsonb_each(p_changes) loop
  if char_length(k)>300 or jsonb_typeof(v)<>'boolean' or k !~ '^(default:|cloud:)' then raise exception 'Invalid favourite'; end if;
  insert into public.ml_user_favourites(user_id,card_key,selected) values(auth.uid(),k,(v::text)::boolean)
  on conflict(user_id,card_key) do update set selected=excluded.selected;
 end loop;
 return (select coalesce(jsonb_object_agg(card_key,selected),'{}'::jsonb) from public.ml_user_favourites where user_id=auth.uid());
end $$;
revoke all on function public.ml_favourites(jsonb) from public,anon,authenticated;
grant execute on function public.ml_favourites(jsonb) to authenticated;
commit;
