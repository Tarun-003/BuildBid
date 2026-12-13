create type public.app_role as enum ('builder', 'client');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.builders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  name text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);
grant select on public.builders to authenticated;
grant all on public.builders to service_role;
alter table public.builders enable row level security;

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  builder_id uuid not null references public.builders(id) on delete cascade,
  user_id uuid unique,
  client_id text not null unique check (client_id ~ '^CLT-[0-9]{4}-[0-9]{4}$'),
  activation_code text not null check (activation_code ~ '^[0-9]{6}$'),
  is_activated boolean not null default false,
  emd_verified boolean not null default false,
  permissions jsonb not null default '{"bid":true,"view_own_projects":true}'::jsonb,
  name text not null,
  phone text not null,
  email text not null,
  type text not null check (type in ('Custom Build Client', 'Auction Bidder')),
  created_at date not null default current_date
);
grant select on public.clients to authenticated;
grant all on public.clients to service_role;
alter table public.clients enable row level security;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  builder_id uuid not null references public.builders(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  slug text not null unique,
  name text not null,
  kind text not null check (kind in ('custom', 'spec')),
  location text not null,
  base_budget numeric(14,0) not null check (base_budget >= 0),
  planned_handover date not null,
  status text not null check (status in ('Under Construction', 'Completed', 'Released for Bid', 'Reserved')),
  passport_id text unique,
  image_url text,
  created_at timestamptz not null default now()
);
grant select on public.projects to authenticated;
grant all on public.projects to service_role;
alter table public.projects enable row level security;

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  name text not null,
  position integer not null,
  planned_start date not null,
  planned_end date not null,
  actual_start date,
  actual_end date,
  percent integer not null default 0 check (percent between 0 and 100),
  unique (project_id, position)
);
grant select on public.milestones to authenticated;
grant all on public.milestones to service_role;
alter table public.milestones enable row level security;

create table public.daily_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  date date not null,
  weather text not null check (weather in ('Sunny', 'Cloudy', 'Rain', 'Heavy Rain', 'Windy')),
  notes text not null,
  photos text[] not null default '{}',
  author text not null,
  created_at timestamptz not null default now()
);
grant select on public.daily_updates to authenticated;
grant all on public.daily_updates to service_role;
alter table public.daily_updates enable row level security;

create table public.change_orders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  title text not null,
  description text not null,
  cost numeric(14,0) not null check (cost >= 0),
  days integer not null default 0,
  status text not null default 'Pending' check (status in ('Pending', 'Approved')),
  signed_by text,
  signed_at date,
  created_at date not null default current_date
);
grant select on public.change_orders to authenticated;
grant all on public.change_orders to service_role;
alter table public.change_orders enable row level security;

create table public.selections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  category_id text not null,
  option_id text not null,
  unique (project_id, category_id)
);
grant select on public.selections to authenticated;
grant all on public.selections to service_role;
alter table public.selections enable row level security;

create table public.snag_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  logged_by_client_id uuid references public.clients(id) on delete set null,
  room text not null,
  description text not null,
  resolved boolean not null default false,
  logged_at date not null default current_date
);
grant select on public.snag_items to authenticated;
grant all on public.snag_items to service_role;
alter table public.snag_items enable row level security;

create table public.auctions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  title text not null,
  location text not null,
  image_url text not null,
  mode text not null check (mode in ('live', 'sealed')),
  base_price numeric(14,0) not null check (base_price > 0),
  increment numeric(14,0) not null check (increment > 0),
  ends_at timestamptz not null,
  paused_remaining_ms bigint,
  status text not null check (status in ('Live', 'Paused', 'Ended', 'Reserved')),
  extensions integer not null default 0,
  specs jsonb not null,
  winner_bid_id uuid,
  created_at timestamptz not null default now(),
  unique (project_id)
);
grant select on public.auctions to authenticated;
grant all on public.auctions to service_role;
alter table public.auctions enable row level security;

create table public.auction_private (
  auction_id uuid primary key references public.auctions(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  reserve_price numeric(14,0) not null check (reserve_price > 0)
);
grant select on public.auction_private to authenticated;
grant all on public.auction_private to service_role;
alter table public.auction_private enable row level security;

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  placed_at timestamptz not null default now(),
  is_auto boolean not null default false
);
grant select on public.bids to authenticated;
grant all on public.bids to service_role;
alter table public.bids enable row level security;

