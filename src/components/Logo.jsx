export default function Logo() {
  return (
    <span className="logo">
      <svg className="logo__mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
        <path d="M16 3.5 26.8 9.75v12.5L16 28.5 5.2 22.25V9.75z" fill="currentColor" />
        <circle cx="16" cy="16" r="4.5" fill="var(--color-surface)" />
      </svg>
      <span className="logo__text">
        Tuerca <span className="logo__amp">&amp;</span> Taller
      </span>
    </span>
  )
}
