import { createPortal } from 'react-dom'

/* ============================================================
   Moldura comum das páginas
   ------------------------------------------------------------
   O fundo de perfil é enviado para o <body> (portal) para
   cobrir o ecrã inteiro e passar por trás da navbar.
   ============================================================ */
export default function PageShell({
  children,
  className = '',
  narrow = false,
  background,
}) {
  return (
    <section className={`page-shell ${className}`}>
      {background &&
        createPortal(
          <div className="perfil-fundo" style={background} aria-hidden="true" />,
          document.body,
        )}
      <div
        className={`page-container ${narrow ? 'max-w-3xl' : ''} ${
          background ? 'relative z-10' : ''
        }`}
      >
        {children}
      </div>
    </section>
  )
}
