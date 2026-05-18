-- ============================================================
-- FeedbackHub — Supabase Database Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- 1. profiles (extends auth.users)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  role        text not null default 'student' check (role in ('admin', 'student')),
  created_at  timestamptz not null default now()
);

-- 2. feedback_forms
create table if not exists public.feedback_forms (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  created_by       uuid references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  is_active        boolean not null default true,
  allow_anonymous  boolean not null default false
);

-- 3. feedback_questions
create table if not exists public.feedback_questions (
  id             uuid primary key default gen_random_uuid(),
  form_id        uuid not null references public.feedback_forms(id) on delete cascade,
  question_text  text not null,
  question_type  text not null check (question_type in ('rating', 'multiple_choice', 'text', 'yes_no')),
  options        jsonb,
  required       boolean not null default true,
  order_index    integer not null default 0
);

-- 4. feedback_responses
create table if not exists public.feedback_responses (
  id            uuid primary key default gen_random_uuid(),
  form_id       uuid not null references public.feedback_forms(id) on delete cascade,
  submitted_by  uuid references public.profiles(id) on delete set null,
  submitted_at  timestamptz not null default now(),
  is_anonymous  boolean not null default false
);

-- 5. response_answers
create table if not exists public.response_answers (
  id            uuid primary key default gen_random_uuid(),
  response_id   uuid not null references public.feedback_responses(id) on delete cascade,
  question_id   uuid not null references public.feedback_questions(id) on delete cascade,
  answer_text   text,
  rating_value  integer check (rating_value between 1 and 5)
);

-- ============================================================
-- Indexes for common queries
-- ============================================================
create index if not exists idx_feedback_responses_form_id    on public.feedback_responses(form_id);
create index if not exists idx_feedback_responses_submitted  on public.feedback_responses(submitted_by);
create index if not exists idx_feedback_responses_date       on public.feedback_responses(submitted_at);
create index if not exists idx_response_answers_response     on public.response_answers(response_id);
create index if not exists idx_feedback_questions_form       on public.feedback_questions(form_id, order_index);

-- ============================================================
-- Auto-create profile on signup trigger
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'role', 'student')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles          enable row level security;
alter table public.feedback_forms    enable row level security;
alter table public.feedback_questions enable row level security;
alter table public.feedback_responses enable row level security;
alter table public.response_answers  enable row level security;

-- Helper: is user an admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- profiles
create policy "Profiles are readable by owner or admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

create policy "Service can insert profiles"
  on public.profiles for insert
  with check (true);

-- feedback_forms
create policy "Anyone authenticated can read active forms"
  on public.feedback_forms for select
  using (is_active = true or public.is_admin());

create policy "Admins can insert forms"
  on public.feedback_forms for insert
  with check (public.is_admin());

create policy "Admins can update forms"
  on public.feedback_forms for update
  using (public.is_admin());

create policy "Admins can delete forms"
  on public.feedback_forms for delete
  using (public.is_admin());

-- feedback_questions
create policy "Anyone authenticated can read questions"
  on public.feedback_questions for select
  using (auth.uid() is not null);

create policy "Admins can manage questions"
  on public.feedback_questions for all
  using (public.is_admin());

-- feedback_responses
create policy "Students can insert responses"
  on public.feedback_responses for insert
  with check (auth.uid() is not null);

create policy "Students can read own responses"
  on public.feedback_responses for select
  using (submitted_by = auth.uid() or public.is_admin());

create policy "Admins can read all responses"
  on public.feedback_responses for select
  using (public.is_admin());

-- response_answers
create policy "Students can insert answers"
  on public.response_answers for insert
  with check (
    exists (
      select 1 from public.feedback_responses r
      where r.id = response_id
        and (r.submitted_by = auth.uid() or r.is_anonymous)
    )
  );

create policy "Students can read own answers"
  on public.response_answers for select
  using (
    exists (
      select 1 from public.feedback_responses r
      where r.id = response_id
        and (r.submitted_by = auth.uid() or public.is_admin())
    )
  );

create policy "Admins can read all answers"
  on public.response_answers for select
  using (public.is_admin());

-- ============================================================
-- Seed: demo admin account
-- (Replace with your own email after running schema)
-- ============================================================
-- INSERT INTO public.profiles (id, full_name, email, role)
-- VALUES ('YOUR-AUTH-USER-UUID', 'Admin User', 'admin@example.com', 'admin')
-- ON CONFLICT (id) DO UPDATE SET role = 'admin';
