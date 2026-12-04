import { Link } from 'react-router-dom'

export default function DemoBanner() {
  return (
    <div className="demo-banner">
      <p className="container">
        <strong>Tienda de demostración.</strong> No se vende nada ni se cobra dinero real.{' '}
        <Link to="/#como-probarla">Cómo probarla</Link>
      </p>
    </div>
  )
}
