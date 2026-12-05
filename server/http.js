export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } })

/** Envuelve un handler: los HttpError se devuelven tal cual; el resto, como 500 sin detalles internos. */
export function handle(fn) {
  return async (request) => {
    try {
      return await fn(request)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message, details: error.details }, error.status)
      console.error(error)
      return json({ error: 'Error inesperado en el servidor. Inténtalo de nuevo.' }, 500)
    }
  }
}

export async function readJson(request) {
  try {
    return await request.json()
  } catch {
    throw new HttpError(400, 'La petición no es válida.')
  }
}
