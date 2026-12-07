import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle, Monitor } from 'lucide-react'

/* ============================================================
   Autorizar um computador a entrar no Locaus
   URL: /aprovar/<token>  (abre a partir da notificação push)
   Aprova automaticamente ao abrir; o PC entra sozinho depois.
   ============================================================ */
export default function AprovarPage({ token }) {
  const navigate = useNavigate()
  const [estado, setEstado] = useState('a_processar') // a_processar | ok | erro
  const [erro, setErro] = useState('')

  useEffect(() => {
    let vivo = true
    const aprovar = async () => {
      if (!token) {
        setErro('Link inválido.')
        setEstado('erro')
        return
      }
      try {
        const r = await fetch('/api/users/pair/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
        const d = await r.json().catch(() => null)
        if (!vivo) return
        if (r.ok && d?.ok) {
          setEstado('ok')
          return
        }
        setErro((d && d.error) || 'Este pedido já expirou ou já foi usado.')
        setEstado('erro')
      } catch {
        if (!vivo) return
        setErro('Sem ligação ao servidor. Tenta outra vez.')
        setEstado('erro')
      }
    }
    aprovar()
    return () => {
      vivo = false
    }
  }, [token])

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black px-4 py-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c9a86a]/10 blur-[110px]" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-sm"
      >
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c9a86a]/15 ring-1 ring-[#c9a86a]/30">
            <Monitor className="h-6 w-6 text-[#e4cf9f]" />
          </span>
          <h1 className="gradient-text font-display text-2xl font-black uppercase tracking-wide">
            Locaus
          </h1>
          <p className="mt-1.5 text-[11px] uppercase tracking-[0.3em] text-gray-500">
            Autorizar computador
          </p>
        </div>

        <div className="glass rounded-2xl p-6 text-center">
          {estado === 'a_processar' && (
            <div className="space-y-3 py-2">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#e4cf9f]" />
              <p className="text-sm font-bold text-zinc-200">A autorizar o computador…</p>
              <p className="text-xs text-gray-400">Só demora um instante.</p>
            </div>
          )}

          {estado === 'ok' && (
            <div className="space-y-3 py-2">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
              <p className="text-sm font-bold text-emerald-300">Computador autorizado</p>
              <p className="text-xs leading-relaxed text-gray-400">
                Já podes voltar ao computador. O Locaus vai entrar automaticamente, sem pedir
                palavra-passe.
              </p>
              <button
                onClick={() => navigate('/')}
                className="ui-btn ui-btn-primary ui-btn-lg mt-1 w-full"
              >
                Abrir o Locaus
              </button>
            </div>
          )}

          {estado === 'erro' && (
            <div className="space-y-3 py-2">
              <AlertCircle className="mx-auto h-9 w-9 text-red-400" />
              <p className="text-sm font-bold text-red-300">Não foi possível autorizar</p>
              <p className="text-xs leading-relaxed text-gray-400">{erro}</p>
              <p className="text-xs leading-relaxed text-gray-500">
                Volta ao computador e clica outra vez em “Entrar como”.
              </p>
              <button
                onClick={() => navigate('/')}
                className="ui-btn ui-btn-primary ui-btn-lg mt-1 w-full"
              >
                Voltar ao Locaus
              </button>
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-gray-600">
            <ShieldCheck className="h-3 w-3" /> Pedido seguro
          </div>
        </div>
      </motion.div>
    </div>
  )
}
