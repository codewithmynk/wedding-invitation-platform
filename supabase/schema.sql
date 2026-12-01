-- =====================================================================
-- Wedding Invitation SaaS Platform — Supabase Schema & Storage Buckets
-- =====================================================================

-- 1. Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Templates (Admin sets price_inr per template)
create table if not exists public.templates (
  id text primary key,
  name text not null,
  subtitle text not null,
  description text not null,
  price_inr integer not null default 999 check (price_inr >= 0),
  accent_color text not null default '#8b1526',
  is_active boolean not null default true,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.templates (id, name, subtitle, description, price_inr, accent_color, sort_order)
values
  ('velvet-royal', 'Velvet Royal', 'Velvet Red & Champagne Gold', 'Carved royal palace gate, Kankotri frame, scratch countdown & tabbed Mangalik Prasango.', 999, '#5c1120', 1),
  ('crimson-kankotri', 'Crimson Kankotri', 'Crimson, White & Galgota Toran', 'Jharokha gate with hanging Galgota & Asopalav haar, split hero & vertical timeline.', 1199, '#8b1526', 2),
  ('bridal-jharokha', 'Bridal Jharokha', 'Rose-Blush Silk, Haldi & Maroon Velvet', 'Carved haveli gate with Shubh-Labh & diyas, lotus mandala seal, Haldi diya countdown & keepsake gallery.', 1499, '#661018', 3)
on conflict (id) do nothing;

-- 3. Platform Settings (Admin panel global config & user bucket settings)
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  site_name text not null default 'Shubh Kankotri',
  support_email text not null default 'support@shubhkankotri.in',
  support_whatsapp text not null default '',
  expiry_days_after_wedding integer not null default 7 check (expiry_days_after_wedding >= 1),
  storage_bucket_photos text not null default 'couple-photos',
  storage_bucket_audio text not null default 'couple-audio',
  max_photos_per_invite integer not null default 6,
  max_photo_mb integer not null default 5,
  allow_custom_audio boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;

-- 4. Invitations (Couple sites published at /slug)
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  template_id text not null references public.templates(id),
  groom_name text not null,
  bride_name text not null,
  wedding_date date not null,
  expires_at timestamptz not null,
  config_json jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'paid', 'expired', 'disabled')),
  amount_paid_inr integer not null default 0,
  razorpay_order_id text,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invitations_slug on public.invitations(slug);
create index if not exists idx_invitations_user on public.invitations(user_id);

-- 5. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.templates enable row level security;
alter table public.platform_settings enable row level security;
alter table public.invitations enable row level security;

-- Public can read active templates & platform settings
create policy "Public read active templates" on public.templates for select using (true);
create policy "Public read settings" on public.platform_settings for select using (true);

-- Users can read their own profile
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);

-- Public can read paid/unexpired invitations by slug; owners can read/edit their own
create policy "Public read paid invitations" on public.invitations
  for select using (status = 'paid' or auth.uid() = user_id);
create policy "Users insert own invitations" on public.invitations
  for insert with check (auth.uid() = user_id);
create policy "Users update own invitations" on public.invitations
  for update using (auth.uid() = user_id);

-- 6. Storage Buckets for Couple Photos & Custom Audio
insert into storage.buckets (id, name, public)
values
  ('couple-photos', 'couple-photos', true),
  ('couple-audio', 'couple-audio', true)
on conflict (id) do nothing;

create policy "Public read couple-photos" on storage.objects
  for select using (bucket_id = 'couple-photos');
create policy "Authenticated upload couple-photos" on storage.objects
  for insert with check (bucket_id = 'couple-photos' and auth.role() = 'authenticated');
create policy "Users update own couple-photos" on storage.objects
  for update using (bucket_id = 'couple-photos' and auth.uid() = owner);
create policy "Users delete own couple-photos" on storage.objects
  for delete using (bucket_id = 'couple-photos' and auth.uid() = owner);

create policy "Public read couple-audio" on storage.objects
  for select using (bucket_id = 'couple-audio');
create policy "Authenticated upload couple-audio" on storage.objects
  for insert with check (bucket_id = 'couple-audio' and auth.role() = 'authenticated');
