import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate, useParams } from 'react-router'
import { useAuth } from './lib/auth'
import { supabase } from './lib/supabase'
import type { Chapter, Comment, Profile, Session, SessionMember } from './lib/types'
import './App.css'

const PAGE_SIZE = 20

function App() {
  const { session, loading } = useAuth()

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>

  return (
    <Routes>
      <Route path="/" element={session ? <Navigate to="/home" replace /> : <Landing />} />
      <Route path="/signup" element={session ? <Navigate to="/home" replace /> : <AuthPage mode="signup" />} />
      <Route path="/signin" element={session ? <Navigate to="/home" replace /> : <AuthPage mode="signin" />} />
      <Route path="/profile/setup" element={session ? <ProfileSetup /> : <Navigate to="/signin" replace />} />

      <Route element={<ProtectedLayout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/sessions/new" element={<SessionEditor />} />
        <Route path="/sessions/:id/edit" element={<SessionEditor />} />
        <Route path="/sessions/:id" element={<SessionRoute />} />
        <Route path="/invite/:token" element={<InviteRoute />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to={session ? '/home' : '/'} replace />} />
    </Routes>
  )
}

function ProtectedLayout() {
  const { session, profile, profileError, signOut } = useAuth()
  if (!session) return <Navigate to="/signin" replace />
  if (profileError) {
    return <div className="loading-screen"><div className="inline-error" role="alert">Unable to load your profile: {profileError}</div></div>
  }
  if (!profile?.display_name?.trim()) return <Navigate to="/profile/setup" replace />

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/home" aria-label="Books and Friends home">
          <span className="brand-mark">BF</span>
          <span>Books &amp; Friends</span>
        </Link>
        <nav className="topnav" aria-label="Main navigation">
          <NavLink to="/home">Home</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </nav>
        <button className="signout-icon-button" onClick={signOut} title="Sign out" aria-label="Sign out">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 17l5-5-5-5" />
            <path d="M15 12H3" />
            <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
        </button>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link className="brand" to="/">
          <span className="brand-mark">BF</span>
          <span>Books &amp; Friends</span>
        </Link>
        <div className="header-actions">
          <Link className="button button-ghost" to="/signin">Sign in</Link>
          <Link className="button button-primary" to="/signup">Create account</Link>
        </div>
      </header>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">READ TOGETHER</p>
          <h1>Turn the last page with good company.</h1>
          <p className="hero-lead">
            Create a reading session, track every chapter, and share the journey in one thoughtful place.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" to="/signup">Start reading</Link>
            <Link className="text-link" to="/signin">Already have an account?</Link>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of people reading together">
          <div className="book-cover cover-one"><span>THE</span><strong>BOOK</strong></div>
          <div className="book-cover cover-two"><span>VOL.</span><strong>02</strong></div>
          <div className="reading-person person-one"><div className="head" /><div className="body" /></div>
          <div className="reading-person person-two"><div className="head" /><div className="body" /></div>
          <div className="spark spark-one">✦</div>
          <div className="spark spark-two">✦</div>
        </div>
      </section>
    </div>
  )
}

function AuthPage({ mode }: { mode: 'signup' | 'signin' }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({ email, password })
        if (signUpError) throw signUpError
        setMessage('Check your email to confirm your account.')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
        navigate('/home')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to continue')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <Link className="brand auth-brand" to="/">
        <span className="brand-mark">BF</span>
        <span>Books &amp; Friends</span>
      </Link>
      <form className="auth-card" onSubmit={submit}>
        <p className="eyebrow">{mode === 'signup' ? 'JOIN THE CLUB' : 'WELCOME BACK'}</p>
        <h1>{mode === 'signup' ? 'Create your account' : 'Sign in'}</h1>
        {error && <div className="inline-error" role="alert">{error}</div>}
        {message && <div className="inline-success" role="status">{message}</div>}
        <label>Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        <button className="button button-primary button-full" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
        <p className="auth-switch">
          {mode === 'signup' ? 'Already a member?' : 'New here?'}
          <Link to={mode === 'signup' ? '/signin' : '/signup'}>
            {mode === 'signup' ? ' Sign in' : ' Create an account'}
          </Link>
        </p>
      </form>
    </div>
  )
}

