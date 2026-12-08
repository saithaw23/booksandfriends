# Books & Friends — Product Spec (v1)

## Summary

Books & Friends is a place where anyone can register, start a reading session for a single book, and read it together. A member creates a session with a title, an author, and an ordered list of chapter titles. Other members join, mark chapters complete, set the chapter they are reading now, and talk in one flat thread. They can react to comments with any emoji, including more than one emoji on the same comment. (each person  can only give one emoji per comment!)

v1 is a web app and a mobile app on one Supabase backend. There is no search and no notification system.

## Products

| Surface | Stack |
| --- | --- |
| Web app | Vite + React + TypeScript (current implementation) |
| Mobile app | Expo (React Native, planned) |
| Backend | Supabase (Auth, Postgres, Storage, Realtime) |

Both clients will talk to the same Supabase project and follow the same product rules. A shared package for types and small client helpers is planned.

Suggested repo layout:

```text
apps/web/          Vite + React
apps/mobile/       Expo (planned)
packages/shared/   Types and shared client helpers (planned)
supabase/          Migrations, RLS policies, database functions
```

## Goals for v1

- Open registration with email and password.
- A member can create a one-book reading session and choose public or private.
- Members of a session can record chapter progress and see everyone else’s progress as bars.
- Members of a session can discuss the book in one flat thread and react with emoji.
- The same behavior exists on web and mobile.

## Non-goals for v1

- Notifications of any kind (push, email, in-app).
- Search, filters, or sorting controls beyond the default lists below.
- More than one book per session.
- Threaded replies, quotes, or comment attachments.
- Page-level progress.
- Host moderation: kicking members, deleting or pinning other people’s comments, assigning roles.
- Transferring host, rotating the invite link, or approving join requests.
- Direct messages.
- Book covers, ISBN lookup, or an external books API.
- Reading streaks, goals, or recommendations.

## Accounts

### Registration and sign-in

- Anyone can create an account with email and password through Supabase Auth.
- Email confirmation is required before the member can create or join a session.
- Sign-in is email and password. There is no magic link and no social login in v1.
- A signed-out visitor sees a landing page with sign-up and sign-in. Session lists, progress, and discussion are available after sign-in.

### Profile

Each account has one profile:

| Field | Rule |
| --- | --- |
| Display name | Required. 1–40 characters. Unique names are not required. |
| Avatar | Optional image, stored in Supabase Storage. |
| Bio | Optional. Up to 160 characters. |

After the first confirmed sign-in, the member sets a display name before using the rest of the app. Avatar and bio can be skipped and edited later. The member can update all three fields from their profile.

Other members see display name, avatar, and bio. Email addresses are never shown in the product UI.

## Sessions

A session is one book being read by a group.

### Creating a session

The creator becomes the host and the first member. Required fields:

- Book title (1–200 characters).
- Author (1–200 characters).
- One or more chapters, in reading order. Each chapter has a non-empty title (1–200 characters).

The host chooses visibility at creation:

- **Public.** The session appears in the public list. Any signed-in member can join from that list.
- **Private.** The session is omitted from the public list. A signed-in member who opens the invite link joins immediately.

Every session stores a stable, unguessable invite token. The invite link is shown to the host of a private session. v1 does not rotate or revoke that token. Switching a session from private to public keeps existing members. Switching it from public to private removes it from the public list and requires the invite link for anyone who is not already a member.

### One book

A session has exactly one book. The book is the session’s title, author, and chapter list. There is no separate book catalog and no way to attach a second book.

### Host capabilities

The host is the member who created the session. In v1 the host has no moderation powers over other people. The host can:

- Edit the book title, author, and chapter list.
- Switch the session between public and private.

The host cannot kick members, delete or edit another member’s comments, or change another member’s progress.

Editing chapters follows these rules:

- Adding a chapter increases the progress denominator for everyone. Existing completions stay attached to the same chapters.
- Renaming or reordering a chapter keeps each member’s completion and current-chapter pointer on that chapter.
- Deleting a chapter removes completions of that chapter and clears “reading now” when it pointed at that chapter.

The host cannot leave the session in v1, because the host is the only person who can edit it. The host can delete the whole session. Deleting a session removes its chapters, memberships, progress, comments, and reactions.

### Membership

- Joining a public session is a button on the session preview.
- Joining a private session happens by opening the invite link while signed in. The link joins the member immediately. There is no approval step.
- A member may be in any number of sessions.
- A member (other than the host) may leave a session. Leaving removes that member’s progress. Their comments remain, still attributed to their profile. Their reactions remain.
- Joining again creates a fresh progress record. Previous comments stay.

### Lists

There is no search. Two lists exist:

1. **Public sessions.** Every public session, newest first. Each row shows book title, author, host display name, chapter count, and member count.
2. **My sessions.** Sessions the signed-in member has joined, including private ones, newest membership first. The same row fields as the public list, plus a private/public label.

