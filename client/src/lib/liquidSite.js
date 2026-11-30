/* ============================================================
   SITE — fundo de espaço estelado + gotas ao clicar + reveal
   ------------------------------------------------------------
   Tudo em JavaScript (rAF / Web Animations API), por isso as
   animações funcionam mesmo com transições CSS desligadas.
   Sem lente, sem bola, sem efeitos de hover no rato.
   ============================================================ */

let iniciado = false

export function initLiquidSite() {
  if (typeof window === 'undefined' || iniciado) return
  iniciado = true

  const small = window.matchMedia?.('(max-width: 760px)')?.matches ?? false

  /* ---------- fundo estelado ---------- */
  const canvas = document.createElement('canvas')
  canvas.className = 'liquid-bg'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const escala = small ? 0.7 : 0.85
  let W = 0
  let H = 0
  let stars = []

  const criarEstrelas = () => {
    const n = small ? 90 : 170
    stars = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 0.75 + 0.22,
      a: Math.random() * 0.45 + 0.18,
      p: Math.random() * Math.PI * 2,
      s: Math.random() * 0.0007 + 0.00012,
      d: Math.random() * 0.00002 + 0.000004,
    }))
  }

  const redimensionar = () => {
    W = window.innerWidth
    H = window.innerHeight
    canvas.width = Math.max(2, Math.round(W * escala))
    canvas.height = Math.max(2, Math.round(H * escala))
  }
  redimensionar()
  criarEstrelas()
  window.addEventListener('resize', () => {
    redimensionar()
    criarEstrelas()
  })

  let ultimo = 0
  const desenhar = (now) => {
    if (document.hidden) return
    if (document.body.classList.contains('menu-aberto')) return
    if (now - ultimo < 40) return
    ultimo = now
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#05060a'
    ctx.fillRect(0, 0, w, h)

    /* brilho champanhe no topo (estilo app) */
    const ng = ctx.createRadialGradient(
      w * 0.5,
      0,
      0,
      w * 0.5,
      h * 0.18,
      Math.min(w, h) * 1.05,
    )
    ng.addColorStop(0, 'rgba(201, 168, 106, 0.15)')
    ng.addColorStop(0.45, 'rgba(120, 98, 64, 0.06)')
    ng.addColorStop(1, 'rgba(5, 6, 10, 0)')
    ctx.fillStyle = ng
    ctx.fillRect(0, 0, w, h)

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      s.y += s.d * (small ? 0.6 : 1)
      if (s.y > 1.02) s.y = -0.02
      const brilho = 0.55 + 0.45 * Math.sin(now * s.s + s.p)
      ctx.fillStyle = `rgba(255, 249, 238, ${(s.a * brilho).toFixed(3)})`
      const x = s.x * w
      const y = s.y * h
      const r = s.r * (w / Math.max(1, W)) * 1.2
      ctx.beginPath()
      ctx.arc(x, y, Math.max(0.25, r), 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const loop = (now) => {
    requestAnimationFrame(loop)
    desenhar(now)
  }
  requestAnimationFrame(loop)

  /* ---------- gotas ao clicar ---------- */
  const gota = (x, y) => {
    const drop = document.createElement('span')
    drop.className = 'liquid-drop'
    drop.style.left = `${x}px`
    drop.style.top = `${y}px`
    document.body.appendChild(drop)
    drop
      .animate(
        [
          { transform: 'translate(-50%,-50%) scale(.25)', opacity: 0.85 },
          { transform: 'translate(-50%,-50%) scale(4.6)', opacity: 0 },
        ],
        { duration: 680, easing: 'cubic-bezier(.16,1,.3,1)' },
      )
      .addEventListener('finish', () => drop.remove())

    const ring = document.createElement('span')
    ring.className = 'liquid-ring'
    ring.style.left = `${x}px`
    ring.style.top = `${y}px`
    document.body.appendChild(ring)
    ring
      .animate(
        [
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.55 },
          { transform: 'translate(-50%,-50%) scale(3)', opacity: 0 },
        ],
        { duration: 820, easing: 'cubic-bezier(.16,1,.3,1)' },
      )
      .addEventListener('finish', () => ring.remove())
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button && e.button !== 0) return
      gota(e.clientX, e.clientY)
    },
    { passive: true },
  )

  /* ---------- revelar ao entrar no ecrã ---------- */
  const REVEAL_SEL = 'main .page-head, main .home-dash > *, main .ui-card, main .glass'
  let io = null
  const revelar = () => {
    /* o perfil fica como estava: sem reveal */
    if (document.body.classList.contains('profile-bg')) return
    if (!io) {
      io = new IntersectionObserver(
        (entradas) => {
          entradas.forEach((en) => {
            if (!en.isIntersecting) return
            const el = en.target
            io.unobserve(el)
            if (el.dataset.revealed) return
            el.dataset.revealed = '1'
            el.animate(
              [
                { opacity: 0, transform: 'translateY(18px) scale(.99)' },
                { opacity: 1, transform: 'none' },
              ],
              {
                duration: 620,
                delay: Math.min(220, (Number(el.dataset.revealIndex) || 0) * 38),
                easing: 'cubic-bezier(.16,1,.3,1)',
                fill: 'both',
              },
            )
          })
        },
        { threshold: 0.07, rootMargin: '0px 0px -4% 0px' },
      )
    }
    const els = [...document.querySelectorAll(REVEAL_SEL)].filter(
      (el) =>
        !el.dataset.revealed &&
        !el.closest('.mapa, .auth-screen, .liquid-chat, .mercado-modal'),
    )
    els.slice(0, 32).forEach((el, i) => {
      el.dataset.revealIndex = String(i)
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight * 0.96) {
        el.dataset.revealed = '1'
        el.animate(
          [
            { opacity: 0, transform: 'translateY(18px) scale(.99)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 620,
            delay: Math.min(220, i * 38),
            easing: 'cubic-bezier(.16,1,.3,1)',
            fill: 'both',
          },
        )
      } else {
        el.style.opacity = '0'
        io.observe(el)
      }
    })
  }
  window.__locausReveal = revelar
  revelar()
  window.addEventListener('locaus:route', () => {
    setTimeout(revelar, 60)
    setTimeout(revelar, 550)
  })
  setTimeout(revelar, 600)

  let revTimer = 0
  const mo = new MutationObserver(() => {
    if (revTimer) return
    revTimer = window.setTimeout(() => {
      revTimer = 0
      revelar()
    }, 260)
  })
  mo.observe(document.getElementById('root') || document.body, {
    childList: true,
    subtree: true,
  })
}
