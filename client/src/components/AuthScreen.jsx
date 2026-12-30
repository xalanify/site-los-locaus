import { useState, useEffect, useRef } from 'react'
import { motion } from '../lib/motion-lite'
import {
  LogIn,
  UserPlus,
  Loader2,
  MailCheck,
  KeyRound,
  Eye,
  EyeOff,
  X,
  Info,
} from 'lucide-react'
import AvatarImg from './AvatarImg'
import { Field } from './ui/Field'
import {
  guardarUltimoUser,
  inferirUltimoUserId,
  lerUltimoUser,
} from '../lib/auth'

/* ============================================================
   Ecrã de entrada obrigatório — para entrar no site é preciso
   conta (nome, email e palavra-passe).

   "Esqueci a pass" NÃO envia email: regista um pedido que o admin
   vê no painel. Quando o admin liga o "modo recuperação", ao entrar
   no site aparece sempre o ecrã de criar nova palavra-passe
   (forceReset).
   ============================================================ */

export default function AuthScreen({ onAuthed, forceReset = false, forceUsername = '' }) {
  const [mode, setMode] = useState(forceReset ? 'reset' : 'login') // login | register | forgot | reset
  const [username, setUsername] = useState(forceUsername)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [verPass, setVerPass] = useState(false)
  const [verReset, setVerReset] = useState(false)
  const [verConfirm, setVerConfirm] = useState(false)
  const [errosCampo, setErrosCampo] = useState({ username: '', email: '', password: '', confirm: '' })
  const limparErroCampo = (campo) =>
    setErrosCampo((e) => (e[campo] ? { ...e, [campo]: '' } : e))

  // Estado do pedido de recuperação
  const [sentInfo, setSentInfo] = useState(null) // { ok: true }

  const [showExists, setShowExists] = useState(false)
  const existsTimer = useRef(null)
  const passRef = useRef(null)
  const pairTimer = useRef(null)
  const [ultimo, setUltimo] = useState(() => lerUltimoUser())
  const [floatFechado, setFloatFechado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [pairing, setPairing] = useState(null)

  useEffect(
    () => () => {
      if (pairTimer.current) clearInterval(pairTimer.current)
    },
    [],
  )

  // Descobre o último utilizador deste dispositivo. Primeiro pela chave
  // própria; se não existir, tenta as chaves antigas por conta.
  useEffect(() => {
    if (forceReset) return undefined
    let vivo = true
    const local = lerUltimoUser()
    if (local?.username) {
      setUltimo(local)
      return undefined
    }
    const id = inferirUltimoUserId()
    if (!id) return undefined
    fetch(`/api/users/mini/${id}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (vivo && d?.username) {
          setUltimo(d)
          guardarUltimoUser(d)
        }
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [forceReset])

  const cancelarPairing = () => {
    if (pairTimer.current) {
      clearInterval(pairTimer.current)
      pairTimer.current = null
    }
    setPairing(null)
    setMode('login')
    if (ultimo?.username) setUsername(ultimo.username)
    setAviso(
      'A autorização pelo telemóvel não foi concluída. Escreve a palavra-passe uma vez neste dispositivo.',
    )
    setTimeout(() => passRef.current?.focus(), 60)
  }

  const comecarPolling = (code) => {
    if (pairTimer.current) clearInterval(pairTimer.current)
    const inicio = Date.now()
    pairTimer.current = setInterval(async () => {
      if (Date.now() - inicio > 5 * 60 * 1000) {
        if (pairTimer.current) clearInterval(pairTimer.current)
        pairTimer.current = null
        setPairing(null)
        setAviso(
          'A autorização pelo telemóvel expirou. Escreve a palavra-passe uma vez neste dispositivo.',
        )
        setMode('login')
        if (ultimo?.username) setUsername(ultimo.username)
        return
      }
      try {
        const r = await fetch(`/api/users/pair/status/${code}`, { cache: 'no-store' })
        const d = await r.json().catch(() => null)
        if (r.ok && d?.status === 'aprovado' && d?.token && d?.user) {
          if (pairTimer.current) clearInterval(pairTimer.current)
          pairTimer.current = null
          setPairing(null)
          if (onAuthed) onAuthed(d)
          return
        }
        if (r.status === 404 || r.status === 410) {
          if (pairTimer.current) clearInterval(pairTimer.current)
          pairTimer.current = null
          setPairing(null)
          setAviso(
            'A autorização pelo telemóvel expirou. Escreve a palavra-passe uma vez neste dispositivo.',
          )
          setMode('login')
          if (ultimo?.username) setUsername(ultimo.username)
        }
      } catch {
        /* tenta no próximo ciclo */
      }
    }, 2000)
  }

  const entrarComo = async () => {
    if (!ultimo?.username || busy || pairing) return
    setBusy(true)
    setError('')
    setAviso('')
    try {
      const r = await fetch('/api/users/device-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      if (r.ok) {
        const d = await r.json().catch(() => null)
        if (d?.token && d?.user) {
          setBusy(false)
          if (onAuthed) onAuthed(d)
          return
        }
      }
    } catch {
      /* segue para autorização/palavra-passe */
    }

    // Sem cookie de dispositivo: pede autorização ao telemóvel da conta.
    let mensagemFallback =
      'Este dispositivo ainda não está reconhecido para entrar automaticamente. Escreve a palavra-passe uma vez; depois fica reconhecido.'
    if (ultimo.id) {
      try {
        const r = await fetch('/api/users/pair/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: ultimo.id }),
        })
        const d = await r.json().catch(() => null)
        if (r.ok && d?.code) {
          setPairing({
            code: d.code,
            msg: 'Pedido enviado para o telemóvel desta conta. Toca na notificação para autorizar este computador.',
          })
          comecarPolling(d.code)
          setBusy(false)
          return
        }
        if (d?.motivo === 'sem_push') {
          mensagemFallback =
            'Este dispositivo ainda não está reconhecido e a conta não tem telemóvel/PWA com notificações ativas para autorizar. Entra com a palavra-passe uma vez.'
        } else if (d?.error) {
          mensagemFallback = d.error
        }
      } catch {
        /* fallback palavra-passe */
      }
    }

    setMode('login')
    setUsername(ultimo.username)
    setAviso(mensagemFallback)
    setTimeout(() => passRef.current?.focus(), 60)
    setBusy(false)
  }

  // Só mostra "Esqueci a pass" se o nome escrito existir na BD.
  // Se a conta estiver em modo recuperação, salta logo ao ecrã de nova pass.
  useEffect(() => {
    if (mode !== 'login') return
    const u = username.trim()
    if (u.length < 3) {
      setShowExists(false)
      return
    }
    if (existsTimer.current) clearTimeout(existsTimer.current)
    existsTimer.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/users/exists?username=${encodeURIComponent(u)}`)
        const d = await r.json()
        setShowExists(!!d.exists)
        if (d.exists && d.recovery) setMode('reset')
      } catch {
        setShowExists(false)
      }
    }, 400)
    return () => {
      if (existsTimer.current) clearTimeout(existsTimer.current)
    }
  }, [username, mode])

  const switchMode = (m) => {
    if (forceReset && m !== 'reset') return
    if (m !== 'login' && pairTimer.current) {
      clearInterval(pairTimer.current)
      pairTimer.current = null
      setPairing(null)
    }
    setMode(m)
    setError('')
    setErrosCampo({ username: '', email: '', password: '', confirm: '' })
    setSentInfo(null)
    if (m !== 'reset') {
      setPassword('')
      setConfirm('')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (mode === 'forgot' || mode === 'reset') return
    const u = username.trim()
    const emailLimpo = email.trim()
    const novos = {
      username: !u
        ? 'Escreve o teu nome de utilizador.'
        : mode === 'register' && (u.length < 3 || u.length > 20)
          ? 'O nome precisa de 3 a 20 caracteres.'
          : '',
      email:
        mode === 'register'
          ? !emailLimpo
            ? 'Escreve o teu email.'
            : !/^\S+@\S+\.\S+$/.test(emailLimpo)
              ? 'Escreve um email válido (ex.: nome@dominio.com).'
              : ''
          : '',
      password: !password
        ? 'Escreve a tua palavra-passe.'
        : mode === 'register' && password.length < 6
          ? 'A palavra-passe precisa de pelo menos 6 caracteres.'
          : '',
      confirm: '',
    }
    setErrosCampo(novos)
    if (novos.username || novos.email || novos.password) return
    setBusy(true)
    setError('')
    try {
      const payload = { username: username.trim(), password }
      if (mode === 'register') payload.email = email.trim()

      const res = await fetch(`/api/users/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
      setEmail('')
      if (onAuthed) onAuthed(data)
    } catch {
      setError('Sem ligação ao servidor.')
    } finally {
      setBusy(false)
    }
  }

  // Cria a nova palavra-passe (modo de recuperação ligado pelo admin)
  const submitReset = async (e) => {
    e.preventDefault()
    if (busy) return
    const u = username.trim()
    const novos = {
      username: !u ? 'Escreve o teu nome de utilizador.' : '',
      email: '',
      password:
        password.length < 6
          ? 'A nova palavra-passe precisa de pelo menos 6 caracteres.'
          : '',
      confirm:
        !confirm
          ? 'Repete a nova palavra-passe.'
          : password !== confirm
            ? 'As palavras-passe não coincidem.'
            : '',
    }
    setErrosCampo(novos)
    if (novos.username || novos.password || novos.confirm) return

    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/users/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, new_password: password }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(d.error || 'Não foi possível criar a nova palavra-passe.')
        return
      }
      setPassword('')
      setConfirm('')
      if (onAuthed) onAuthed(d)
    } catch {
      setError('Sem ligação ao servidor.')
    } finally {
      setBusy(false)
    }
  }

  // Regista o pedido "esqueci a pass" para o admin ver no painel
  const sendRecovery = async () => {
    const u = username.trim()
    if (!u) {
      setErrosCampo({ username: 'Escreve o teu nome de utilizador.', email: '', password: '', confirm: '' })
      return
    }
    setErrosCampo({ username: '', email: '', password: '', confirm: '' })
    setBusy(true)
    setError('')
    setSentInfo(null)
    try {
      const r = await fetch('/api/users/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d.ok) {
        setError(d.error || 'Não foi possível registar o pedido.')
        return
      }
      setSentInfo({ ok: true, dev: Boolean(d.dev) })
    } catch {
      setError('Sem ligação ao servidor.')
    } finally {
      setBusy(false)
    }
  }

  const inputCls =
    'w-full rounded-xl bg-white/10 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:bg-white/15 focus:ring-2 focus:ring-zinc-500/40'

  const tabCls = () => 'auth-tab'

  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'

  const subtitle = isForgot
    ? 'Recuperar palavra-passe'
    : isReset
      ? 'Criar nova palavra-passe'
      : 'Conta para entrar'

  return (
    <main className="auth-screen fixed inset-0 z-[70] overflow-y-auto px-4 py-8">
      <div
        className="auth-fundo"
        style={{ backgroundImage: "url('/loading.webp')" }}
        aria-hidden="true"
      />
      <div className="auth-veu" aria-hidden="true" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto flex min-h-full w-full max-w-md flex-col justify-center"
      >
        {ultimo && mode === 'login' && !floatFechado && (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-[#c9a86a]/30 bg-[#14110c]/92 p-3 shadow-2xl backdrop-blur-xl">
            <AvatarImg
              src={ultimo.avatar_url}
              name={ultimo.username}
              className="h-10 w-10"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#e4cf9f]">
                Entrar como
              </p>
              <p className="truncate text-sm font-bold text-white">@{ultimo.username}</p>
            </div>
            <button
              type="button"
              onClick={entrarComo}
              disabled={busy}
              className="rounded-full border border-[#c9a86a]/35 bg-[#c9a86a]/15 px-3 py-1.5 text-[11px] font-bold text-[#ffe9b8]"
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setFloatFechado(true)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-zinc-400 hover:bg-white/10"
              aria-label="Fechar sugestão"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Marca */}
        <div className="mb-6 text-center">
          <span className="auth-brand-logo mx-auto mb-4 block">
            <img src="/logo-mark.png?v=1" alt="" width="72" height="72" />
          </span>
          <h1 className="auth-brand">
            locaus<span>.</span>
          </h1>
          <p className="auth-brand-sub">Clips · previsões · comunidade</p>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.3em] text-white/45">
            {subtitle}
          </p>
        </div>

        <div className="auth-card rounded-3xl border border-white/12 bg-[#101012]/85 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
          {/* ------------- "Esqueci a pass" (pedido ao admin) ------------- */}
          {isForgot ? (
            sentInfo ? (
              <div className="space-y-4 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-500/15 ring-1 ring-zinc-500/30">
                  <MailCheck className="h-6 w-6 text-zinc-400" />
                </span>
                <p className="text-sm leading-relaxed text-gray-300">
                  Enviámos um <b className="text-white">email de recuperação</b> para a conta
                  <br />
                  <b className="text-white">{username.trim()}</b>.
                  <br />
                  <br />
                  Abre o link no email (válido 1 hora) para definir uma nova
                  palavra-passe. Se não vires o email, verifica o spam.
                </p>
                {sentInfo && sentInfo.dev && (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-300">
                    (Modo local: o link foi impresso na consola do servidor.)
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full rounded-xl bg-white/10 py-2.5 text-sm font-bold text-gray-300 transition-colors hover:bg-white/15 hover:text-white"
                >
                  Voltar a entrar
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  sendRecovery()
                }}
                className="space-y-3"
              >
                <p className="text-xs leading-relaxed text-gray-400">
                  Escreve o teu nome — enviamos um link de recuperação para o email associado à conta.
                </p>
                <Field
                  id="forgot-username"
                  label="Nome de utilizador"
                  required
                  help="O nome da conta que queres recuperar."
                  error={errosCampo.username}
                >
                  <input
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      limparErroCampo('username')
                    }}
                    placeholder="O teu nome"
                    maxLength={20}
                    autoComplete="username"
                  />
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
                  {busy ? <Loader2 className="h-4 w-4 " aria-hidden="true" /> : 'Pedir recuperação'}
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full py-1 text-xs font-semibold text-gray-400 transition-colors hover:text-white"
                >
                  Voltar
                </button>
              </form>
            )
          ) : isReset ? (
            /* ------------- Nova palavra-passe (modo recuperação) ------------- */
            <form onSubmit={submitReset} className="space-y-3">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-500/15 ring-1 ring-zinc-500/30">
                <KeyRound className="h-6 w-6 text-zinc-400" />
              </span>
              <p className="text-center text-xs leading-relaxed text-gray-400">
                A recuperação foi aprovada pelo admin — cria já a tua nova palavra-passe.
              </p>

              <Field
                id="reset-username"
                label="Nome de utilizador"
                required
                help={forceReset ? 'Conta em recuperação — o nome não pode ser alterado.' : 'Confirma o nome da conta.'}
                error={errosCampo.username}
              >
                <input
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    limparErroCampo('username')
                  }}
                  placeholder="O teu nome"
                  maxLength={20}
                  autoComplete="username"
                  readOnly={forceReset}
                  aria-readonly={forceReset}
                  style={forceReset ? { opacity: 0.75 } : undefined}
                />
              </Field>

              <Field
                id="reset-password"
                label="Nova palavra-passe"
                required
                help="Mínimo 6 caracteres."
                error={errosCampo.password}
              >
                <div className="st-password-wrap">
                  <input
                    type={verReset ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      limparErroCampo('password')
                    }}
                    placeholder="Nova palavra-passe"
                    maxLength={100}
                    autoComplete="new-password"
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setVerReset((v) => !v)}
                    className="st-password-toggle"
                    aria-label={verReset ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                    aria-pressed={verReset}
                  >
                    {verReset ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </Field>

              <Field
                id="reset-confirm"
                label="Confirmar nova palavra-passe"
                required
                help="Repete exatamente a mesma palavra-passe."
                error={errosCampo.confirm}
              >
                <div className="st-password-wrap">
                  <input
                    type={verConfirm ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value)
                      limparErroCampo('confirm')
                    }}
                    placeholder="Repete a nova palavra-passe"
                    maxLength={100}
                    autoComplete="new-password"
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setVerConfirm((v) => !v)}
                    className="st-password-toggle"
                    aria-label={verConfirm ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                    aria-pressed={verConfirm}
                  >
                    {verConfirm ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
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
                {busy ? <Loader2 className="h-4 w-4 " aria-hidden="true" /> : 'Criar nova palavra-passe'}
              </button>

              {!forceReset && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full py-1 text-xs font-semibold text-gray-400 transition-colors hover:text-white"
                >
                  Voltar
                </button>
              )}
            </form>
          ) : (
            <>
              {/* Entrar / Criar conta */}
              <div className="auth-tabs mb-5" role="tablist" aria-label="Entrar ou criar conta">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  data-active={mode === 'login'}
                  className={tabCls(mode === 'login')}
                >
                  <LogIn className="h-4 w-4" /> Entrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  data-active={mode === 'register'}
                  className={tabCls(mode === 'register')}
                >
                  <UserPlus className="h-4 w-4" /> Criar conta
                </button>
              </div>

              <form onSubmit={submit} className="space-y-4" noValidate>
                <Field
                  id="auth-username"
                  label="Nome de utilizador"
                  required
                  help={mode === 'register' ? 'Entre 3 e 20 caracteres.' : 'O nome da tua conta Locaus.'}
                  error={errosCampo.username}
                >
                  <input
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      limparErroCampo('username')
                    }}
                    placeholder="Ex.: xalana"
                    maxLength={20}
                    autoComplete="username"
                  />
                </Field>

                {mode === 'register' && (
                  <Field
                    id="auth-email"
                    label="Email"
                    required
                    help="Serve para recuperares a palavra-passe se a esqueceres."
                    error={errosCampo.email}
                  >
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        limparErroCampo('email')
                      }}
                      placeholder="nome@dominio.com"
                      maxLength={254}
                      autoComplete="email"
                    />
                  </Field>
                )}

                <Field
                  id="auth-password"
                  label="Palavra-passe"
                  required
                  help={mode === 'register' ? 'Mínimo 6 caracteres.' : 'A tua palavra-passe.'}
                  error={errosCampo.password}
                >
                  <div className="st-password-wrap">
                    <input
                      ref={passRef}
                      type={verPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        limparErroCampo('password')
                      }}
                      placeholder={mode === 'login' ? 'A tua palavra-passe' : 'Mínimo 6 caracteres'}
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

                {/* Link "Esqueci a pass" — só aparece se o nome existir */}
                {mode === 'login' && showExists && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setSentInfo(null)
                      setMode('forgot')
                    }}
                    className="mx-auto block min-h-[36px] text-center text-xs font-semibold text-zinc-300 underline underline-offset-4 hover:text-white"
                  >
                    Esqueci a pass
                  </button>
                )}

                {aviso && (
                  <p className="flex items-start gap-2 rounded-lg border border-[#c9a86a]/25 bg-[#c9a86a]/[0.08] px-3 py-2 text-xs font-semibold leading-relaxed text-[#e4cf9f]" role="status">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{aviso}</span>
                  </p>
                )}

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
                    <Loader2 className="h-4 w-4 " />
                  ) : mode === 'login' ? (
                    <>
                      <LogIn className="h-4 w-4" /> Entrar
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" /> Criar conta
                    </>
                  )}
                </button>

                {mode === 'login' && ultimo && (
                  <button
                    type="button"
                    onClick={entrarComo}
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.08]"
                  >
                    <AvatarImg
                      src={ultimo.avatar_url}
                      name={ultimo.username}
                      className="h-6 w-6"
                    />
                    Entrar como @{ultimo.username}
                  </button>
                )}

                {pairing && (
                  <div className="rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/[0.08] px-3 py-3 text-center">
                    <p className="flex items-center justify-center gap-2 text-xs font-bold text-[#ffe9b8]">
                      <Loader2 className="h-4 w-4 " />
                      A aguardar autorização…
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                      {pairing.msg}
                    </p>
                    <button
                      type="button"
                      onClick={cancelarPairing}
                      className="mt-2 text-[11px] font-semibold text-zinc-400 underline hover:text-white"
                    >
                      Usar palavra-passe
                    </button>
                  </div>
                )}
              </form>

              <p className="mt-4 text-center text-xs leading-relaxed text-gray-500">
                {mode === 'login'
                  ? 'Entra com o teu nome e a tua palavra-passe.'
                  : 'Nome, email e uma palavra-passe — o email serve para recuperar a pass.'}
              </p>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
          em beta · conta pessoal
        </p>
      </motion.div>
    </main>
  )
}
