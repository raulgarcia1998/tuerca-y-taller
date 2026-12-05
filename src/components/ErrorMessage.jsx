/* Aviso cuando no se pueden cargar los datos (sin conexión, Supabase caído…). */
export default function ErrorMessage({ text = 'No se ha podido cargar el catálogo. Comprueba tu conexión e inténtalo de nuevo.' }) {
  return (
    <div className="error-message" role="alert">
      <p>{text}</p>
      <button type="button" className="button button--secondary button--small" onClick={() => window.location.reload()}>
        Reintentar
      </button>
    </div>
  )
}
