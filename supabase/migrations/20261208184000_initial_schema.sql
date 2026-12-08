create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 1 and 200),
  author text not null check (char_length(author) between 1 and 200),
  visibility text not null default 'public' check (visibility in ('public','private')),
  invite_token text not null unique default encode(gen_random_bytes(32), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  position integer not null check (position >= 1),
  unique (session_id, id),
  unique (session_id, position)
);

create table public.session_members (
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  current_chapter_id uuid,
  joined_at timestamptz not null default now(),
  primary key (session_id, user_id),
  foreign key (session_id, current_chapter_id)
    references public.chapters(session_id, id) deferrable initially deferred
);

create table public.chapter_completions (
  session_id uuid not null,
  user_id uuid not null,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (session_id, user_id, chapter_id),
  foreign key (session_id, user_id)
    references public.session_members(session_id, user_id) on delete cascade
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reactions (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id, emoji)
);

alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.chapters enable row level security;
alter table public.session_members enable row level security;
alter table public.chapter_completions enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;

create or replace function public.is_session_member(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.session_members
    where session_id = p_session_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_session_host(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.sessions
    where id = p_session_id and host_id = auth.uid()
  );
$$;

create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "public_sessions_select" on public.sessions for select to authenticated
  using (visibility = 'public' or public.is_session_member(id));

create policy "sessions_insert" on public.sessions for insert to authenticated
  with check (host_id = auth.uid());

create policy "sessions_update_host" on public.sessions for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());

create policy "sessions_delete_host" on public.sessions for delete to authenticated
  using (host_id = auth.uid());

create policy "public_chapters_select" on public.chapters for select to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = chapters.session_id
      and (s.visibility = 'public' or public.is_session_member(s.id))
  ));

create policy "chapters_insert_host" on public.chapters for insert to authenticated
  with check (public.is_session_host(session_id));

create policy "chapters_update_host" on public.chapters for update to authenticated
  using (public.is_session_host(session_id));

create policy "chapters_delete_host" on public.chapters for delete to authenticated
  using (public.is_session_host(session_id));

create policy "members_select" on public.session_members for select to authenticated
  using (
    public.is_session_member(session_id)
    or exists (
      select 1 from public.sessions s
      where s.id = session_members.session_id and s.visibility = 'public'
    )
  );

create policy "members_insert_self" on public.session_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.sessions s
      where s.id = session_members.session_id and s.visibility = 'public'
    )
  );

create policy "members_update_self" on public.session_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "members_delete_non_host" on public.session_members for delete to authenticated
  using (user_id = auth.uid() and not public.is_session_host(session_id));

create policy "completions_select_members" on public.chapter_completions for select to authenticated
  using (public.is_session_member(session_id));

create policy "completions_insert_self" on public.chapter_completions for insert to authenticated
  with check (user_id = auth.uid() and public.is_session_member(session_id));

create policy "completions_delete_self" on public.chapter_completions for delete to authenticated
  using (user_id = auth.uid() and public.is_session_member(session_id));

create policy "comments_select_members" on public.comments for select to authenticated
  using (public.is_session_member(session_id));

create policy "comments_insert_member" on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.is_session_member(session_id));

create policy "comments_update_author" on public.comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "comments_delete_author" on public.comments for delete to authenticated
  using (author_id = auth.uid());

create policy "reactions_select_members" on public.reactions for select to authenticated
  using (exists (
    select 1 from public.comments c
    where c.id = reactions.comment_id and public.is_session_member(c.session_id)
  ));

create policy "reactions_insert_member" on public.reactions for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.comments c
      where c.id = comment_id and public.is_session_member(c.session_id)
    )
  );

create policy "reactions_delete_self" on public.reactions for delete to authenticated
  using (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, '');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.create_session(
  p_title text,
  p_author text,
  p_visibility text,
  p_chapter_titles text[]
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_session_id uuid;
  v_title text;
  v_position integer := 1;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(p_title) not between 1 and 200 then raise exception 'Invalid title'; end if;
  if char_length(p_author) not between 1 and 200 then raise exception 'Invalid author'; end if;
  if p_visibility not in ('public','private') then raise exception 'Invalid visibility'; end if;
  if p_chapter_titles is null or cardinality(p_chapter_titles) < 1 then raise exception 'At least one chapter required'; end if;

  insert into public.sessions(host_id, title, author, visibility)
  values (auth.uid(), p_title, p_author, p_visibility)
  returning id into v_session_id;

  foreach v_title in array p_chapter_titles loop
    if char_length(v_title) not between 1 and 200 then raise exception 'Invalid chapter title'; end if;
    insert into public.chapters(session_id, title, position)
    values (v_session_id, v_title, v_position);
    v_position := v_position + 1;
  end loop;

  insert into public.session_members(session_id, user_id)
  values (v_session_id, auth.uid());

  return v_session_id;
end;
$$;

create or replace function public.join_session_with_invite(p_invite_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_session_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select id into v_session_id
  from public.sessions
  where invite_token = p_invite_token and visibility = 'private';
  if v_session_id is null then raise exception 'Invite not found'; end if;
  insert into public.session_members(session_id, user_id)
  values (v_session_id, auth.uid())
  on conflict do nothing;
  return v_session_id;
end;
$$;

create or replace function public.replace_session_chapters(
  p_session_id uuid,
  p_chapters jsonb
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_position integer := 1;
  v_chapter_id uuid;
  v_chapter_title text;
begin
  if not public.is_session_host(p_session_id) then raise exception 'Only the host can edit chapters'; end if;
  if p_chapters is null or jsonb_array_length(p_chapters) < 1 then raise exception 'At least one chapter required'; end if;

  update public.chapters
  set position = position + 10000
  where session_id = p_session_id;

  for v_item in select * from jsonb_array_elements(p_chapters) loop
    v_chapter_id := nullif(v_item->>'id','')::uuid;
    v_chapter_title := v_item->>'title';
    if char_length(v_chapter_title) not between 1 and 200 then raise exception 'Invalid chapter title'; end if;

    if v_chapter_id is not null and exists (
      select 1 from public.chapters
      where id = v_chapter_id and session_id = p_session_id
    ) then
      update public.chapters
      set title = v_chapter_title, position = v_position
      where id = v_chapter_id and session_id = p_session_id;
    else
      insert into public.chapters(session_id, title, position)
      values (p_session_id, v_chapter_title, v_position);
    end if;
    v_position := v_position + 1;
  end loop;

  update public.session_members m
  set current_chapter_id = null
  where m.session_id = p_session_id
    and m.current_chapter_id is not null
    and exists (
      select 1 from public.chapters ch
      where ch.id = m.current_chapter_id
        and ch.session_id = p_session_id
        and ch.position > 10000
    );

  delete from public.chapter_completions c
  where c.session_id = p_session_id
    and exists (
      select 1 from public.chapters ch
      where ch.id = c.chapter_id
        and ch.session_id = p_session_id
        and ch.position > 10000
    );

  delete from public.chapters
  where session_id = p_session_id
    and position > 10000;
end;
$$;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

create policy "avatars_public_read" on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatars_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
