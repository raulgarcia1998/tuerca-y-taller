/*
  Clientes con claves SECRETAS. Este archivo solo se ejecuta en el servidor
  (funciones de api/ en Vercel, o el middleware de Vite en local).
  Nunca se importa desde src/: allí llegaría al navegador.
*/
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'

function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name} (mira .env.example).`)
  return value
}

let stripe
let supabaseAdmin

export function getStripe() {
  stripe ??= new Stripe(required('STRIPE_SECRET_KEY'))
  return stripe
}

/** Supabase con la clave secreta: se salta RLS. Solo para operaciones del servidor. */
export function getSupabaseAdmin() {
  supabaseAdmin ??= createClient(required('VITE_SUPABASE_URL'), required('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return supabaseAdmin
}

export const webhookSecret = () => required('STRIPE_WEBHOOK_SECRET')
