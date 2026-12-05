/*
  Crea (una sola vez) la cuenta de administrador de demostración.
  Uso: npm run demo:create   (lee DEMO_ADMIN_EMAIL y las claves del .env)
  La contraseña es aleatoria y no se guarda: a la cuenta se entra con el botón
  «Entrar como administrador (demo)», que usa un acceso de un solo uso.
*/
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'
import { loadEnv } from 'vite'

const env = loadEnv('development', process.cwd(), '')
const email = env.DEMO_ADMIN_EMAIL
if (!email || !env.SUPABASE_SECRET_KEY) {
  console.error('Faltan DEMO_ADMIN_EMAIL o SUPABASE_SECRET_KEY en el .env')
  process.exit(1)
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password: randomBytes(32).toString('base64url'),
  email_confirm: true,
  user_metadata: { full_name: 'Administrador demo' },
})
if (error) {
  console.error('No se ha podido crear:', error.message)
  process.exit(1)
}

const { error: roleError } = await supabase.from('profiles').update({ role: 'demo' }).eq('id', data.user.id)
if (roleError) {
  console.error('Usuario creado, pero no se ha podido poner el rol demo:', roleError.message)
  process.exit(1)
}
console.log(`Cuenta demo creada: ${email} (rol demo)`)