function ProfileSetup() {
  const { profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '')
    setBio(profile?.bio ?? '')
  }, [profile])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!displayName.trim()) return setError('Display name is required')
    setBusy(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim(), bio: bio.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', profile?.id)
    setBusy(false)
    if (updateError) return setError(updateError.message)
    await refreshProfile()
    navigate('/home')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">ONE LAST STEP</p>
        <h1>Set up your profile</h1>
        <form onSubmit={submit}>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <label>Display name
            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={40} required />
            <span className="field-count">{displayName.length}/40</span>
          </label>
          <label>Bio <span className="optional">optional</span>
            <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={160} rows={3} />
            <span className="field-count">{bio.length}/160</span>
          </label>
          <button className="button button-primary button-full" disabled={busy || !displayName.trim()}>
            {busy ? 'Saving…' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}

async function fetchSessionRows(rows: Session[]) {
  if (!rows.length) return [] as Session[]
  const ids = rows.map((row) => row.id)
  const hostIds = [...new Set(rows.map((row) => row.host_id))]
  const [hostsResult, chaptersResult, membersResult] = await Promise.all([
    supabase.from('profiles').select('*').in('id', hostIds),
    supabase.from('chapters').select('*').in('session_id', ids),
    supabase.from('session_members').select('session_id').in('session_id', ids),
  ])
  const loadError = hostsResult.error ?? chaptersResult.error ?? membersResult.error
  if (loadError) throw new Error(loadError.message)
  const hosts = new Map((hostsResult.data ?? []).map((host) => [host.id, host as Profile]))
  const chapterCounts = new Map<string, number>()
  const memberCounts = new Map<string, number>()
  ;(chaptersResult.data ?? []).forEach((chapter) => {
    chapterCounts.set(chapter.session_id, (chapterCounts.get(chapter.session_id) ?? 0) + 1)
  })
  ;(membersResult.data ?? []).forEach((member) => {
    memberCounts.set(member.session_id, (memberCounts.get(member.session_id) ?? 0) + 1)
  })
  return rows.map((row) => ({
    ...row,
    host: hosts.get(row.host_id),
    member_count: memberCounts.get(row.id) ?? 0,
  })).map((row) => ({ ...row, chapterCount: chapterCounts.get(row.id) ?? 0 })) as Session[]
}

function Home() {
  const { user } = useAuth()
  const [publicSessions, setPublicSessions] = useState<Session[]>([])
  const [mySessions, setMySessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMorePublic, setLoadingMorePublic] = useState(false)
  const [loadingMoreMine, setLoadingMoreMine] = useState(false)
  const [publicOffset, setPublicOffset] = useState(0)
  const [myOffset, setMyOffset] = useState(0)
  const [hasMorePublic, setHasMorePublic] = useState(false)
  const [hasMoreMine, setHasMoreMine] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [publicResult, membershipResult] = await Promise.all([
          supabase.from('sessions').select('*').eq('visibility', 'public').order('created_at', { ascending: false }).range(0, PAGE_SIZE - 1),
          supabase.from('session_members').select('session_id, joined_at').eq('user_id', user?.id).order('joined_at', { ascending: false }).range(0, PAGE_SIZE - 1),
        ])
        if (publicResult.error) throw publicResult.error
        if (membershipResult.error) throw membershipResult.error
        const memberships = membershipResult.data ?? []
        const myIds = memberships.map((membership) => membership.session_id)
        let mine: Session[] = []
        if (myIds.length) {
          const myResult = await supabase.from('sessions').select('*').in('id', myIds)
          if (myResult.error) throw myResult.error
          mine = await fetchSessionRows((myResult.data ?? []) as Session[])
        }
        const publicRows = await fetchSessionRows((publicResult.data ?? []) as Session[])
        const membershipOrder = new Map(memberships.map((membership, index) => [membership.session_id, index]))
        mine.sort((a, b) => (membershipOrder.get(a.id) ?? 0) - (membershipOrder.get(b.id) ?? 0))
        if (active) {
          setPublicSessions(publicRows)
          setMySessions(mine)
          setPublicOffset(publicResult.data?.length ?? 0)
          setMyOffset(memberships.length)
          setHasMorePublic((publicResult.data?.length ?? 0) === PAGE_SIZE)
          setHasMoreMine(memberships.length === PAGE_SIZE)
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load sessions')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [user?.id])

  const loadMorePublic = async () => {
    setLoadingMorePublic(true)
    try {
      const { data, error: loadError } = await supabase
        .from('sessions')
        .select('*')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false })
        .range(publicOffset, publicOffset + PAGE_SIZE - 1)
      if (loadError) throw loadError
      const rows = await fetchSessionRows((data ?? []) as Session[])
      setPublicSessions((current) => [...current, ...rows])
      setPublicOffset((current) => current + (data?.length ?? 0))
      setHasMorePublic((data?.length ?? 0) === PAGE_SIZE)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load public sessions')
    } finally {
      setLoadingMorePublic(false)
    }
  }

  const loadMoreMine = async () => {
    if (!user) return
    setLoadingMoreMine(true)
    try {
      const { data: memberships, error: membershipError } = await supabase
        .from('session_members')
        .select('session_id, joined_at')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false })
        .range(myOffset, myOffset + PAGE_SIZE - 1)
      if (membershipError) throw membershipError
      const ids = (memberships ?? []).map((membership) => membership.session_id)
      let mine: Session[] = []
      if (ids.length) {
        const { data, error: sessionsError } = await supabase.from('sessions').select('*').in('id', ids)
        if (sessionsError) throw sessionsError
        mine = await fetchSessionRows((data ?? []) as Session[])
      }
      const membershipOrder = new Map((memberships ?? []).map((membership, index) => [membership.session_id, index]))
      mine.sort((a, b) => (membershipOrder.get(a.id) ?? 0) - (membershipOrder.get(b.id) ?? 0))
      setMySessions((current) => [...current, ...mine])
      setMyOffset((current) => current + (memberships?.length ?? 0))
      setHasMoreMine((memberships?.length ?? 0) === PAGE_SIZE)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load your sessions')
    } finally {
      setLoadingMoreMine(false)
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR READING ROOM</p>
          <h1>Good books, good company.</h1>
        </div>
        <Link className="button button-primary" to="/sessions/new"><span aria-hidden="true">＋</span> New session</Link>
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <LoadingCards /> : (
        <>
          <SectionTitle title="Public sessions" count={publicSessions.length} />
          {publicSessions.length ? (
            <div className="session-grid" id="public-sessions">
              {publicSessions.map((session) => <SessionCard key={session.id} session={session} />)}
            </div>
          ) : <div id="public-sessions"><EmptyState title="No public sessions yet" body="Be the first to start a reading session." action="/sessions/new" actionLabel="Create a session" /></div>}
          {hasMorePublic && <button className="button button-secondary load-more" onClick={() => void loadMorePublic()} disabled={loadingMorePublic}>{loadingMorePublic ? 'Loading…' : 'Load more public sessions'}</button>}

          <SectionTitle title="My sessions" count={mySessions.length} />
          {mySessions.length ? (
            <div className="session-grid">
              {mySessions.map((session) => <SessionCard key={session.id} session={session} joined />)}
            </div>
          ) : <EmptyState title="You have joined no sessions" body="Explore a public session and join the conversation." action="#public-sessions" actionLabel="Browse public sessions" />}
          {hasMoreMine && <button className="button button-secondary load-more" onClick={() => void loadMoreMine()} disabled={loadingMoreMine}>{loadingMoreMine ? 'Loading…' : 'Load more of my sessions'}</button>}
        </>
      )}
    </div>
  )
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return <div className="section-title"><h2>{title}</h2><span>{count}</span></div>
}

