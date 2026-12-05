/*
  Sesión del usuario (Supabase Auth).

  session: undefined = todavía comprobando · null = sin sesión · objeto = con sesión
  profile: nombre y rol, leídos de la tabla profiles (RLS: cada uno solo el suyo).

  Ojo: el rol solo sirve para decidir qué se MUESTRA. Lo que de verdad protege
  los datos son las reglas RLS de la base de datos: aunque alguien cambiara
  este código en su navegador, Supabase le seguiría denegando lo que no le toca.
*/
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

const MESSAGES = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.',
  email_exists: 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.',
  weak_password: 'La contraseña es demasiado débil. Usa al menos 8 caracteres.',
  email_not_confirmed: 'Tienes que confirmar tu correo antes de entrar.',
  email_address_invalid: 'Ese correo no es válido.',
  over_email_send_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos.',
}

/** Convierte un error de Supabase en un mensaje en español para el usuario. */
export function authErrorMessage(error) {
  return MESSAGES[error?.code] ?? 'No se ha podido completar. Inténtalo de nuevo en unos segundos.'
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [loadedProfile, setProfile] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    // Avisa al entrar, salir o renovar la sesión (también desde otra pestaña).
    // Dentro de este callback no se llama a Supabase: lo recomienda su documentación
    // para evitar bloqueos. Solo guardamos la sesión.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) {
      setProfile(null)
      return
    }
    let active = true
    supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', userId)
      .single()
      .then(({ data }) => active && setProfile(data ?? null))
    return () => {
      active = false
    }
  }, [userId])

  const signIn = useCallback(async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  /** Devuelve { needsConfirmation } por si Supabase pide confirmar el correo. */
  const signUp = useCallback(async ({ email, password, fullName }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }, // el trigger lo copia a profiles
    })
    if (error) throw error
    return { needsConfirmation: !data.session }
  }, [])

  /** Entra en la cuenta de administrador de demostración (sin contraseña: ver api/demo-login.js). */
  const signInAsDemo = useCallback(async () => {
    let body = {}
    try {
      const response = await fetch('/api/demo-login', { method: 'POST' })
      body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error)
    } catch (err) {
      throw new Error(err.message || 'No se ha podido entrar en la demo. Inténtalo de nuevo.')
    }
    const { error } = await supabase.auth.verifyOtp({ token_hash: body.tokenHash, type: 'magiclink' })
    if (error) throw new Error('No se ha podido entrar en la demo. Inténtalo de nuevo.')
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const updateName = useCallback(
    async (fullName) => {
      const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', userId)
      if (error) throw error
      setProfile((p) => ({ ...p, full_name: fullName }))
    },
    [userId],
  )

  // Solo vale el perfil del usuario actual: al cambiar de cuenta, mientras llega
  // el nuevo, no se usa el del anterior (evita ver un instante permisos ajenos).
  const profile = loadedProfile?.id === userId ? loadedProfile : null

  const value = useMemo(
    () => ({
      loading: session === undefined,
      user: session?.user ?? null,
      profile,
      // isAdmin: puede usar el panel (admin real o cuenta demo).
      isAdmin: profile?.role === 'admin' || profile?.role === 'demo',
      isDemo: profile?.role === 'demo',
      signIn,
      signInAsDemo,
      signUp,
      signOut,
      updateName,
    }),
    [session, profile, signIn, signInAsDemo, signUp, signOut, updateName],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
