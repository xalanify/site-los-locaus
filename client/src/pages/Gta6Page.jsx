import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Gta6Tutorial from '../components/Gta6Tutorial'

const STATUS = 'A versão está na parte final. Está em otimizações.'

export default function Gta6Page() {
  useEffect(() => {
    document.body.classList.add('gta6-fundo')
    return () => document.body.classList.remove('gta6-fundo')
  }, [])

  return (
    <>
      {createPortal(<div className="g6t-fixed-bg" aria-hidden="true" />, document.body)}

      <section className="g6t-page g6m-page tut-page t-liberdade">
        <div className="g6t-noise" aria-hidden="true" />

        <div className="g6m-shell tut-shell">
          <Link to="/" className="g6m-back">
            ← voltar
          </Link>

          <div className="g6m-status">
            <p className="g6m-line">{STATUS}</p>
          </div>

          <Gta6Tutorial tema="liberdade" />
        </div>
      </section>
    </>
  )
}
