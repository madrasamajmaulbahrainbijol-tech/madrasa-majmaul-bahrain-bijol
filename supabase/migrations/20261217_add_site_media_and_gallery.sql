-- Centralized website media slots (hero, about, logo) and dynamic campus gallery
create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  slot_key text not null unique,
  label text not null,
  title text,
  subtitle text,
  alt_text text,
  image_url text,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text default 'Campus',
  image_url text not null,
  display_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_media enable row level security;
alter table public.gallery_items enable row level security;

drop policy if exists "Public can view site media" on public.site_media;
create policy "Public can view site media"
  on public.site_media
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage site media" on public.site_media;
create policy "Admins can manage site media"
  on public.site_media
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can view gallery items" on public.gallery_items;
create policy "Public can view gallery items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage gallery items" on public.gallery_items;
create policy "Admins can manage gallery items"
  on public.gallery_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can read site-media bucket" on storage.objects;
create policy "Public can read site-media bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists "Admins can upload to site-media bucket" on storage.objects;
create policy "Admins can upload to site-media bucket"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "Admins can update site-media bucket" on storage.objects;
create policy "Admins can update site-media bucket"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'site-media' and public.is_admin())
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "Admins can delete from site-media bucket" on storage.objects;
create policy "Admins can delete from site-media bucket"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'site-media' and public.is_admin());

insert into public.site_media (slot_key, label, title, subtitle, alt_text, image_url, is_visible)
values
  (
    'logo',
    'Official Madrasa Logo',
    'Madrasa Majmaul Bahrain Bijol',
    'Bijol, Katihar, Bihar',
    'Madrasa Majmaul Bahrain Bijol official logo',
    '/mmbb-logo.svg',
    true
  ),
  (
    'hero',
    'Home Hero Banner',
    'Madrasa Majmaul Bahrain Bijol',
    'Authentic Islamic Education & Modern Academic Excellence in a Peaceful, Disciplined Environment.',
    'Madrasa Majmaul Bahrain Bijol Campus',
    '/hero.jpg',
    true
  ),
  (
    'about',
    'About Section Image',
    'Excellence in Islamic & Modern Education',
    'Nurturing strong Islamic values, noble character, and modern academic competence.',
    'About Madrasa Majmaul Bahrain Bijol',
    '/about.jpg',
    true
  )
on conflict (slot_key) do nothing;

insert into public.gallery_items (title, description, category, image_url, display_order, active)
select * from (
  values
    ('Campus', 'Peaceful green campus of Madrasa Majmaul Bahrain Bijol.', 'Campus', '/campus.jpg', 1, true),
    ('Classroom', 'Focused and disciplined classrooms for Islamic and modern studies.', 'Academics', '/classroom.jpg', 2, true),
    ('Students', 'Dedicated students learning with sincerity and discipline.', 'Student Life', '/students.jpg', 3, true),
    ('Library', 'Rich collection of Islamic sciences and academic reference books.', 'Facilities', '/library.jpg', 4, true),
    ('Prayer Hall', 'Serene Masjid and prayer hall for daily Salah and spiritual growth.', 'Masjid', '/prayer-hall.jpg', 5, true),
    ('Annual Program', 'Annual educational programmes, competitions, and community gatherings.', 'Events', '/annual-program.jpg', 6, true)
) as seed(title, description, category, image_url, display_order, active)
where not exists (select 1 from public.gallery_items limit 1);
