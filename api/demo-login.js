// POST /api/demo-login  →  { tokenHash }
// Entrada a la cuenta de administrador de demostración sin contraseña pública:
// el servidor genera un acceso de un solo uso y el navegador lo canjea por
// una sesión. Así nadie puede cambiar la contraseña y dejar fuera al resto.
import { getSupabaseAdmin } from '../server/clients.js'
import { HttpError, handle, json } from '../server/http.js'

export const POST = handle(async () => {
  const email = process.env.DEMO_ADMIN_EMAIL
  if (!email) throw new HttpError(503, 'El acceso de demostración no está configurado.')

  const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({ type: 'magiclink', email })
  if (error) throw error
  return json({ tokenHash: data.properties.hashed_token })
})