Both lists load in pages. Paging is a loading behavior, not a search feature.

## What a non-member can see

For a **public** session, a signed-in non-member sees the book title, author, ordered chapter titles, host, and member count, plus a join button. Progress and the discussion stay hidden until they join.

For a **private** session, a signed-in non-member who does not have the invite link cannot see the session. Someone who opens a valid invite link sees the same preview as a public session (book details and member count) and joins from that page. An invalid or unknown token shows a not-found state.

## Progress

Progress is measured in chapters, never pages. Each member of a session has two independent records:

1. **Completed chapters.** A checklist of chapter titles. Any chapter can be checked or unchecked, in any order. Completing chapter 5 does not complete chapters 1–4.
2. **Reading now.** The single chapter the member says they are currently reading. This may be a completed chapter, an incomplete chapter, or empty.

The progress bar is:

```text
completed chapters / total chapters
```

The bar label includes the counts (for example, 3/12). “Reading now” is shown beside the bar as the current chapter title, or as not started when it is empty.

After a member joins, they can see a progress bar and “reading now” value for every member of that session, including themselves. The member list is ordered by completed count (highest first), then by display name.

Only the member can change their own checklist and current chapter. Updates are saved immediately.

## Discussion

Each session has one discussion. It is a single flat thread: comments are ordered oldest first, replies are not supported, and there is no nesting.

- Only members of the session can read or write the thread.
- A comment is plain text, 1–2,000 characters. No images, links previews, or mentions.
- The author can edit their own comment. An edited comment shows that it was edited.
- The author can delete their own comment. Deleting it also deletes its reactions.
- The host has no extra power over comments.
- The thread loads in pages, oldest first, so a long thread stays usable.

## Reactions

Reactions attach to comments. A member can put more than one emoji on the same comment. The same member can add each distinct emoji once. Choosing an emoji they already added removes it.

- The picker accepts any standard emoji.
- Each reaction stores one emoji character (one emoji sequence, including a common compound emoji such as a flag or a heart with a skin tone).
- The thread shows each emoji with a count. Emoji the viewer has added are visually marked.
- Only members of the session can react.
- There is no reaction on the session, the book, or a progress entry in v1.

## Screens

Web and mobile share this map.

| Screen | Purpose |
| --- | --- |
| Landing | Explain the product. Sign up and sign in. |
| Sign up / Sign in | Email and password. |
| Profile setup | Required display name the first time. Optional avatar and bio. |
| Home | Public sessions and my sessions. Entry to create a session. |
| Create session | Title, author, ordered chapters, public or private. |
| Edit session | Host only. Same fields as create, including visibility. |
| Session preview | Non-member view: book, chapter titles, member count, join. |
| Invite | Resolves a private invite link to the preview, then joins. |
| Session | Member view: book, chapter list, all progress bars, discussion, composer, emoji reactions. |
| Profile | View and edit the signed-in member’s display name, avatar, and bio. |
| Member profile | Another member’s display name, avatar, and bio. |

Empty states:

- No public sessions yet.
- The member has joined no sessions.
- A session has no discussion yet.
- A member has not started (0 completed, no current chapter).

## Data model

Identifiers are UUIDs. Timestamps are `timestamptz`.

### `profiles`

| Column | Notes |
| --- | --- |
| `id` | Primary key, matches `auth.users.id`. |
| `display_name` | Required text. |
| `avatar_url` | Nullable text. |
| `bio` | Nullable text. |
| `created_at`, `updated_at` | |

A new profile row is created when the auth user is created. `display_name` may be empty until profile setup is finished. The app treats an empty display name as “setup incomplete” and routes the member to profile setup.

### `sessions`

| Column | Notes |
| --- | --- |
| `id` | Primary key. |
| `host_id` | References `profiles.id`. |
| `title` | Book title. |
| `author` | |
| `visibility` | `public` or `private`. |
| `invite_token` | Unique, unguessable. Used by the private invite link. |
| `created_at`, `updated_at` | |

### `chapters`

| Column | Notes |
| --- | --- |
| `id` | Primary key. Stable across rename and reorder. |
| `session_id` | References `sessions.id`. |
| `title` | |
| `position` | Integer order within the session, starting at 1. Unique per session. |

### `session_members`

| Column | Notes |
| --- | --- |
| `session_id`, `user_id` | Composite primary key. |
| `current_chapter_id` | Nullable reference to `chapters.id`. “Reading now.” |
| `joined_at` | |

The host has a membership row. `current_chapter_id` must belong to the same session when it is set.

### `chapter_completions`

| Column | Notes |
| --- | --- |
| `session_id`, `user_id`, `chapter_id` | Composite primary key. |
| `completed_at` | |

A completion exists only for a current member, and the chapter must belong to that session.

### `comments`

