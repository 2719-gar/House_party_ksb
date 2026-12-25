-- House Party: live RSVPs. Run once in the Supabase SQL editor.
-- The tables sit in a private schema the web API cannot reach. The site only
-- calls the functions below. Reading or deleting replies needs the
-- party's host key, which stays in the host's browser and is stored here
-- only as a hash.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.parties (
  id text primary key check (length(id) between 6 and 20),
  key_hash bytea not null,
  created_at timestamptz not null default now()
);

create sequence if not exists private.reply_order;

create table if not exists private.replies (
  party text not null references private.parties (id) on delete cascade,
  guest text not null check (length(guest) between 6 and 20),
  data jsonb not null,
  seq bigint not null,
  updated_at timestamptz not null default now(),
  primary key (party, guest)
);

alter table private.parties enable row level security;
alter table private.replies enable row level security;

-- Host: register a party. True when the key belongs to it.
create or replace function public.open_party(p_party text, p_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(length(p_key), 0) <> 32 or coalesce(length(p_party), 0) not between 6 and 20 then return false; end if;
  insert into private.parties (id, key_hash) values (p_party, sha256(convert_to(p_key, 'UTF8'))) on conflict (id) do nothing;
  return exists (select 1 from private.parties where id = p_party and key_hash = sha256(convert_to(p_key, 'UTF8')));
end $$;

-- Guest: save an answer. Sending again replaces that guest's earlier answer.
create or replace function public.send_reply(p_party text, p_guest text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(length(p_guest), 0) not between 6 and 20 or p_data is null or jsonb_typeof(p_data) <> 'object'
     or octet_length(p_data::text) > 6000 or coalesce(p_data ->> 's', '') not in ('yes', 'maybe', 'no') then return false; end if;
  -- One reply at a time per party, so the host never skips one while reading.
  perform 1 from private.parties where id = p_party for update;
  if not found then return false; end if;
  if (select count(*) from private.replies where party = p_party) >= 500
     and not exists (select 1 from private.replies where party = p_party and guest = p_guest) then return false; end if;
  insert into private.replies (party, guest, data, seq) values (p_party, p_guest, p_data, nextval('private.reply_order'))
  on conflict (party, guest) do update set data = excluded.data, seq = excluded.seq, updated_at = now();
  return true;
end $$;

-- Host: replies newer than the last one seen.
create or replace function public.read_replies(p_party text, p_key text, p_after bigint default 0)
returns table (guest text, data jsonb, seq bigint) language sql stable security definer set search_path = '' as $$
  select r.guest, r.data, r.seq from private.replies r join private.parties p on p.id = r.party
  where p.id = p_party and p.key_hash = sha256(convert_to(p_key, 'UTF8')) and r.seq > p_after
  order by r.seq
$$;

-- Host: delete one guest's reply, or the whole party when p_guest is null.
create or replace function public.delete_replies(p_party text, p_key text, p_guest text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.parties where id = p_party and key_hash = sha256(convert_to(p_key, 'UTF8'))) then return false; end if;
  if p_guest is null then delete from private.parties where id = p_party;
  else delete from private.replies where party = p_party and guest = p_guest; end if;
  return true;
end $$;

revoke all on function public.open_party(text, text), public.send_reply(text, text, jsonb),
  public.read_replies(text, text, bigint), public.delete_replies(text, text, text) from public, authenticated;
grant execute on function public.open_party(text, text), public.send_reply(text, text, jsonb),
  public.read_replies(text, text, bigint), public.delete_replies(text, text, text) to anon;

-- House Party: short invite links. Safe to run more than once.
alter table private.parties add column if not exists invite jsonb;

-- Host: save the card, details and questions behind the short link.
create or replace function public.save_invite(p_party text, p_key text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 30000 then return false; end if;
  if not public.open_party(p_party, p_key) then return false; end if;
  update private.parties set invite = p_data where id = p_party;
  return true;
end $$;

-- Guest: open an invite. Anyone with the link's code can read it.
create or replace function public.read_invite(p_party text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select invite from private.parties where id = p_party
$$;

revoke all on function public.save_invite(text, text, jsonb), public.read_invite(text) from public, authenticated;
grant execute on function public.save_invite(text, text, jsonb), public.read_invite(text) to anon;