function SessionCard({ session, joined = false }: { session: Session & { chapterCount?: number }; joined?: boolean }) {
  return (
    <Link className="session-card" to={`/sessions/${session.id}`}>
      <div className="session-card-top">
        <span className={`visibility-badge ${session.visibility}`}>{session.visibility}</span>
        {joined && <span className="joined-label">Joined</span>}
      </div>
      <h3>{session.title}</h3>
      <p className="session-author">by {session.author}</p>
      <div className="session-meta">
        <span>{session.chapterCount ?? 0} chapters</span>
        <span>{session.member_count ?? 0} members</span>
      </div>
      <div className="session-host">
        <span className="mini-avatar">{initials(session.host?.display_name ?? 'Host')}</span>
        <span>Hosted by {session.host?.display_name || 'Member'}</span>
      </div>
    </Link>
  )
}

function SessionEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const editing = Boolean(id)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [chapters, setChapters] = useState<Array<{ id?: string; title: string }>>([{ title: '' }])
  const [loading, setLoading] = useState(editing)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let active = true
    const load = async () => {
      const { data, error: loadError } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single()
      if (loadError) setError(loadError.message)
      else if (active) {
        if (data.host_id !== user?.id) {
          navigate('/home')
          return
        }
        setTitle(data.title)
        setAuthor(data.author)
        setVisibility(data.visibility)
        const chapterResult = await supabase
          .from('chapters')
          .select('*')
          .eq('session_id', id)
          .order('position')
        setChapters((chapterResult.data ?? []).map((chapter) => ({ id: chapter.id, title: chapter.title })))
      }
      if (active) setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [id, navigate, user?.id])

  const updateChapter = (index: number, value: string) => {
    setChapters((current) => current.map((chapter, chapterIndex) => chapterIndex === index ? { ...chapter, title: value } : chapter))
  }

  const moveChapter = (index: number, direction: -1 | 1) => {
    setChapters((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const titles = chapters.map((chapter) => chapter.title.trim())
    if (!title.trim() || !author.trim() || titles.some((chapterTitle) => !chapterTitle)) {
      setError('Add a title, author, and at least one named chapter.')
      return
    }
    setBusy(true)
    try {
      if (editing && id) {
        const { error: sessionError } = await supabase
          .from('sessions')
          .update({ title: title.trim(), author: author.trim(), visibility, updated_at: new Date().toISOString() })
          .eq('id', id)
        if (sessionError) throw sessionError
        const { error: chapterError } = await supabase.rpc('replace_session_chapters', {
          p_session_id: id,
          p_chapters: chapters.map((chapter) => ({ id: chapter.id ?? null, title: chapter.title.trim() })),
        })
        if (chapterError) throw chapterError
        navigate(`/sessions/${id}`)
      } else {
        const { data, error: createError } = await supabase.rpc('create_session', {
          p_title: title.trim(),
          p_author: author.trim(),
          p_visibility: visibility,
          p_chapter_titles: titles,
        })
        if (createError) throw createError
        navigate(`/sessions/${data}`)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save session')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingCards />

  return (
    <div className="page narrow-page">
      <Link className="back-link" to={id ? `/sessions/${id}` : '/home'}>← Back</Link>
      <div className="form-card">
        <p className="eyebrow">{editing ? 'SESSION SETTINGS' : 'NEW READING SESSION'}</p>
        <h1>{editing ? 'Edit session' : 'What are you reading?'}</h1>
        <form onSubmit={submit}>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <div className="field-grid">
            <label>Book title
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
              <span className="field-count">{title.length}/200</span>
            </label>
            <label>Author
              <input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={200} required />
              <span className="field-count">{author.length}/200</span>
            </label>
          </div>
          <fieldset className="visibility-fieldset">
            <legend>Visibility</legend>
            <label className={`choice-card ${visibility === 'public' ? 'selected' : ''}`}>
              <input type="radio" name="visibility" checked={visibility === 'public'} onChange={() => setVisibility('public')} />
              <span><strong>Public</strong><small>Anyone signed in can find and join.</small></span>
            </label>
            <label className={`choice-card ${visibility === 'private' ? 'selected' : ''}`}>
              <input type="radio" name="visibility" checked={visibility === 'private'} onChange={() => setVisibility('private')} />
              <span><strong>Private</strong><small>Only members with the invite link can join.</small></span>
            </label>
          </fieldset>
          <div className="chapters-editor">
            <div className="chapters-heading">
              <h2>Chapters</h2>
              <button type="button" className="text-button" onClick={() => setChapters((current) => [...current, { title: '' }])}>＋ Add chapter</button>
            </div>
            {chapters.map((chapter, index) => (
              <div className="chapter-editor-row" key={chapter.id ?? `new-${index}`}>
                <span className="chapter-number">{String(index + 1).padStart(2, '0')}</span>
                <input
                  value={chapter.title}
                  onChange={(event) => updateChapter(index, event.target.value)}
                  placeholder={`Chapter ${index + 1}`}
                  maxLength={200}
                  required
                />
                <button type="button" className="icon-button" onClick={() => moveChapter(index, -1)} disabled={index === 0} aria-label="Move chapter up">↑</button>
                <button type="button" className="icon-button" onClick={() => moveChapter(index, 1)} disabled={index === chapters.length - 1} aria-label="Move chapter down">↓</button>
                <button type="button" className="icon-button danger" onClick={() => setChapters((current) => current.filter((_, chapterIndex) => chapterIndex !== index))} disabled={chapters.length === 1} aria-label="Remove chapter">×</button>
              </div>
            ))}
          </div>
          <button className="button button-primary button-full" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create session'}
          </button>
        </form>
      </div>
    </div>
  )
}

function InviteRoute() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [preview, setPreview] = useState<{
    session: Omit<Session, 'invite_token'>
    chapters: Chapter[]
    host: Profile | null
    member_count: number
  } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let active = true
    supabase.rpc('get_private_session_preview', { p_invite_token: token }).then(({ data, error: previewError }) => {
      if (!active) return
      if (previewError) setError(previewError.message)
      else if (!data) setError('Invite not found')
      else setPreview(data as NonNullable<typeof preview>)
    })
    return () => { active = false }
  }, [token])

  if (error) return <div className="page narrow-page"><EmptyState title="Invite not found" body={error} action="/home" actionLabel="Back home" /></div>
  if (preview) {
    return (
      <SessionPreview
        session={preview.session}
        chapters={preview.chapters}
        initialHost={preview.host}
        initialMemberCount={preview.member_count}
        inviteToken={token}
        onJoined={() => navigate(`/sessions/${preview.session.id}`, { replace: true })}
      />
    )
  }
  return <LoadingCards />
}

function SessionRoute() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [membership, setMembership] = useState<SessionMember | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let active = true
    const load = async () => {
      setLoading(true)
      const [sessionResult, chapterResult, memberResult] = await Promise.all([
        supabase.from('sessions').select('*').eq('id', id).maybeSingle(),
        supabase.from('chapters').select('*').eq('session_id', id).order('position'),
        supabase.from('session_members').select('*').eq('session_id', id).eq('user_id', user?.id).maybeSingle(),
      ])
      if (!active) return
      if (sessionResult.error) setError(sessionResult.error.message)
      else if (chapterResult.error) setError(chapterResult.error.message)
      else if (memberResult.error) setError(memberResult.error.message)
      else if (!sessionResult.data) setError('Session not found')
      else {
        setSession(sessionResult.data as Session)
        setChapters((chapterResult.data ?? []) as Chapter[])
        setMembership((memberResult.data ?? null) as SessionMember | null)
      }
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [id, user?.id])

  if (loading) return <LoadingCards />
  if (error) return <div className="page narrow-page"><EmptyState title="Session unavailable" body={error} action="/home" actionLabel="Back home" /></div>
  if (!session) return null
  if (!membership) return <SessionPreview session={session} chapters={chapters} onJoined={() => navigate(0)} />
  return <SessionMemberView session={session} chapters={chapters} />
}