| Column | Notes |
| --- | --- |
| `id` | Primary key. |
| `session_id` | |
| `author_id` | References `profiles.id`. Kept after the author leaves. |
| `body` | Text. |
| `created_at`, `updated_at` | `updated_at > created_at` means the comment was edited. |

### `reactions`

| Column | Notes |
| --- | --- |
| `comment_id`, `user_id`, `emoji` | Composite primary key. |
| `created_at` | |

## Access control

Row Level Security is on for every table above. Storage policies restrict avatar writes to the signed-in member’s own folder.

Signed-in behavior:

| Action | Who |
| --- | --- |
| Read public session title, author, chapters, host, member count | Any signed-in member |
| Read a private session’s preview | A member of that session, or a caller who presents its invite token |
| Read progress, comments, reactions | Members of that session |
| Insert own membership on a public session | Any signed-in member |
| Insert own membership with an invite token | Any signed-in member holding that token |
| Update or delete own membership | The member, when they are not the host |
| Insert or update own progress | The member |
| Insert a comment | The member |
| Update or delete a comment | The author |
| Insert or delete own reaction | The member |
| Insert a session | Any signed-in member, who must set `host_id` to themselves |
| Update session fields or replace its chapter list | The host |
| Delete a session | The host |
| Update own profile | The profile owner |

Private join is a Postgres function that accepts the invite token, checks that the session exists, inserts the membership if needed, and returns the session id. The invite token is not required to read private data after the membership row exists.

Chapter replacement (add, rename, reorder, delete) runs in one transaction so progress rows never point at a chapter outside the session.

## Client behavior

- The current web implementation uses React, TypeScript, Vite, React Router, and the Supabase browser client. This is the chosen implementation in place of the initial Next.js recommendation above. Routes mirror the screens above.
- The mobile app is planned for a later phase and will use Expo Router and the Supabase client, with secure storage for the session.
- Avatar upload goes to a public Storage bucket path scoped by user id. The profile stores the resulting URL.
- Forms validate the limits in this spec before sending.
- Failed requests show an inline error. The apps do not retry in the background and do not queue offline writes in v1.
- Dates and times display in the member’s local timezone.

## Acceptance criteria

1. A new person can register with email and password, confirm email, set a display name, and optionally add an avatar and bio.
2. A member can create a public session with a title, author, and at least one named chapter, and see it on the public list.
3. Another member can open that public session, see book details and member count, and cannot see progress or comments until they join.
4. After joining, the member sees every member’s chapter progress bar and “reading now” value, can check any subset of chapters, and can set or clear the current chapter. The bar equals completed chapters divided by total chapters.
5. A member can create a private session, open it from My sessions, and join it from a second account only through the invite link. The private session does not appear on the other account’s public list.
6. Session members can post, edit, and delete their own comments in one flat thread. They can add several different emoji to one comment and remove an emoji by selecting it again.
7. A non-host member can leave a session. The host can edit title, author, chapters, and visibility, and can delete the session. The host cannot delete another member’s comment.
8. Neither app offers search or notifications.
9. The web app and the mobile app both complete criteria 1–8 against the same Supabase project.

## Current implementation and Supabase setup

This section records the setup currently used by the project. Product behavior above remains authoritative.

### Web app

- The current web client is React + TypeScript + Vite. Mobile development is deferred.
- The client uses `@supabase/supabase-js` v2.
- Local configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `apps/web/.env.local`. That file is ignored by Git. Never put a Supabase secret or `service_role` key in browser code or committed files.
- The current Supabase project URL is `https://utswoeexoksqltpiwdfv.supabase.co`.

### Supabase backend

- Supabase Auth handles email/password registration and sign-in. Email belongs to Supabase's managed `auth.users` table; the app's `profiles` table stores no email. `profiles.id` references `auth.users.id`.
- A database trigger creates a profile for new Auth users. The second migration also backfills profiles for Auth users that existed before the trigger was installed.
- Email confirmation is required by the product spec. Test accounts were added manually in Supabase Auth; credentials are not documented here.
- The public `avatars` Storage bucket serves avatar images. Uploads are restricted to each authenticated user's own user-ID folder.
- Row Level Security is enabled for the application tables. PostgREST table/function grants allow the authenticated role to call the API, while RLS continues to govern row access.

Apply migrations in filename order:

1. `supabase/migrations/20261208184000_initial_schema.sql` — profiles, sessions, chapters, memberships, progress, comments, reactions, RLS, RPCs, and avatar storage policies.
2. `supabase/migrations/20261208195500_private_invite_previews.sql` — profile backfill, private invite previews, cross-session progress integrity, and stricter membership/comment policies.
3. `supabase/migrations/20261208200800_api_permissions.sql` — explicit authenticated PostgREST permissions, constrained by RLS.

The current Supabase project has these migrations applied. The web app uses database functions for atomic session creation and chapter replacement, private invite preview, and invite-based joining.
