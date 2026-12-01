-- ╔══════════════════════════════════════════════════════════════╗
-- ║  DEMON AI // Supabase Database Schema & RLS Policies         ║
-- ║  Developed & Maintained by Nappier Girl                    ║
-- ╚══════════════════════════════════════════════════════════════╝

-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. Profiles Table
-- ============================================================
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  phone text,
  is_premium boolean default false,
  is_master_owner boolean default false,
  questions_remaining integer default 10,
  total_questions_asked integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.profiles enable row level security;

-- ============================================================
-- 2. RLS Policies
-- ============================================================
create policy "Public profiles are viewable by everyone."
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile."
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile."
  on public.profiles for update
  using (auth.uid() = id);

-- ============================================================
-- 3. Automatic Profile Creation Trigger on Auth Signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, is_premium, is_master_owner, questions_remaining)
  values (
    new.id,
    new.email,
    false,
    false,
    10
  );
  return new;
end;
$$;

-- Drop trigger if it already exists and recreate
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

