import { useState } from 'react'
import { motion } from '../lib/motion-lite'
import { X, Lock, Key, LogIn } from 'lucide-react'
import { Field } from './ui/Field'

export default function AdminLogin({ onLogin, onClose }) {
  const [password, setPassword] = useState('')
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tentou, setTentou] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setTentou(true)
    if (!password || !key.trim()) {
      setError('')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, key })
      })

      const data = await res.json()

      if (res.ok) {
        onLogin(data.token)
      } else {
        setError(data.error || 'Erro ao fazer login')
      }
    } catch (error) {
      setError('Erro de conexão')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0b]/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass rounded-2xl p-8 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Login Admin</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Fechar login de administrador"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field
            id="admin-login-password"
            label="Palavra-passe de administrador"
            required
            help="A palavra-passe da conta admin."
            error={tentou && !password ? 'Escreve a palavra-passe de administrador.' : ''}
          >
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="A tua palavra-passe"
                autoComplete="current-password"
                style={{ paddingLeft: 40 }}
              />
            </div>
          </Field>

          <Field
            id="admin-login-key"
            label="Chave de acesso"
            required
            help="Chave secreta do painel de administração."
            error={tentou && !key.trim() ? 'Escreve a chave de acesso.' : ''}
          >
            <div className="relative">
              <Key className="absolute left-3 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="text"
                value={key}
                onChange={(e) => {
                  setKey(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Chave secreta"
                autoComplete="off"
                style={{ paddingLeft: 40 }}
              />
            </div>
          </Field>

          {error && (
            <p className="st-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ui-btn ui-btn-primary w-full justify-center"
          >
            {loading ? (
              <div className="rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Entrar
              </>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
  )
}