create table public.auto_bids (
  auction_id uuid not null references public.auctions(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  max_amount numeric(14,0) not null check (max_amount > 0),
  updated_at timestamptz not null default now(),
  primary key (auction_id, client_id)
);
grant select on public.auto_bids to authenticated;
grant all on public.auto_bids to service_role;
alter table public.auto_bids enable row level security;

create table public.booking_invoices (
  id text primary key,
  auction_id uuid not null references public.auctions(id) on delete cascade unique,
  client_id uuid not null references public.clients(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  issued_at timestamptz not null default now(),
  due_at timestamptz not null
);
grant select on public.booking_invoices to authenticated;
grant all on public.booking_invoices to service_role;
alter table public.booking_invoices enable row level security;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  builder_id uuid references public.builders(id) on delete cascade,
  actor_user_id uuid,
  actor_client_id uuid references public.clients(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;

create index clients_builder_id_idx on public.clients(builder_id);
create index clients_user_id_idx on public.clients(user_id);
create index projects_builder_id_idx on public.projects(builder_id);
create index projects_client_id_idx on public.projects(client_id);
create index milestones_project_id_idx on public.milestones(project_id, position);
create index daily_updates_project_id_idx on public.daily_updates(project_id, date desc);
create index change_orders_project_id_idx on public.change_orders(project_id);
create index selections_project_id_idx on public.selections(project_id);
create index snag_items_project_id_idx on public.snag_items(project_id);
create index auctions_builder_id_idx on public.auctions(builder_id);
create index auctions_project_id_idx on public.auctions(project_id);
create index bids_auction_id_idx on public.bids(auction_id, amount desc);
create index bids_client_id_idx on public.bids(client_id);
create index auto_bids_client_id_idx on public.auto_bids(client_id);
create index audit_logs_builder_id_idx on public.audit_logs(builder_id, created_at desc);
create index audit_logs_actor_user_id_idx on public.audit_logs(actor_user_id, created_at desc);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.current_builder_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.builders where user_id = (select auth.uid()) limit 1
$$;
revoke execute on function public.current_builder_id() from public, anon;
grant execute on function public.current_builder_id() to authenticated, service_role;

create or replace function public.current_client_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.clients where user_id = (select auth.uid()) and is_activated limit 1
$$;
revoke execute on function public.current_client_id() from public, anon;
grant execute on function public.current_client_id() to authenticated, service_role;

create or replace function public.can_view_auction(_auction_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.auctions a
    where a.id = _auction_id and (
      a.builder_id = (select public.current_builder_id())
      or ((select public.has_role((select auth.uid()), 'client')) and a.status in ('Live', 'Paused', 'Ended', 'Reserved'))
    )
  )
$$;
revoke execute on function public.can_view_auction(uuid) from public, anon;
grant execute on function public.can_view_auction(uuid) to authenticated, service_role;

create or replace function public.can_view_project(_project_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = _project_id and (
      p.builder_id = (select public.current_builder_id())
      or p.client_id = (select public.current_client_id())
      or exists (select 1 from public.auctions a where a.project_id = p.id and a.status in ('Live', 'Paused', 'Ended', 'Reserved') and (select public.has_role((select auth.uid()), 'client')))
    )
  )
$$;
revoke execute on function public.can_view_project(uuid) from public, anon;
grant execute on function public.can_view_project(uuid) to authenticated, service_role;

create policy "Users read their own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "Builders read their account" on public.builders for select to authenticated using (user_id = (select auth.uid()));
create policy "Builders and assigned clients read clients" on public.clients for select to authenticated using (builder_id = (select public.current_builder_id()) or user_id = (select auth.uid()));
create policy "Builders assigned clients and auction visitors read projects" on public.projects for select to authenticated using ((select public.can_view_project(id)));
create policy "Authorized users read milestones" on public.milestones for select to authenticated using ((select public.can_view_project(project_id)));
create policy "Authorized users read daily updates" on public.daily_updates for select to authenticated using ((select public.can_view_project(project_id)));
create policy "Authorized users read change orders" on public.change_orders for select to authenticated using ((select public.can_view_project(project_id)));
create policy "Authorized users read selections" on public.selections for select to authenticated using ((select public.can_view_project(project_id)));
create policy "Authorized users read snags" on public.snag_items for select to authenticated using ((select public.can_view_project(project_id)));
create policy "Builders and clients read permitted auctions" on public.auctions for select to authenticated using ((select public.can_view_auction(id)));
create policy "Only owning builders read reserve prices" on public.auction_private for select to authenticated using (builder_id = (select public.current_builder_id()));
create policy "Live bids are visible and sealed bids stay private" on public.bids for select to authenticated using (
  client_id = (select public.current_client_id())
  or exists (
    select 1 from public.auctions a
    where a.id = auction_id and (
      (a.mode = 'live' and (select public.can_view_auction(a.id)))
      or (a.builder_id = (select public.current_builder_id()) and (a.ends_at <= now() or a.status = 'Reserved'))
    )
  )
);
create policy "Bidders read only their own auto bid limits" on public.auto_bids for select to authenticated using (client_id = (select public.current_client_id()));
create policy "Builders and winning clients read invoices" on public.booking_invoices for select to authenticated using (client_id = (select public.current_client_id()) or exists (select 1 from public.auctions a where a.id = auction_id and a.builder_id = (select public.current_builder_id())));
create policy "Builders and actors read audit history" on public.audit_logs for select to authenticated using (builder_id = (select public.current_builder_id()) or actor_user_id = (select auth.uid()) or actor_client_id = (select public.current_client_id()));

create or replace function public.resolve_auto_bids(p_auction_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_auction public.auctions%rowtype;
  v_lead public.bids%rowtype;
  v_auto record;
  v_next numeric;
begin
  select * into v_auction from public.auctions where id = p_auction_id;
  if v_auction.mode <> 'live' then return; end if;
  for i in 1..500 loop
    select * into v_lead from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
    v_next := coalesce(v_lead.amount, v_auction.base_price - v_auction.increment) + v_auction.increment;
    select ab.* into v_auto from public.auto_bids ab
      join public.clients c on c.id = ab.client_id
      where ab.auction_id = p_auction_id
        and (v_lead.client_id is null or ab.client_id <> v_lead.client_id)
        and ab.max_amount >= v_next and c.emd_verified and c.is_activated
      order by ab.max_amount desc, ab.updated_at asc limit 1;
    if not found then exit; end if;
    insert into public.bids (auction_id, client_id, amount, is_auto) values (p_auction_id, v_auto.client_id, v_next, true);
    if v_auction.ends_at - now() <= interval '2 minutes' then
      update public.auctions set ends_at = ends_at + interval '3 minutes', extensions = extensions + 1 where id = p_auction_id returning * into v_auction;
    end if;
  end loop;
end;
$$;
revoke all on function public.resolve_auto_bids(uuid) from public, anon, authenticated;
grant execute on function public.resolve_auto_bids(uuid) to service_role;

create or replace function public.place_bid(p_auction_id uuid, p_amount numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_client public.clients%rowtype;
  v_auction public.auctions%rowtype;
  v_lead public.bids%rowtype;
  v_next numeric;
  v_bid public.bids%rowtype;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'Enter a valid bid amount.'; end if;
  select * into v_client from public.clients where user_id = (select auth.uid()) and is_activated;
  if not found then raise exception 'Client account not found.'; end if;
  if not v_client.emd_verified or coalesce(v_client.permissions->>'bid', 'true') = 'false' then raise exception 'Your EMD is not verified for bidding.'; end if;
  select * into v_auction from public.auctions where id = p_auction_id for update;
  if not found or v_auction.status <> 'Live' or v_auction.ends_at <= now() then raise exception 'This auction is not accepting bids.'; end if;
  if v_auction.mode = 'sealed' then
    if p_amount < v_auction.base_price then raise exception 'Tender must be at least the starting price.'; end if;
    delete from public.bids where auction_id = p_auction_id and client_id = v_client.id;
    insert into public.bids (auction_id, client_id, amount) values (p_auction_id, v_client.id, p_amount) returning * into v_bid;
  else
    select * into v_lead from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
    if v_lead.client_id = v_client.id then raise exception 'You are already the highest bidder.'; end if;
    v_next := coalesce(v_lead.amount, v_auction.base_price - v_auction.increment) + v_auction.increment;
    if p_amount < v_next then raise exception 'Bid must be at least %.', v_next; end if;
    insert into public.bids (auction_id, client_id, amount) values (p_auction_id, v_client.id, p_amount) returning * into v_bid;
  end if;
  if v_auction.ends_at - now() <= interval '2 minutes' then
    update public.auctions set ends_at = ends_at + interval '3 minutes', extensions = extensions + 1 where id = p_auction_id returning * into v_auction;
  end if;
  perform public.resolve_auto_bids(p_auction_id);
  insert into public.audit_logs (builder_id, actor_user_id, actor_client_id, action, entity_type, entity_id, details)
    values (v_auction.builder_id, auth.uid(), v_client.id, 'bid.placed', 'auction', p_auction_id::text, jsonb_build_object('amount', p_amount));
  select * into v_lead from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
  return jsonb_build_object('bidId', v_bid.id, 'highestClientId', v_lead.client_id, 'highestAmount', v_lead.amount, 'endsAt', v_auction.ends_at, 'extensions', v_auction.extensions);
end;
$$;
revoke execute on function public.place_bid(uuid, numeric) from public, anon;
grant execute on function public.place_bid(uuid, numeric) to authenticated, service_role;

create or replace function public.set_auto_bid(p_auction_id uuid, p_max numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_client public.clients%rowtype;
  v_auction public.auctions%rowtype;
  v_lead public.bids%rowtype;
  v_next numeric;
begin
  select * into v_client from public.clients where user_id = (select auth.uid()) and is_activated;
  if not found or not v_client.emd_verified then raise exception 'Your EMD is not verified for bidding.'; end if;
  select * into v_auction from public.auctions where id = p_auction_id for update;
  if not found or v_auction.status <> 'Live' or v_auction.ends_at <= now() or v_auction.mode <> 'live' then raise exception 'Auto-bid is unavailable for this auction.'; end if;
  select * into v_lead from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
  v_next := coalesce(v_lead.amount, v_auction.base_price - v_auction.increment) + v_auction.increment;
  if p_max is null or p_max < v_next then raise exception 'Max auto-bid must be at least %.', v_next; end if;
  insert into public.auto_bids (auction_id, client_id, max_amount) values (p_auction_id, v_client.id, p_max)
    on conflict (auction_id, client_id) do update set max_amount = excluded.max_amount, updated_at = now();
  perform public.resolve_auto_bids(p_auction_id);
  select * into v_auction from public.auctions where id = p_auction_id;
  select * into v_lead from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
  insert into public.audit_logs (builder_id, actor_user_id, actor_client_id, action, entity_type, entity_id, details)
    values (v_auction.builder_id, auth.uid(), v_client.id, 'auto_bid.set', 'auction', p_auction_id::text, '{}'::jsonb);
  return jsonb_build_object('highestClientId', v_lead.client_id, 'highestAmount', v_lead.amount, 'endsAt', v_auction.ends_at, 'extensions', v_auction.extensions);
end;
$$;
revoke execute on function public.set_auto_bid(uuid, numeric) from public, anon;
grant execute on function public.set_auto_bid(uuid, numeric) to authenticated, service_role;

create or replace function public.control_auction(p_auction_id uuid, p_action text, p_extension_ms bigint default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_auction public.auctions%rowtype;
  v_bid public.bids%rowtype;
  v_reserve numeric;
  v_invoice text;
begin
  select * into v_auction from public.auctions where id = p_auction_id and builder_id = (select public.current_builder_id()) for update;
  if not found then raise exception 'Auction not found.'; end if;
  if v_auction.status = 'Reserved' then raise exception 'This home is already reserved.'; end if;
  if p_action = 'pause' and v_auction.status = 'Live' then
    update public.auctions set status = 'Paused', paused_remaining_ms = greatest(0, floor(extract(epoch from (ends_at - now())) * 1000)) where id = p_auction_id;
  elsif p_action = 'resume' and v_auction.status = 'Paused' then
    update public.auctions set status = 'Live', ends_at = now() + (coalesce(paused_remaining_ms, 0) || ' milliseconds')::interval, paused_remaining_ms = null where id = p_auction_id;
  elsif p_action = 'extend' and p_extension_ms > 0 then
    if v_auction.status = 'Paused' then
      update public.auctions set paused_remaining_ms = coalesce(paused_remaining_ms, 0) + p_extension_ms where id = p_auction_id;
    else
      update public.auctions set status = 'Live', ends_at = greatest(ends_at, now()) + (p_extension_ms || ' milliseconds')::interval where id = p_auction_id;
    end if;
  elsif p_action = 'accept' then
    select * into v_bid from public.bids where auction_id = p_auction_id order by amount desc, placed_at asc limit 1;
    select reserve_price into v_reserve from public.auction_private where auction_id = p_auction_id;
    if v_bid.id is null or v_bid.amount < v_reserve then raise exception 'The reserve price has not been met.'; end if;
    if v_auction.mode = 'sealed' and v_auction.ends_at > now() and v_auction.status <> 'Ended' then raise exception 'Sealed tenders open after the countdown ends.'; end if;
    update public.auctions set status = 'Reserved', winner_bid_id = v_bid.id, ends_at = least(ends_at, now()), paused_remaining_ms = null where id = p_auction_id;
    update public.projects set status = 'Reserved' where id = v_auction.project_id;
    v_invoice := 'BTI-' || upper(substr(v_auction.id::text, 1, 8)) || '-' || floor(extract(epoch from now()))::text;
    insert into public.booking_invoices (id, auction_id, client_id, amount, due_at) values (v_invoice, p_auction_id, v_bid.client_id, round(v_bid.amount * 0.02), now() + interval '48 hours');
  else
    raise exception 'Unsupported auction action.';
  end if;
  insert into public.audit_logs (builder_id, actor_user_id, action, entity_type, entity_id, details) values (v_auction.builder_id, auth.uid(), 'auction.' || p_action, 'auction', p_auction_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.control_auction(uuid, text, bigint) from public, anon;
grant execute on function public.control_auction(uuid, text, bigint) to authenticated, service_role;

alter publication supabase_realtime add table public.bids;
alter publication supabase_realtime add table public.auctions;
