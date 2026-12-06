-- TanyaMateri schema (run in Supabase SQL Editor)

create extension if not exists pgcrypto;

-- profiles (optional basic info)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  created_at timestamptz default now()
);

-- materials
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text,
  file_type text,
  storage_path text,
  extracted_text text,
  created_at timestamptz default now()
);

-- summaries
create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content jsonb not null,
  created_at timestamptz default now()
);

-- quizzes
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  questions jsonb not null,
  created_at timestamptz default now()
);

-- quiz attempts
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null,
  score int not null,
  total int not null,
  weak_topics jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- flashcards
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  cards jsonb not null,
  created_at timestamptz default now()
);

-- chat messages
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz default now()
);

-- RLS
alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.summaries enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.flashcards enable row level security;
alter table public.chat_messages enable row level security;

-- policies (owner only)
create policy "profiles own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "materials own" on public.materials for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "summaries own" on public.summaries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "quizzes own" on public.quizzes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "quiz_attempts own" on public.quiz_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "flashcards own" on public.flashcards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "chat_messages own" on public.chat_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- auto create profile
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name',''));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Storage bucket for materials (run in SQL editor; if it errors, create bucket via UI named "materials" private)
insert into storage.buckets (id, name, public) values ('materials', 'materials', false)
on conflict (id) do nothing;

create policy "materials storage read own" on storage.objects for select
  using (bucket_id = 'materials' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "materials storage insert own" on storage.objects for insert
  with check (bucket_id = 'materials' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "materials storage delete own" on storage.objects for delete
  using (bucket_id = 'materials' and auth.uid()::text = (storage.foldername(name))[1]);
