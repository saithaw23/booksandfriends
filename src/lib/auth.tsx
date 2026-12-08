import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session as AuthSession, User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'

type AuthContextValue = {
  session: AuthSession | null
  user: User | null
  profile: Profile | null
  profileError: string | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let profileRequest = 0

    const loadProfile = async (userId: string, request: number) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()
      if (!active || request !== profileRequest) return
      if (error) {
        setProfile(null)
        setProfileError(error.message)
      } else {
        setProfile(data as Profile | null)
        setProfileError(null)
      }
      setLoading(false)
    }

    const resolveSession = (nextSession: AuthSession | null) => {
      setSession(nextSession)
      if (!nextSession) {
        profileRequest += 1
        setProfile(null)
        setProfileError(null)
        setLoading(false)
        return
      }
      const request = ++profileRequest
      setProfile(null)
      setProfileError(null)
      setLoading(true)
      window.setTimeout(() => {
        if (active && request === profileRequest) {
          void loadProfile(nextSession.user.id, request)
        }
      }, 0)
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setProfileError(error.message)
        setLoading(false)
        return
      }
      resolveSession(data.session)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) resolveSession(nextSession)
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const refreshProfile = async () => {
    if (!session?.user.id) return
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
    if (error) setProfileError(error.message)
    else {
      setProfile(data as Profile | null)
      setProfileError(null)
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, profile, profileError, loading, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