function SessionPreview({
  session,
  chapters,
  onJoined,
  initialHost,
  initialMemberCount,
  inviteToken,
}: {
  session: Omit<Session, 'invite_token'>
  chapters: Chapter[]
  onJoined: () => void
  initialHost?: Profile | null
  initialMemberCount?: number
  inviteToken?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [memberCount, setMemberCount] = useState(initialMemberCount ?? 0)
  const [host, setHost] = useState<Profile | null>(initialHost ?? null)

  useEffect(() => {
    if (initialMemberCount !== undefined && initialHost !== undefined) return
    Promise.all([
      supabase.from('session_members').select('user_id', { count: 'exact', head: true }).eq('session_id', session.id),
      supabase.from('profiles').select('*').eq('id', session.host_id).maybeSingle(),
    ]).then(([countResult, hostResult]) => {
      if (countResult.error) setError(countResult.error.message)
      if (hostResult.error) setError(hostResult.error.message)
      setMemberCount(countResult.count ?? 0)
      setHost((hostResult.data ?? null) as Profile | null)
    })
  }, [initialHost, initialMemberCount, session.host_id, session.id])

  const join = async () => {
    setBusy(true)
    setError('')
    let joinError: Error | null = null
    if (inviteToken) {
      const { error } = await supabase.rpc('join_session_with_invite', { p_invite_token: inviteToken })
      joinError = error
    } else {
      const { data: userResult, error: userError } = await supabase.auth.getUser()
      if (userError) joinError = userError
      else if (!userResult.user) joinError = new Error('Sign in to join this session')
      else {
        const { error } = await supabase
          .from('session_members')
          .insert({ session_id: session.id, user_id: userResult.user.id })
        joinError = error
      }
    }
    setBusy(false)
    if (joinError) setError(joinError.message)
    else onJoined()
  }

  return (
    <div className="page session-preview-page">
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="preview-layout">
        <div>
          <span className={`visibility-badge ${session.visibility}`}>{session.visibility}</span>
          <h1>{session.title}</h1>
          <p className="preview-author">by {session.author}</p>
          <div className="preview-meta">
            <span>{chapters.length} chapters</span>
            <span>{memberCount} members</span>
            <span>Hosted by {host?.display_name || 'Member'}</span>
          </div>
          <button className="button button-primary" onClick={join} disabled={busy || (session.visibility !== 'public' && !inviteToken)}>
            {busy ? 'Joining…' : 'Join session'}
          </button>
        </div>
        <aside className="preview-chapters">
          <h2>Chapters</h2>
          <ol>
            {chapters.map((chapter) => <li key={chapter.id}><span>{chapter.position}</span>{chapter.title}</li>)}
          </ol>
        </aside>
      </div>
    </div>
  )
}

function SessionMemberView({ session, chapters }: { session: Session; chapters: Chapter[] }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [members, setMembers] = useState<SessionMember[]>([])
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [completions, setCompletions] = useState<Record<string, string[]>>({})
  const [comments, setComments] = useState<Comment[]>([])
  const [commentLimit, setCommentLimit] = useState(PAGE_SIZE)
  const [hasMoreComments, setHasMoreComments] = useState(false)
  const [loadingMoreComments, setLoadingMoreComments] = useState(false)
  const [commentBody, setCommentBody] = useState('')
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editingBody, setEditingBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    const [memberResult, completionResult, commentResult] = await Promise.all([
      supabase.from('session_members').select('*').eq('session_id', session.id),
      supabase.from('chapter_completions').select('*').eq('session_id', session.id),
      supabase.from('comments').select('*').eq('session_id', session.id).order('created_at', { ascending: true }).range(0, commentLimit - 1),
    ])
    if (memberResult.error || completionResult.error || commentResult.error) {
      setError(memberResult.error?.message ?? completionResult.error?.message ?? commentResult.error?.message ?? 'Unable to load session')
      setLoadingMoreComments(false)
      return
    }

    const memberRows = (memberResult.data ?? []) as SessionMember[]
    const completionMap: Record<string, string[]> = {}
    ;(completionResult.data ?? []).forEach((completion) => {
      completionMap[completion.user_id] = [...(completionMap[completion.user_id] ?? []), completion.chapter_id]
    })
    const commentRows = (commentResult.data ?? []) as Comment[]
    const profileIds = [...new Set([
      ...memberRows.map((member) => member.user_id),
      ...commentRows.map((comment) => comment.author_id),
    ])]
    const profileResult = await supabase.from('profiles').select('*').in('id', profileIds)
    if (profileResult.error) {
      setError(profileResult.error.message)
      setLoadingMoreComments(false)
      return
    }

    setError('')
    setMembers(memberRows)
    setCompletions(completionMap)
    setProfiles(Object.fromEntries((profileResult.data ?? []).map((item) => [item.id, item as Profile])))
    setHasMoreComments(commentRows.length === commentLimit)
    if (commentRows.length) {
      const ids = commentRows.map((comment) => comment.id)
      const reactionResult = await supabase.from('reactions').select('*').in('comment_id', ids)
      if (reactionResult.error) {
        setError(reactionResult.error.message)
        setLoadingMoreComments(false)
        return
      }
      setComments(commentRows.map((comment) => ({
        ...comment,
        reactions: (reactionResult.data ?? []).filter((reaction) => reaction.comment_id === comment.id),
      })))
    } else {
      setComments([])
    }
    setLoadingMoreComments(false)
  }, [commentLimit, session.id])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const toggleCompletion = async (chapterId: string) => {
    if (!user) return
    setBusy(true)
    setError('')
    const alreadyComplete = (completions[user.id] ?? []).includes(chapterId)
    const result = alreadyComplete
      ? await supabase.from('chapter_completions').delete().eq('session_id', session.id).eq('user_id', user.id).eq('chapter_id', chapterId)
      : await supabase.from('chapter_completions').insert({ session_id: session.id, user_id: user.id, chapter_id: chapterId })
    setBusy(false)
    if (result.error) setError(result.error.message)
    else await loadData()
  }

  const setCurrentChapter = async (chapterId: string | null) => {
    setBusy(true)
    setError('')
    const { error: updateError } = await supabase
      .from('session_members')
      .update({ current_chapter_id: chapterId })
      .eq('session_id', session.id)
      .eq('user_id', user?.id)
    setBusy(false)
    if (updateError) setError(updateError.message)
    else await loadData()
  }

  const postComment = async (event: FormEvent) => {
    event.preventDefault()
    if (!commentBody.trim()) return
    setBusy(true)
    setError('')
    const { error: commentError } = await supabase.from('comments').insert({
      session_id: session.id,
      author_id: user?.id,
      body: commentBody.trim(),
    })
    setBusy(false)
    if (commentError) setError(commentError.message)
    else {
      setCommentBody('')
      await loadData()
    }
  }

  const saveComment = async (commentId: string) => {
    if (!editingBody.trim()) return
    setBusy(true)
    const { error: updateError } = await supabase
      .from('comments')
      .update({ body: editingBody.trim(), updated_at: new Date().toISOString() })
      .eq('id', commentId)
    setBusy(false)
    if (updateError) setError(updateError.message)
    else {
      setEditingComment(null)
      await loadData()
    }
  }

  const deleteComment = async (commentId: string) => {
    setBusy(true)
    const { error: deleteError } = await supabase.from('comments').delete().eq('id', commentId)
    setBusy(false)
    if (deleteError) setError(deleteError.message)
    else await loadData()
  }

  const toggleReaction = async (commentId: string, emoji: string) => {
    if (!user) return
    const comment = comments.find((item) => item.id === commentId)
    const hasReaction = comment?.reactions?.some((reaction) => reaction.user_id === user.id && reaction.emoji === emoji)
    const result = hasReaction
      ? await supabase.from('reactions').delete().eq('comment_id', commentId).eq('user_id', user.id).eq('emoji', emoji)
      : await supabase.from('reactions').insert({ comment_id: commentId, user_id: user.id, emoji })
    if (result.error) setError(result.error.message)
    else await loadData()
  }

  const addCustomReaction = (event: FormEvent<HTMLFormElement>, commentId: string) => {
    event.preventDefault()
    const form = event.currentTarget
    const emoji = String(new FormData(form).get('emoji') ?? '').trim()
    if (!isSingleEmoji(emoji)) {
      setError('Enter one emoji, including a compound emoji if you like.')
      return
    }
    form.reset()
    void toggleReaction(commentId, emoji)
  }

  const leaveSession = async () => {
    if (!user || session.host_id === user.id) return
    setBusy(true)
    const { error: leaveError } = await supabase
      .from('session_members')
      .delete()
      .eq('session_id', session.id)
      .eq('user_id', user.id)
    setBusy(false)
    if (leaveError) setError(leaveError.message)
    else navigate('/home')
  }

  const deleteSession = async () => {
    if (!window.confirm('Delete this session? This cannot be undone.')) return
    setBusy(true)
    const { error: deleteError } = await supabase.from('sessions').delete().eq('id', session.id)
    setBusy(false)
    if (deleteError) setError(deleteError.message)
    else navigate('/home')
  }

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      const countDifference = (completions[b.user_id]?.length ?? 0) - (completions[a.user_id]?.length ?? 0)
      if (countDifference !== 0) return countDifference
      return (profiles[a.user_id]?.display_name ?? '').localeCompare(profiles[b.user_id]?.display_name ?? '')
    })
  }, [completions, members, profiles])

  const currentMember = members.find((member) => member.user_id === user?.id)

  return (
    <div className="page session-page">
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="session-header">
        <div>
          <span className={`visibility-badge ${session.visibility}`}>{session.visibility}</span>
          <h1>{session.title}</h1>
          <p className="preview-author">by {session.author}</p>
        </div>
        {session.host_id === user?.id ? (
          <div className="header-actions">
            <Link className="button button-secondary" to={`/sessions/${session.id}/edit`}>Edit session</Link>
            <button className="button button-danger" onClick={deleteSession} disabled={busy}>Delete</button>
          </div>
        ) : (
          <button className="button button-secondary" onClick={leaveSession} disabled={busy}>Leave session</button>
        )}
      </div>

      {session.visibility === 'private' && session.host_id === user?.id && (
        <div className="invite-banner">
          <span>Invite link</span>
          <code>{`${window.location.origin}/invite/${session.invite_token}`}</code>
          <button className="text-button" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/invite/${session.invite_token}`)}>Copy</button>
        </div>
      )}

      <div className="session-layout">
        <aside className="chapter-panel">
          <h2>Chapters</h2>
          <div className="chapter-checklist">
            {chapters.map((chapter) => (
              <label key={chapter.id} className="chapter-check">
                <input
                  type="checkbox"
                  checked={(completions[user?.id ?? ''] ?? []).includes(chapter.id)}
                  onChange={() => void toggleCompletion(chapter.id)}
                  disabled={busy}
                />
                <span>{chapter.title}</span>
              </label>
            ))}
          </div>
          <label className="current-chapter">
            Reading now
            <select
              value={currentMember?.current_chapter_id ?? ''}
              onChange={(event) => void setCurrentChapter(event.target.value || null)}
              disabled={busy}
            >
              <option value="">Not started</option>
              {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}
            </select>
          </label>
        </aside>

        <section className="discussion-column">
          <section className="progress-section">
            <h2>Reading progress</h2>
            <div className="member-progress-list">
              {sortedMembers.map((member) => {
                const memberProfile = profiles[member.user_id]
                const completedCount = completions[member.user_id]?.length ?? 0
                const percentage = chapters.length ? (completedCount / chapters.length) * 100 : 0
                const currentChapter = chapters.find((chapter) => chapter.id === member.current_chapter_id)
                return (
                  <div className="member-progress" key={member.user_id}>
                    <div className="member-avatar">
                      {memberProfile?.avatar_url ? <img src={memberProfile.avatar_url} alt="" /> : initials(memberProfile?.display_name ?? 'Member')}
                    </div>
                    <div className="progress-main">
                      <div className="progress-title">
                        <strong>{memberProfile?.display_name || 'Member'}{member.user_id === user?.id ? ' (you)' : ''}</strong>
                        <span>{completedCount}/{chapters.length}</span>
                      </div>
                      <div className="progress-track"><span style={{ width: `${percentage}%` }} /></div>
                      <small>Reading now: {currentChapter?.title || 'Not started'}</small>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="discussion-section">
            <h2>Discussion</h2>
            {comments.length === 0 && <EmptyState title="No discussion yet" body="Start the conversation." />}
            <div className="comment-list">
              {comments.map((comment) => {
                const author = profiles[comment.author_id]
                const reactionGroups = [...new Set(comment.reactions?.map((reaction) => reaction.emoji) ?? [])]
                return (
                  <article className="comment" key={comment.id}>
                    <div className="member-avatar">
                      {author?.avatar_url ? <img src={author.avatar_url} alt="" /> : initials(author?.display_name ?? 'Member')}
                    </div>
                    <div className="comment-main">
                      <div className="comment-heading">
                        <strong>{author?.display_name || 'Member'}</strong>
                        <time>{new Date(comment.created_at).toLocaleString()}</time>
                        {comment.updated_at > comment.created_at && <span className="edited-label">edited</span>}
                      </div>
                      {editingComment === comment.id ? (
                        <div className="comment-edit">
                          <textarea value={editingBody} onChange={(event) => setEditingBody(event.target.value)} maxLength={2000} />
                          <div>
                            <button className="text-button" onClick={() => void saveComment(comment.id)} disabled={busy}>Save</button>
                            <button className="text-button muted" onClick={() => setEditingComment(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : <p>{comment.body}</p>}
                      <div className="reaction-row">
                        {reactionGroups.map((emoji) => {
                          const reactions = comment.reactions?.filter((reaction) => reaction.emoji === emoji) ?? []
                          const active = reactions.some((reaction) => reaction.user_id === user?.id)
                          return (
                            <button
                              key={emoji}
                              className={`reaction ${active ? 'active' : ''}`}
                              onClick={() => void toggleReaction(comment.id, emoji)}
                              aria-label={`React ${emoji}`}
                            >
                              {emoji} <span>{reactions.length}</span>
                            </button>
                          )
                        })}
                        <details className="reaction-picker">
                          <summary aria-label="Add emoji">＋</summary>
                          <div className="reaction-picker-content">
                            <div className="emoji-presets">
                              {['❤️','👏','😂','📚','🔥','🥹','👍','✨'].map((emoji) => (
                                <button type="button" key={emoji} onClick={() => void toggleReaction(comment.id, emoji)}>{emoji}</button>
                              ))}
                            </div>
                            <form className="custom-emoji-form" onSubmit={(event) => addCustomReaction(event, comment.id)}>
                              <input name="emoji" aria-label="Custom emoji" placeholder="Type any emoji" maxLength={16} />
                              <button type="submit">Add</button>
                            </form>
                          </div>
                        </details>
                        {comment.author_id === user?.id && editingComment !== comment.id && (
                          <div className="comment-actions">
                            <button onClick={() => { setEditingComment(comment.id); setEditingBody(comment.body) }}>Edit</button>
                            <button onClick={() => void deleteComment(comment.id)}>Delete</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
            {hasMoreComments && (
              <button
                className="button button-secondary load-more"
                onClick={() => {
                  setLoadingMoreComments(true)
                  setCommentLimit((current) => current + PAGE_SIZE)
                }}
                disabled={loadingMoreComments}
              >
                {loadingMoreComments ? 'Loading…' : 'Load older comments'}
              </button>
            )}
            <form className="comment-composer" onSubmit={postComment}>
              <div className="member-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initials(profile?.display_name ?? 'You')}</div>
              <textarea
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                placeholder="Add to the conversation…"
                maxLength={2000}
                rows={3}
              />
              <button className="button button-primary" disabled={busy || !commentBody.trim()}>Post</button>
            </form>
          </section>
        </section>
      </div>
    </div>
  )
}

function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '')
    setBio(profile?.bio ?? '')
  }, [profile])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!displayName.trim()) return setError('Display name is required')
    setBusy(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim(), bio: bio.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', user?.id)
    setBusy(false)
    if (updateError) setError(updateError.message)
    else {
      await refreshProfile()
      setMessage('Profile saved.')
    }
  }

  const uploadAvatar = async (file: File) => {
    if (!user) return
    setError('')
    setMessage('')
    setBusy(true)
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `${user.id}/avatar.${extension}`
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (uploadError) {
      setBusy(false)
      setError(uploadError.message)
      return
    }
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: `${data.publicUrl}?t=${Date.now()}`, updated_at: new Date().toISOString() })
      .eq('id', user.id)
    setBusy(false)
    if (updateError) setError(updateError.message)
    else {
      await refreshProfile()
      setMessage('Avatar updated.')
    }
  }

  return (
    <div className="page narrow-page">
      <div className="profile-card">
        <div className="profile-heading">
          <div className="profile-avatar">
            {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initials(profile?.display_name ?? 'You')}
          </div>
          <div>
            <p className="eyebrow">YOUR PROFILE</p>
            <h1>{profile?.display_name}</h1>
          </div>
        </div>
        <form onSubmit={save}>
          {error && <div className="inline-error" role="alert">{error}</div>}
          {message && <div className="inline-success" role="status">{message}</div>}
          <label className="upload-field">
            Avatar
            <input type="file" accept="image/*" onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void uploadAvatar(file)
            }} disabled={busy} />
          </label>
          <label>Display name
            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={40} required />
            <span className="field-count">{displayName.length}/40</span>
          </label>
          <label>Bio <span className="optional">optional</span>
            <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={160} rows={4} />
            <span className="field-count">{bio.length}/160</span>
          </label>
          <button className="button button-primary button-full" disabled={busy}>Save profile</button>
        </form>
        <button className="signout-button" onClick={signOut}>Sign out</button>
      </div>
    </div>
  )
}

function EmptyState({ title, body, action, actionLabel }: { title: string; body: string; action?: string; actionLabel?: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">📖</span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action && actionLabel && <Link className="text-link" to={action}>{actionLabel}</Link>}
    </div>
  )
}

function LoadingCards() {
  return (
    <div className="loading-cards" aria-label="Loading">
      {[1, 2, 3].map((item) => <div className="skeleton-card" key={item}><span /><span /><span /></div>)}
    </div>
  )
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

function isSingleEmoji(value: string) {
  const trimmed = value.trim()
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(trimmed)]
  return graphemes.length === 1 && /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(trimmed)
}

export default App
