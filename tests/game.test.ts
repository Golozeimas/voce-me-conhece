import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  start,
  score,
  compare,
  valid,
  restore,
  update,
  shareText,
  type Game,
  type Answer,
} from '../src/game.ts'
import { QUESTIONS_MOCK as questions } from '../src/questions.ts'

const next = (g: Game) => update(g, { type: 'next' })
function run(g: Game, skip = false) {
  for (const q of questions) {
    const a: Answer =
      q.type === 'number'
        ? { kind: 'number', value: '165' }
        : q.type === 'text'
          ? { kind: 'text', value: 'Exemplo' }
          : { kind: 'option', value: q.options[0].id }
    assert.equal(g.step, q.id - 1)
    g = skip ? update(g, { type: 'skip' }) : next(update(g, { type: 'edit', answer: a }))
    assert.deepEqual(restore(JSON.stringify(g)), g)
  }
  return g
}
test('80 entradas, bloqueio das fases, 100 pontos e inversão', () => {
  let g = start(' Ana ', 'Léo')
  assert.equal(g.names[g.index], 'Ana')
  assert.equal(g.phase, 'answers')
  assert.equal(next(g), g)
  assert.equal(next({ ...g, phase: 'handoff' }).phase, 'handoff')
  g = run(g)
  assert.equal(g.phase, 'handoff')
  assert.equal(update(g, { type: 'back' }), g)
  const frozen = structuredClone(g.rounds[0].answers)
  g = next(g)
  assert.equal(g.phase, 'guesses')
  assert.deepEqual(g.rounds[0].guesses, {})
  g = run(g)
  assert.equal(g.phase, 'score')
  assert.deepEqual(g.rounds[0].answers, frozen)
  assert.deepEqual(score(g.rounds[0]), {
    correct: 20,
    incorrect: 0,
    pending: 0,
    inconclusive: 0,
    points: 100,
    percent: 100,
  })
  g = next(g)
  assert.equal(g.names[g.index], 'Léo')
  g = run(next(run(g, true)), true)
  assert.equal(score(g.rounds[1]).points, 0)
  assert.equal(score(g.rounds[1]).inconclusive, 20)
  assert.equal(next(g).phase, 'final')
  assert.equal(shareText(g), 'Você me conhece? 💕\nAna — 0/100 pontos\nLéo — 100/100 pontos')
})
test('empate, perguntas puladas e estado inválido', () => {
  let g = start('A', 'B')
  for (let i = 0; i < 2; i++) g = next(run(next(run(g)), true))
  assert.equal(g.phase, 'final')
  assert.equal(score(g.rounds[0]).points, score(g.rounds[1]).points)
  assert.equal(restore('x'), null)
  assert.equal(restore(JSON.stringify({ ...start('A', 'B'), phase: 'guesses' })), null)
})
test('outro, resposta manual, normalização e altura', () => {
  const g = run(next(run(start('A', 'B'))))
  const r = g.rounds[0]
  const other = (value: string): Answer => ({ kind: 'other', value })
  assert.equal(valid(questions[0], other('  ')), false)
  r.answers[1] = other('Lilás  CLARO')
  r.guesses[1] = other(' lilas claro ')
  assert.equal(compare(questions[0], r), 'correct')
  r.guesses[1] = other('Verde')
  assert.equal(compare(questions[0], r), 'pending')
  r.guesses[7] = { kind: 'number', value: '166' }
  assert.equal(compare(questions[6], r), 'incorrect')
  assert.equal(valid(questions[6], { kind: 'number', value: '1.7' }), false)
  g.phase = 'review'
  assert.equal(next(g).phase, 'review')
  const judged = update(g, { type: 'judge', id: 1, correct: false })
  assert.equal(next(judged).phase, 'score')
  assert.equal(score(judged.rounds[0]).points, 90)
})
test('voltar permite edição só na fase atual, não sei e não uso não pontuam', () => {
  const g = update(start('A', 'B'), { type: 'unknown' })
  assert.equal(g.step, 1)
  const edited = update(update(g, { type: 'back' }), {
    type: 'edit',
    answer: { kind: 'option', value: 'pink' },
  })
  assert.equal(edited.rounds[0].answers[1]?.value, 'pink')
  const r = run(next(run(start('A', 'B')))).rounds[0]
  r.answers[9] = r.guesses[9] = { kind: 'na', value: 'na' }
  r.guesses[10] = { kind: 'unknown', value: '' }
  assert.equal(score(r).inconclusive, 2)
  assert.equal(score(r).points, 90)
})
