// Sessão da conta de utilizador (clips)
export const userToken = () => localStorage.getItem('userToken') || ''

export const authHeaders = () => {
  const t = userToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

/* O elemento <video> não envia cabeçalhos; os clips privados usam
   /api/clips/:id/stream e recebem o token pela query. */
export const clipVideoUrl = (url) => {
  const u = String(url || '')
  if (!u || !/\/api\/clips\/\d+\/stream(?:\?|$)/.test(u)) return u
  const t = userToken()
  if (!t) return u
  return `${u}${u.includes('?') ? '&' : '?'}token=${encodeURIComponent(t)}`
}

const CHAVE_ULTIMO = 'locaus:ultimo-user'
const CHAVE_LOGOUT = 'locaus:logout'

/* Logout explícito: impede o login automático até o utilizador
   clicar em "Entrar como" (ou escrever a palavra-passe). */
export const logoutExplicito = () => {
  try {
    return localStorage.getItem(CHAVE_LOGOUT) === '1'
  } catch {
    return false
  }
}

export const marcarLogoutExplicito = () => {
  try {
    localStorage.setItem(CHAVE_LOGOUT, '1')
  } catch {
    /* sem armazenamento */
  }
}

export const limparLogoutExplicito = () => {
  try {
    localStorage.removeItem(CHAVE_LOGOUT)
  } catch {
    /* sem armazenamento */
  }
}

/* Último utilizador que entrou neste dispositivo. Não é a sessão:
   serve só para o ecrã de login sugerir "Entrar como @nome". */
export const lerUltimoUser = () => {
  try {
    const raw = localStorage.getItem(CHAVE_ULTIMO)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const guardarUltimoUser = (user) => {
  try {
    if (!user || !user.username) return
    localStorage.setItem(
      CHAVE_ULTIMO,
      JSON.stringify({
        id: user.id || user.uid || null,
        username: user.username,
        display_id: user.display_id ?? null,
        avatar_url: user.avatar_url || null,
      }),
    )
  } catch {
    /* sem armazenamento */
  }
}

/* Tenta descobrir o último user id a partir de chaves antigas que
   ficaram no browser por conta (novidades, bónus, etc.). */
export const inferirUltimoUserId = () => {
  try {
    const padroes = [
      /^locaus:bonus5:v\d+:(\d+)$/,
      /^locaus:bonusbug:v\d+:(\d+)$/,
      /^locaus:novidades:.+:(\d+)$/,
      /^locaus:enigma-vitoria:v\d+:(\d+)(?::|$)/,
      /^locaus:natal-2026-10-moedas:(\d+)$/,
      /^locaus:bonus100:[^:]+:(\d+)$/,
    ]
    const contagem = new Map()
    for (let i = 0; i < localStorage.length; i += 1) {
      const chave = localStorage.key(i)
      if (!chave) continue
      for (const re of padroes) {
        const m = chave.match(re)
        if (m) {
          const id = Number(m[1])
          if (id) contagem.set(id, (contagem.get(id) || 0) + 1)
          break
        }
      }
    }
    let melhor = null
    let melhorN = 0
    for (const [id, n] of contagem) {
      if (n > melhorN) {
        melhor = id
        melhorN = n
      }
    }
    return melhor
  } catch {
    return null
  }
}

export const setUserSession = (token, user) => {
  localStorage.setItem('userToken', token)
  localStorage.setItem('user', JSON.stringify(user))
  guardarUltimoUser(user)
}

export const clearUserSession = () => {
  localStorage.removeItem('userToken')
  localStorage.removeItem('user')
}

// 123 -> "2:03"
export const mmss = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

// "1:23" ou "83" -> segundos (null se inválido)
export const parseTime = (str) => {
  const v = String(str ?? '').trim()
  if (!v) return null
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v)
  const m = v.match(/^(\d{1,3}):([0-5]?\d)$/)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  return null
}
