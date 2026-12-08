insert into public.profiles (id, display_name)
select u.id, coalesce(u.raw_user_meta_data->>'display_name', '')
from auth.users u
on conflict (id) do nothing;

alter table public.chapter_completions
  add constraint chapter_completions_session_chapter_fk
  foreign key (session_id, chapter_id)
  references public.chapters(session_id, id)
  on delete cascade;

drop policy if exists "members_update_self" on public.session_members;
create policy "members_update_self" on public.session_members for update to authenticated
  using (user_id = auth.uid() and public.is_session_member(session_id))
  with check (user_id = auth.uid() and public.is_session_member(session_id));

create or replace function public.prevent_membership_identity_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.session_id is distinct from old.session_id
    or new.user_id is distinct from old.user_id
    or new.joined_at is distinct from old.joined_at then
    raise exception 'Session membership identity and join time cannot be changed';
  end if;
  return new;
end;
$$;

create trigger prevent_membership_identity_change
  before update on public.session_members
  for each row execute function public.prevent_membership_identity_change();

create or replace function public.prevent_comment_identity_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.id is distinct from old.id
    or new.session_id is distinct from old.session_id
    or new.author_id is distinct from old.author_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Comment identity and creation time cannot be changed';
  end if;
  return new;
end;
$$;

create trigger prevent_comment_identity_change
  before update on public.comments
  for each row execute function public.prevent_comment_identity_change();

drop policy if exists "comments_update_author" on public.comments;
create policy "comments_update_author" on public.comments for update to authenticated
  using (author_id = auth.uid() and public.is_session_member(session_id))
  with check (author_id = auth.uid() and public.is_session_member(session_id));

drop policy if exists "comments_delete_author" on public.comments;
create policy "comments_delete_author" on public.comments for delete to authenticated
  using (author_id = auth.uid() and public.is_session_member(session_id));

drop policy if exists "reactions_delete_self" on public.reactions;
create policy "reactions_delete_self" on public.reactions for delete to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1 from public.comments c
      where c.id = reactions.comment_id and public.is_session_member(c.session_id)
    )
  );

create or replace function public.get_private_session_preview(p_invite_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'session', jsonb_build_object(
      'id', s.id,
      'host_id', s.host_id,
      'title', s.title,
      'author', s.author,
      'visibility', s.visibility,
      'created_at', s.created_at,
      'updated_at', s.updated_at
    ),
    'chapters', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', ch.id,
            'session_id', ch.session_id,
            'title', ch.title,
            'position', ch.position
          ) order by ch.position
        ),
        '[]'::jsonb
      )
      from public.chapters ch
      where ch.session_id = s.id
    ),
    'host', (
      select jsonb_build_object(
        'id', p.id,
        'display_name', p.display_name,
        'avatar_url', p.avatar_url,
        'bio', p.bio,
        'created_at', p.created_at,
        'updated_at', p.updated_at
      )
      from public.profiles p
      where p.id = s.host_id
    ),
    'member_count', (
      select count(*) from public.session_members m where m.session_id = s.id
    )
  )
  from public.sessions s
  where s.invite_token = p_invite_token and s.visibility = 'private';
$$;

revoke execute on function public.get_private_session_preview(text) from public, anon;
grant execute on function public.get_private_session_preview(text) to authenticated;
