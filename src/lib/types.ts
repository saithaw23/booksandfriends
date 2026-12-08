export type Profile = {
  id: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  updated_at: string
}

export type Session = {
  id: string
  host_id: string
  title: string
  author: string
  visibility: 'public' | 'private'
  invite_token: string
  created_at: string
  updated_at: string
  chapters?: Chapter[]
  host?: Profile
  member_count?: number
}

export type Chapter = {
  id: string
  session_id: string
  title: string
  position: number
}

export type SessionMember = {
  session_id: string
  user_id: string
  current_chapter_id: string | null
  joined_at: string
  profile?: Profile
  completions?: ChapterCompletion[]
}

export type ChapterCompletion = {
  session_id: string
  user_id: string
  chapter_id: string
  completed_at: string
}

export type Comment = {
  id: string
  session_id: string
  author_id: string
  body: string
  created_at: string
  updated_at: string
  author?: Profile
  reactions?: Reaction[]
}

export type Reaction = {
  comment_id: string
  user_id: string
  emoji: string
  created_at: string
}
