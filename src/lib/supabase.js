import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env (mira .env.example).')
}

/*
  Cliente de Supabase para el navegador. Usa la clave pública (publishable):
  lo que puede hacer está limitado por los permisos y las reglas RLS de la base
  de datos (supabase/permisos.sql y schema.sql), no por este código.
*/
export const supabase = createClient(url, key)
