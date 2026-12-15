import { useEffect, useState, useRef } from 'react'
import { update, type Action, type Game } from './game'
import { actor, onlineKey, type Snapshot } from './online'

type Access = { id: string; token: string; invite?: string }
type Session = Access & { draft?: { revision: number; step: number; entries: object } }
const fresh = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, '0')).join(
    '',
  )
export const personalPage = location.pathname.match(/^\/(responder|adivinhar)\/?$/)?.[1]
const selectedQuiz = new URLSearchParams(location.search).get('quiz') === '2' ? 1 : 0
export function quizLink(index: number) {
  return location.pathname + (index === 1 ? '?quiz=2' : '') + location.hash
}
const firstKey = onlineKey + ':' + personalPage
const pageKey = personalPage ? firstKey + (selectedQuiz === 1 ? ':2' : '') : onlineKey
const pageToken = personalPage && location.hash.slice(1)
function getSession(): Session | null {
  if (personalPage) {
    if (!pageToken || !/^[a-f0-9]{32}$/.test(pageToken)) return null
    const s: Session = { id: personalPage, token: pageToken }
    try {
      s.draft = JSON.parse(localStorage.getItem(pageKey) || 'null') || undefined
    } catch {}
    return s
  }
  try {
    const s = JSON.parse(localStorage.getItem(onlineKey) || 'null')
    return s?.id && s?.token ? s : null
  } catch {
    return null
  }
}
function getInvitation() {
  if (personalPage) return null
  const match = location.hash.match(/^#convite=([0-9a-f-]{36})\.([0-9a-f]{64})$/)
  return match ? { id: match[1], invite: match[2] } : null
}
function clearHash() {
  if (location.hash) history.replaceState(null, '', location.pathname)
}
const messages: Record<number, string> = {
  400: 'Confira as respostas e tente novamente.',
  403: 'Aguarde a sua vez de jogar.',
  404: 'Esta sala expirou, foi encerrada ou o convite já foi usado.',
  409: 'A partida avançou em outra aba. Atualizando…',
  429: 'Muitas salas criadas em pouco tempo. Tente novamente mais tarde.',
  503: 'Não foi possível conectar à sala. Tente novamente.',
}
async function api(data: object) {
  const response = await fetch('/api/room', {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(personalPage ? { ...data, page: personalPage, quiz: selectedQuiz } : data),
    signal: AbortSignal.timeout(18000),
  })
  if (!response.ok) throw response.status
  return (await response.json()) as Snapshot
}
export function useRoom() {
  const [session, setSession] = useState(getSession)
  const [invitation, setInvitation] = useState(getInvitation)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [volatile, setVolatile] = useState(false)
  const lock = useRef(false)
  const current = useRef(session)
  const active = !!session
  const pending = invitation && invitation.id !== session?.id ? invitation : null
  const scored = !!snapshot?.otherPhase && snapshot.game.phase === 'score'
  const waiting =
    !scored &&
    snapshot &&
    !(snapshot.game.phase === 'score' && snapshot.game.index === 1) &&
    snapshot.game.phase !== 'final' &&
    (!snapshot.joined || snapshot.seat !== actor(snapshot.game))
  function save(s: Session | null) {
    current.current = s
    setSession(s)
    try {
      if (personalPage) {
        if (s?.draft) localStorage.setItem(pageKey, JSON.stringify(s.draft))
        else localStorage.removeItem(pageKey)
      } else if (s) localStorage.setItem(onlineKey, JSON.stringify(s))
      else localStorage.removeItem(onlineKey)
    } catch {
      setVolatile(true)
    }
  }
  function dismiss() {
    clearHash()
    setInvitation(null)
    setError('')
    if (pending && session && !snapshot) refresh()
  }
  function forget() {
    save(null)
    setSnapshot(null)
    setExpired(false)
    setError('')
  }
  function apply(s: Session, remote: Snapshot) {
    if (personalPage && selectedQuiz === 1 && remote.revision === 0 && remote.seat === 0) {
      location.replace(quizLink(0))
      return
    }
    const g = remote.game,
      d = s.draft
    const clean: Session = { id: s.id, token: s.token, invite: remote.joined ? undefined : s.invite }
    if (
      d &&
      d.revision === remote.revision &&
      actor(g) === remote.seat &&
      ['answers', 'guesses', 'review'].includes(g.phase)
    ) {
      clean.draft = d
      g.step = d.step
      Object.assign(g.rounds[g.index], { [g.phase]: d.entries })
    }
    save(clean)
    setSnapshot(remote)
    setError('')
    setExpired(false)
  }
  async function run(s: Session, op: string, extra: object = {}, quiet = false) {
    if (lock.current) return
    lock.current = true
    if (!quiet) setBusy(true)
    try {
      const result = await api({ op, id: s.id, token: s.token, ...extra })
      if (op === 'remove') {
        if (personalPage) {
          save({ id: s.id, token: s.token })
          try {
            localStorage.removeItem(firstKey)
            localStorage.removeItem(firstKey + ':2')
          } catch {}
          location.reload()
          return
        }
        forget()
        return
      }
      if (op === 'join' || op === 'create') dismiss()
      apply(s, result)
    } catch (e) {
      if (e === 404 && op === 'remove') {
        forget()
        return
      }
      if (e === 404 && personalPage) {
        setExpired(true)
        setError('')
        setSnapshot(null)
        return
      }
      if (e === 404 && op !== 'join') setExpired(true)
      if (e === 409) {
        try {
          apply(s, await api({ op: 'read', id: s.id, token: s.token }))
          return
        } catch {
          e = 503
        }
      }
      setError(messages[Number(e)] || messages[503])
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function refresh(quiet = false) {
    const s = current.current
    if (s) void run(s, 'read', {}, quiet)
  }
  useEffect(() => {
    const listen = () => (personalPage ? location.reload() : setInvitation(getInvitation()))
    window.addEventListener('hashchange', listen)
    if (invitation && session?.id === invitation.id) dismiss()
    if (session && !pending) refresh()
    return () => window.removeEventListener('hashchange', listen)
  }, [])
  useEffect(() => {
    if (!active || expired || pending) return
    // Refresh completed rounds on resume without discarding a local draft.
    const poll = () => {
      if (document.visibilityState === 'visible') refresh(true)
    }
    const id = waiting || scored ? window.setInterval(poll, 7000) : undefined
    const resume = () => {
      if (
        document.visibilityState === 'visible' &&
        (waiting ||
          scored ||
          !snapshot ||
          (personalPage && ['score', 'final'].includes(snapshot.game.phase)))
      )
        refresh(true)
    }
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [active, waiting, scored, expired, !!pending, snapshot?.revision])
  function create(g: Game) {
    const s = { id: crypto.randomUUID(), token: fresh(), invite: fresh() }
    void run(s, 'create', { invite: s.invite, names: g.names })
  }
  function join() {
    if (!pending) return
    const key = onlineKey + ':joining:' + pending.id
    let token = fresh()
    try {
      token = localStorage.getItem(key) || token
      localStorage.setItem(key, token)
    } catch {
      setVolatile(true)
    }
    void run({ id: pending.id, token }, 'join', { invite: pending.invite }).then(() => {
      if (current.current?.id === pending.id)
        try {
          localStorage.removeItem(key)
        } catch {}
    })
  }
  function dispatch(action: Action) {
    if (!session || !snapshot || waiting || busy || lock.current) return
    const { game, revision } = snapshot
    const changed = update(game, action)
    if (game === changed) return
    const field = game.phase
    const entries =
      field === 'answers' || field === 'guesses' || field === 'review'
        ? changed.rounds[game.index][field]
        : {}
    if (changed.phase !== game.phase || changed.index !== game.index) {
      void run(session, 'submit', { revision, entries })
    } else {
      save({ ...session, draft: { revision, step: changed.step, entries } })
      setSnapshot({ ...snapshot, game: changed })
    }
  }
  return {
    session,
    snapshot,
    pending,
    waiting,
    busy,
    error,
    expired,
    volatile,
    active,
    create,
    join,
    refresh,
    dispatch,
    dismiss,
    forget,
    remove() {
      if (session)
        return run(session, 'remove', { revision: snapshot?.roomRevision ?? snapshot?.revision })
    },
    link: session?.invite
      ? location.origin + location.pathname + '#convite=' + session.id + '.' + session.invite
      : null,
  }
}
