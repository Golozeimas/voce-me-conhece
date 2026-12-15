import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { handle, type Query, type Row } from '../server/room.ts'
import { QUESTIONS_MOCK } from '../src/questions.ts'
import { score } from '../src/game.ts'
const random = () => randomBytes(32).toString('hex')
test('Dois aparelhos com PostgreSQL, convite único, bloqueio por vez e limpeza', async (t) => {
  const pg = new PGlite()
  t.after(() => pg.close())
  await pg.exec(readFileSync('db/schema.sql', 'utf8'))
  const query: Query = async (statement, args) => (await pg.query<Row>(statement, args)).rows
  delete process.env.QUIZ_PAIR
  process.env.QUIZ_SECRET = random()
  process.env.CRON_SECRET = random()
  const id = randomUUID(),
    host = random(),
    guest = random(),
    invite = random()
  const call = async (token: string, op: string, args: object = {}, status = 200) => {
    const res = await handle(
      new Request('http://localhost/api/room', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op, id, token, ...args }),
      }),
      query,
    )
    assert.equal(res.status, status, op)
    return await res.json()
  }
  const batch = Object.fromEntries(
    QUESTIONS_MOCK.map((q) => [
      q.id,
      q.type === 'select'
        ? { kind: 'option', value: q.options[0].id }
        : { kind: q.type, value: q.type === 'text' ? 'Ceviche' : '170' },
    ]),
  )
  const create = () => call(host, 'create', { invite, names: ['Carolina', 'Beto'] })
  await create()
  await call(host, 'submit', { revision: 0, entries: batch }, 403)
  await call(guest, 'join', { invite })
  await call(random(), 'join', { invite }, 404)
  await call(invite, 'read', {}, 404)
  await call(host, 'submit', { revision: 1, entries: batch }, 403)
  await call(guest, 'submit', { revision: 1, entries: { ...batch, 20: null } }, 400)
  await call(guest, 'submit', { revision: 1, entries: batch })
  const r = await call(host, 'read')
  assert.equal(r.game.phase, 'guesses')
  assert.ok(!JSON.stringify(r).includes('Ceviche'))
  const stored = JSON.stringify((await pg.query('select * from quiz_rooms')).rows)
  for (const word of ['Carolina', 'Ceviche', invite, host, guest]) assert.ok(!stored.includes(word))
  await call(guest, 'submit', { revision: 1, entries: batch }, 409)
  await call(guest, 'submit', { revision: 2, entries: batch }, 403)
  const end = await call(host, 'submit', {
    revision: 2,
    entries: { ...batch, 2: { kind: 'text', value: 'Outra comida' } },
  })
  assert.equal(end.game.phase, 'review')
  await call(host, 'submit', { revision: 3, entries: { 2: true } }, 403)
  await call(guest, 'submit', { revision: 3, entries: { 2: false } })
  await call(host, 'submit', { revision: 4 })
  await call(host, 'submit', { revision: 5, entries: batch })
  const second = await call(guest, 'read')
  assert.deepEqual(second.game.rounds[1].answers, {})
  assert.equal(score(second.game.rounds[0]).points, 95)
  await call(guest, 'submit', { revision: 6, entries: batch })
  const final = await call(host, 'submit', { revision: 7 })
  assert.equal(final.game.phase, 'final')
  assert.equal(score(final.game.rounds[1]).points, 100)
  await call(random(), 'remove', {}, 404)
  await call(guest, 'remove')
  await call(host, 'read', {}, 404)
  await create()
  await pg.exec("UPDATE quiz_rooms SET expires_at=now()-interval '1 minute'")
  await call(host, 'read', {}, 404)
  const clean = (key: string) =>
    handle(
      new Request('http://localhost/api/room', { headers: { authorization: 'Bearer ' + key } }),
      query,
    )
  assert.equal((await clean(random())).status, 405)
  assert.equal((await clean(process.env.CRON_SECRET)).status, 200)
  assert.equal((await query('SELECT * FROM quiz_rooms', [])).length, 0)
  await t.test('Páginas pessoais, acesso por papel e tempo contado só após o envio', async () => {
    const codes = [random().slice(0, 32), random().slice(0, 32)]
    const names = ['Lia', 'Caio']
    process.env.QUIZ_PAIR = JSON.stringify({
      id: randomUUID(),
      names,
      keys: codes.map((k) => createHash('sha256').update(k).digest('hex')),
    })
    const first = { page: 'responder' },
      second = { page: 'adivinhar' }
    await call(codes[0], 'read', second, 404)
    await call(codes[1], 'read', first, 404)
    await call(host, 'create', { invite, names }, 403)
    assert.deepEqual((await call(codes[0], 'read', first)).game.names, names)
    assert.equal((await call(codes[1], 'read', second)).seat, 1)
    await call(codes[1], 'submit', { ...second, revision: 0, entries: batch }, 403)
    await call(codes[0], 'submit', { ...first, revision: 0, entries: { ...batch, 20: null } }, 400)
    assert.equal((await query('SELECT * FROM quiz_rooms', [])).length, 0)
    const start = await call(codes[0], 'submit', { ...first, revision: 0, entries: batch })
    const guess = await call(codes[1], 'read', second)
    assert.ok(guess.expires)
    assert.deepEqual(guess.game.rounds[0].answers, {})
    assert.equal(guess.game.phase, 'guesses')
    await call(codes[0], 'submit', { ...first, revision: 0, entries: batch }, 409)
    const result = await call(codes[1], 'submit', {
      ...second,
      revision: guess.revision,
      entries: batch,
    })
    assert.equal(score(result.game.rounds[0]).points, 100)
    await call(codes[0], 'remove', { ...first, revision: start.revision }, 409)
    await call(codes[1], 'remove', { ...second, revision: result.revision })
    assert.equal((await call(codes[1], 'read', second)).revision, 0)
    await call(codes[0], 'submit', { ...first, revision: 0, entries: batch })
    await pg.exec("UPDATE quiz_rooms SET expires_at=now()-interval '1 minute'")
    assert.equal((await call(codes[1], 'read', second)).revision, 0)
    const restarted = await call(codes[0], 'submit', { ...first, revision: 0, entries: batch })
    assert.equal(restarted.game.phase, 'guesses')
    delete process.env.QUIZ_PAIR
  })
})
