import { QUESTIONS_MOCK as questions, type Question } from './questions.ts'
export const total = questions.length
export const storageKey = 'voce-me-conhece:v1'
export type Answer = {
  kind: 'option' | 'other' | 'text' | 'number' | 'unknown' | 'skip' | 'na'
  value: string
}
type Entries = Partial<Record<number, Answer>>
export type Round = { answers: Entries; guesses: Entries; review: Partial<Record<number, boolean>> }
export type Game = {
  version: 1
  names: [string, string]
  rounds: [Round, Round]
  index: 0 | 1
  step: number
  phase: 'answers' | 'handoff' | 'guesses' | 'review' | 'score' | 'final'
}
export type Action =
  | { type: 'edit'; answer: Answer }
  | { type: 'judge'; id: number; correct: boolean }
  | { type: 'back' | 'next' | 'skip' | 'unknown' }
export const start = (first: string, second: string): Game => ({
  version: 1,
  names: [first.trim(), second.trim()],
  index: 0,
  step: 0,
  phase: 'answers',
  rounds: [
    { answers: {}, guesses: {}, review: {} },
    { answers: {}, guesses: {}, review: {} },
  ],
})
const clean = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ')
const noPoint = (a: Answer) => ['unknown', 'skip', 'na'].includes(a.kind)
export function valid(q: Question, a?: Answer): a is Answer {
  if (!a || typeof a.value !== 'string' || a.value.length > 120) return false
  if (a.kind === 'unknown' || a.kind === 'skip') return true
  if (q.type === 'select') {
    const option = a.kind === 'other' ? 'other' : a.kind === 'na' ? 'na' : a.value
    return (
      q.options.some((o) => o.id === option) &&
      (a.kind === 'other'
        ? !!clean(a.value)
        : a.kind === 'na' || (a.kind === 'option' && !['na', 'other'].includes(option)))
    )
  }
  return (
    a.kind === q.type &&
    (q.type === 'number' ? /^\d{1,3}$/.test(a.value) && Number(a.value) > 0 : !!clean(a.value))
  )
}
export function display(q: Question, a: Answer) {
  if (a.kind === 'skip') return 'Pulada'
  if (a.kind === 'unknown') return 'Não sei'
  if (a.kind === 'na') return 'Não uso'
  if (a.kind === 'number') return Number(a.value) + ' cm'
  if (q.type === 'select' && a.kind === 'option') return q.options.find((o) => o.id === a.value)!.label
  return a.value.trim()
}
export function compare(q: Question, r: Round) {
  const a = r.answers[q.id],
    b = r.guesses[q.id]
  if (!a || !b || noPoint(a) || noPoint(b)) return 'inconclusive'
  if (a.kind === 'text' || a.kind === 'other' || b.kind === 'other') {
    if (clean(display(q, a)) === clean(display(q, b))) return 'correct'
    const check = r.review[q.id]
    return check === undefined ? 'pending' : check ? 'correct' : 'incorrect'
  }
  return display(q, a) === display(q, b) ? 'correct' : 'incorrect'
}
export function score(r: Round) {
  const counts = { correct: 0, incorrect: 0, inconclusive: 0, pending: 0 }
  for (const q of questions) counts[compare(q, r)]++
  return { ...counts, points: counts.correct * 5, percent: (counts.correct / total) * 100 }
}
export const complete = (entries: Entries) => questions.every((q) => valid(q, entries[q.id]))
export function update(g: Game, a: Action): Game {
  const { phase, index, step } = g,
    round = g.rounds[index],
    q = questions[step]
  if (phase === 'answers' || phase === 'guesses') {
    if (a.type === 'back') return { ...g, step: Math.max(0, step - 1) }
    if (a.type === 'judge') return g
    const value: Answer | undefined =
      a.type === 'edit'
        ? a.answer
        : a.type === 'next'
          ? round[phase][q.id]
          : { kind: a.type, value: '' }
    const entries = { ...round[phase], [q.id]: value }
    const copy = structuredClone(g)
    copy.rounds[index][phase] = entries
    if (a.type === 'edit') return copy
    if (!valid(q, value)) return g
    if (step + 1 < total) return { ...copy, step: step + 1 }
    if (!complete(entries)) return g
    return {
      ...copy,
      step: 0,
      phase: phase === 'answers' ? 'handoff' : score(copy.rounds[index]).pending ? 'review' : 'score',
    }
  }
  if (phase === 'review' && a.type === 'judge') {
    const copy = structuredClone(g)
    copy.rounds[index].review[a.id] = a.correct
    return copy
  }
  if (a.type !== 'next') return g
  if (phase === 'handoff' && complete(round.answers)) return { ...g, phase: 'guesses' }
  if (phase === 'review' && !score(round).pending) return { ...g, phase: 'score' }
  if (phase === 'score')
    return index === 0 ? { ...g, index: 1, phase: 'answers' } : { ...g, phase: 'final' }
  return g
}
export function shareText(game: Game) {
  return (
    'Você me conhece? 💕\n' +
    game.names.map((n, i) => n + ' — ' + score(game.rounds[1 - i]).points + '/100 pontos').join('\n')
  )
}
export function restore(raw: string | null): Game | null {
  if (!raw) return null
  try {
    const g: Game = JSON.parse(raw)
    if (
      g.version !== 1 ||
      !Array.isArray(g.names) ||
      g.names.length !== 2 ||
      !g.names.every((n) => typeof n === 'string' && n.trim() && n.length <= 30) ||
      ![0, 1].includes(g.index) ||
      !Number.isInteger(g.step) ||
      !questions[g.step] ||
      g.rounds.length !== 2 ||
      !['answers', 'handoff', 'guesses', 'review', 'score', 'final'].includes(g.phase) ||
      (g.phase === 'final' && g.index !== 1)
    )
      return null
    for (const [i, r] of g.rounds.entries()) {
      if (
        !r.answers ||
        !r.guesses ||
        !r.review ||
        !Object.values(r.review).every((b) => typeof b === 'boolean')
      )
        return null
      if (i > g.index) continue
      const done = i < g.index || ['score', 'final'].includes(g.phase)
      if ((i < g.index || g.phase !== 'answers') && !complete(r.answers)) return null
      if ((done || g.phase === 'review') && !complete(r.guesses)) return null
      if (done && score(r).pending) return null
      if (i === g.index && (g.phase === 'answers' || g.phase === 'guesses')) {
        const data = r[g.phase]
        if (questions.some((q, j) => j < g.step && !valid(q, data[q.id]))) return null
        if (Object.values(data).some((a) => !a || typeof a.value !== 'string')) return null
      }
    }
    return g
  } catch {
    return null
  }
}
