/*
  Iconos propios en SVG (trazo de 24 × 24). Son decorativos: aria-hidden.
  Si un icono va solo en un botón, el botón lleva su propio texto o aria-label.
*/
const paths = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  cart: (
    <>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" />
      <circle cx="10" cy="20.5" r="1.2" />
      <circle cx="17" cy="20.5" r="1.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  drill: (
    <>
      <path d="M4 6h11a3 3 0 0 1 0 6H4z" />
      <path d="M18 9h3" />
      <path d="M7 12l-1 8h4l1-8" />
    </>
  ),
  wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5l-5.6 5.6a1.8 1.8 0 0 0 2.5 2.5l5.6-5.6a4 4 0 0 0 5-5.4l-2.5 2.5-2.2-.4-.4-2.2z" />,
  screw: (
    <>
      <path d="M7 4h10l-2 4H9z" />
      <path d="M10 8v9l2 3 2-3V8" />
      <path d="m10 11 4-1M10 14l4-1" />
    </>
  ),
  roller: (
    <>
      <rect x="3" y="3" width="15" height="6" rx="1.5" />
      <path d="M18 6h2.5v5H11v3" />
      <rect x="9.5" y="14" width="3" height="7" rx="1" />
    </>
  ),
  tap: (
    <>
      <path d="M4 10h9a4 4 0 0 1 4 4v1" />
      <path d="M4 7v6" />
      <path d="M9 10V6M6 6h6" />
      <path d="M17 18.5c0 1.1-.9 2-2 2s-2-.9-2-2c0-1.2 2-3.5 2-3.5s2 2.3 2 3.5z" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  leaf: (
    <>
      <path d="M5 19C5 10 11 5 20 4c0 9-5 15-13 15z" />
      <path d="M5 19 13 11" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
    </>
  ),
  check: <path d="m5 12 5 5 9-10" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  filter: <path d="M4 5h16l-6 7.5V19l-4 1v-7.5z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8.4 7 10 4-1.6 7-5.5 7-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 18a8 8 0 1 1 16 0" />
      <path d="m12 18 4-6" />
    </>
  ),
}

export default function Icon({ name, size = 24, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  )
}
