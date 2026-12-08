grant usage on schema public to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.chapters to authenticated;
grant select, insert, update, delete on public.session_members to authenticated;
grant select, insert, delete on public.chapter_completions to authenticated;
grant select, insert, update, delete on public.comments to authenticated;
grant select, insert, delete on public.reactions to authenticated;

revoke execute on function public.is_session_member(uuid) from public, anon;
grant execute on function public.is_session_member(uuid) to authenticated;

revoke execute on function public.is_session_host(uuid) from public, anon;
grant execute on function public.is_session_host(uuid) to authenticated;

revoke execute on function public.create_session(text, text, text, text[]) from public, anon;
grant execute on function public.create_session(text, text, text, text[]) to authenticated;

revoke execute on function public.join_session_with_invite(text) from public, anon;
grant execute on function public.join_session_with_invite(text) to authenticated;

revoke execute on function public.replace_session_chapters(uuid, jsonb) from public, anon;
grant execute on function public.replace_session_chapters(uuid, jsonb) to authenticated;
