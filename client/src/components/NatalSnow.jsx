/* ============================================================
   NEVE GLOBAL — flocos suaves a cair e a desaparecer.
   Puramente CSS (transform/opacity): não usa JS por frame,
   não bloqueia cliques e é leve em PC e telemóvel.
   ============================================================ */
export default function NatalSnow() {
  return (
    <div className="natal-neve" aria-hidden="true">
      <div className="natal-neve-camada natal-neve-camada--fina">
        <span />
        <span />
      </div>
      <div className="natal-neve-camada natal-neve-camada--grossa">
        <span />
        <span />
      </div>
    </div>
  )
}
