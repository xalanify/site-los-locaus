import { useMemo, useState } from 'react'
import { LogIn, UserPlus, Loader2, User, Eye, EyeOff } from 'lucide-react'
import Modal from './ui/Modal'
import { Field } from './ui/Field'

/* Entrar ou criar conta de utilizador (para clips) */
export default function AuthModal({ isOpen, onClose, onAuthed }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [tentou, setTentou] = useState(false)
  const [busy, setBusy] = useState(false)
  const [verPass, setVerPass] = useState(false)

  const erros = useMemo(() => {
    const u = username.trim()
    return {
      username: !u
        ? 'Escreve o teu nome de utilizador.'
        : mode === 'register' && (u.length < 3 || u.length > 20)
          ? 'O nome precisa de 3 a 20 caracteres.'
          : '',
      password: !password
        ? 'Escreve a tua palavra-passe.'
        : mode === 'register' && password.length < 6
          ? 'A palavra-passe precisa de pelo menos 6 caracteres.'
          : '',
    }
  }, [username, password, mode])

  const switchMode = (m) => {
    setMode(m)
    setError('')
    setTentou(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setTentou(true)
    if (erros.username || erros.password) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/users/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      let data = null
      try {
        data = await res.json()
      } catch {
        /* resposta inválida */
      }
      if (!res.ok) {
        setError((data && data.error) || 'Erro. Tenta outra vez.')
        return
      }
      setUsername('')
      setPassword('')
      setTentou(false)
      if (onAuthed) onAuthed(data)
    } catch {
      setError('Sem ligação ao servidor.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      labelledBy="auth-modal-titulo"
      className="auth-modal-box"
    >
      <div className="mb-5 pr-10">
        <h2 id="auth-modal-titulo" className="flex items-center gap-2 text-xl font-black text-white">
          <User className="h-5 w-5 text-zinc-400" aria-hidden="true" />
          {mode === 'login' ? 'Entrar' : 'Criar conta'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-400">
          {mode === 'login'
            ? 'Entra para publicar clips, gostar e comentar.'
            : 'Cria uma conta rápida para participar na comunidade.'}
        </p>
      </div>

      <div className="auth-tabs mb-5 flex rounded-full bg-white/10 p-1" role="tablist" aria-label="Entrar ou criar conta">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => switchMode('login')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold transition-colors ${
            mode === 'login' ? 'bg-zinc-500 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" /> Entrar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold transition-colors ${
            mode === 'register' ? 'bg-zinc-500 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" /> Criar conta
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="auth-modal-username"
          label="Nome de utilizador"
          required
          help="Entre 3 e 20 caracteres. É este o nome que aparece nos clips."
          error={tentou ? erros.username : ''}
        >
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ex.: xalana"
            maxLength={20}
            autoComplete="username"
          />
        </Field>

        <Field
          id="auth-modal-password"
          label="Palavra-passe"
          required
          help={mode === 'register' ? 'Mínimo 6 caracteres. Guarda-a para voltares a entrar.' : 'A palavra-passe da tua conta.'}
          error={tentou ? erros.password : ''}
        >
          <div className="st-password-wrap">
            <input
              type={verPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'A tua palavra-passe'}
              maxLength={100}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setVerPass((v) => !v)}
              className="st-password-toggle"
              aria-label={verPass ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
              aria-pressed={verPass}
            >
              {verPass ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </Field>

        {error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="ui-btn ui-btn-primary ui-btn-lg w-full"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 " aria-hidden="true" />
          ) : mode === 'login' ? (
            'Entrar'
          ) : (
            'Criar conta'
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-xs leading-relaxed text-gray-500">
        Com conta podes publicar clips, gostar, comentar e guardar.
      </p>
    </Modal>
  )
}
