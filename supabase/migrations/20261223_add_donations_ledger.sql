-- Structured Donation Ledger with strict Super Admin approval, rejection, and deletion controls.

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = auth.uid()
      and au.active = true
      and au.role = 'super_admin'
  );
$$;

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  receipt_number text unique,
  donor_name text not null,
  donor_mobile text,
  cause text not null default 'Sadaqah-e-Jariyah (General)',
  amount numeric(12,2) not null check (amount > 0),
  payment_mode text not null default 'UPI / QR',
  transaction_ref text,
  donation_date date not null default current_date,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by_id uuid,
  reviewed_by_name text,
  reviewed_by_email text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_donations_status_date on public.donations(status, donation_date desc);
create index if not exists idx_donations_created_at on public.donations(created_at desc);

create or replace function public.enforce_donation_workflow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_name text;
  v_email text;
begin
  if tg_op = 'INSERT' then
    if coalesce(trim(new.receipt_number), '') = '' then
      new.receipt_number := 'MMBB-DON-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    end if;
    new.created_at := now();
    new.updated_at := now();

    -- Only super_admin can insert already-approved entries (e.g. offline cash/bank receipt).
    -- Public visitors always enter as 'pending' regardless of client payload.
    if not public.is_super_admin() then
      new.status := 'pending';
      new.reviewed_by_id := null;
      new.reviewed_by_name := null;
      new.reviewed_by_email := null;
      new.reviewed_at := null;
    elsif new.status in ('approved', 'rejected') then
      select au.name, au.email into v_name, v_email
      from public.admin_users au
      where au.user_id = v_user and au.active = true
      limit 1;
      new.reviewed_by_id := v_user;
      new.reviewed_by_name := coalesce(v_name, 'Super Admin');
      new.reviewed_by_email := v_email;
      new.reviewed_at := now();
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
    if new.status is distinct from old.status then
      if new.status = 'pending' then
        new.reviewed_by_id := null;
        new.reviewed_by_name := null;
        new.reviewed_by_email := null;
        new.reviewed_at := null;
      else
        select au.name, au.email into v_name, v_email
        from public.admin_users au
        where au.user_id = v_user and au.active = true
        limit 1;
        new.reviewed_by_id := v_user;
        new.reviewed_by_name := coalesce(v_name, 'Super Admin');
        new.reviewed_by_email := v_email;
        new.reviewed_at := now();
      end if;
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_donations_workflow on public.donations;
create trigger trg_donations_workflow
before insert or update on public.donations
for each row execute function public.enforce_donation_workflow();

alter table public.donations enable row level security;

drop policy if exists "Public can submit pending donations" on public.donations;
create policy "Public can submit pending donations"
on public.donations
for insert
to anon, authenticated
with check (status = 'pending' or public.is_super_admin());

drop policy if exists "Admins can view donation ledger" on public.donations;
create policy "Admins can view donation ledger"
on public.donations
for select
to authenticated
using (public.is_admin());

drop policy if exists "Only super admin can update donations" on public.donations;
create policy "Only super admin can update donations"
on public.donations
for update
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "Only super admin can delete donations" on public.donations;
create policy "Only super admin can delete donations"
on public.donations
for delete
to authenticated
using (public.is_super_admin());

create or replace function public.get_donation_public_stats()
returns table (approved_total numeric, approved_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(sum(amount), 0)::numeric as approved_total,
    count(*)::bigint as approved_count
  from public.donations
  where status = 'approved';
$$;

grant execute on function public.get_donation_public_stats() to anon, authenticated;
