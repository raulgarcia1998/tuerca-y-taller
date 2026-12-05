/*
  Ejecuta las funciones de api/ dentro del servidor de Vite (npm run dev y
  npm run preview), igual que las ejecutará Vercel en producción.
  Así no hace falta instalar la CLI de Vercel para programar en local.

  Cada archivo api/<nombre>.js exporta funciones GET/POST que reciben un
  Request estándar y devuelven un Response (la misma firma que usa Vercel).
*/
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

async function toRequest(req, origin) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = chunks.length ? Buffer.concat(chunks) : undefined
  return new Request(new URL(req.url, origin), {
    method: req.method,
    headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  })
}

function middleware(loadModule) {
  return async (req, res, next) => {
    const match = req.url.match(/^\/api\/([a-z0-9-]+)(?:\?|$)/)
    if (!match) return next()
    const file = resolve('api', `${match[1]}.js`)
    if (!existsSync(file)) return next()
    try {
      const mod = await loadModule(file)
      const handler = mod[req.method]
      if (!handler) {
        res.statusCode = 405
        return res.end('Método no permitido')
      }
      const origin = `http://${req.headers.host}`
      const response = await handler(await toRequest(req, origin))
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch (error) {
      console.error(error)
      res.statusCode = 500
      res.end('Error en la función local')
    }
  }
}

export default function apiPlugin() {
  return {
    name: 'tuerca-api',
    configureServer(server) {
      // En desarrollo, ssrLoadModule recarga el archivo si lo cambias.
      server.middlewares.use(middleware((file) => server.ssrLoadModule(file)))
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware((file) => import(pathToFileURL(file).href)))
    },
  }
}
