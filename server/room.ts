import {
  randomInt,
  createHash,
  createHmac,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto'
import { start, update, valid, compare, complete, score, type Game, type Answer } from '../src/game.ts'
import { QUESTIONS_MOCK as questions } from '../src/questions.ts'
import { actor, type Snapshot, type Seat } from '../src/online.ts'

export type Row = {
  id: string
  sealed: string
  host_hash: string
  guest_hash: string | null
  invite_hash: string | null
  revision: number
  expires_at: Date | string
}
export type Query = (sql: string, params: unknown[]) => Promise<Row[]>
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const key = () => Buffer.from(process.env.QUIZ_SECRET!, 'hex')
function seal(id: string, g: Game) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(id))
  const body = Buffer.concat([cipher.update(JSON.stringify(g)), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}
type StoredGame = Game & { roundVersions?: [number, number] }
function open(row: Row): StoredGame {
  const bytes = Buffer.from(row.sealed, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key(), bytes.subarray(0, 12))
  cipher.setAAD(Buffer.from(row.id))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString())
}
// Old rooms contain the same two batches. Derive each phase directly from them.
function phaseOf(round: Game['rounds'][number]): Game['phase'] {
  if (!complete(round.answers)) return 'answers'
  if (!complete(round.guesses)) return 'guesses'
  return score(round).pending ? 'review' : 'score'
}

function selectQuiz(game: StoredGame, index: Seat) {
  const phases = game.rounds.map(phaseOf)
  game.index = index
  game.phase = phases.every((phase) => phase === 'score') ? 'final' : phases[index]
  return phases
}

function project(row: Row, seat: Seat, quiz?: Seat): Snapshot {
  const stored = open(row)
  const { roundVersions, ...game } = stored
  const parallel = quiz !== undefined || !!roundVersions
  let otherPhase: Game['phase'] | undefined
  if (parallel) {
    const phases = selectQuiz(game, quiz ?? game.index)
    otherPhase = phases[1 - game.index]
  }
  for (const round of game.rounds) {
    if (!complete(round.guesses)) {
      round.answers = {}
      round.guesses = {}
      round.review = {}
    }
  }
  return {
    game,
    revision: roundVersions?.[game.index] ?? row.revision,
    roomRevision: row.revision,
    otherPhase,
    seat,
    joined: !!row.guest_hash,
    expires: new Date(row.expires_at).toISOString(),
  }
}
function send(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}
const fail = (status: number) => send({ error: status }, status)
const secret = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)
const isObject = (item: unknown): item is Record<string, unknown> =>
  !!item && typeof item === 'object' && !Array.isArray(item)

// Only accept the current participant's batch. The server derives roles, transitions and scores.
export function submit(game: Game, entries: unknown): Game | null {
  const { index, phase } = game,
    round = game.rounds[index]
  if (phase === 'score') return update(game, { type: 'next' })
  if (!isObject(entries)) return null
  if (phase === 'review') {
    for (const q of questions) {
      if (compare(q, round) !== 'pending') continue
      const vote = entries[q.id]
      if (typeof vote !== 'boolean') return null
      round.review[q.id] = vote
    }
    if (score(round).pending) return null
    return { ...game, phase: 'score' }
  }
  if (phase !== 'answers' && phase !== 'guesses') return null
  for (const q of questions) {
    const raw = entries[q.id]
    if (!isObject(raw) || typeof raw.kind !== 'string' || typeof raw.value !== 'string') return null
    const answer = { kind: raw.kind, value: raw.value } as Answer
    if (!valid(q, answer)) return null
    if (answer.kind === 'unknown' || answer.kind === 'skip' || answer.kind === 'na') answer.value = ''
    round[phase][q.id] = answer
  }
  return { ...game, phase: phase === 'answers' ? 'guesses' : score(round).pending ? 'review' : 'score' }
}
export async function handle(req: Request, query: Query): Promise<Response> {
  try {
    if (
      req.method === 'GET' &&
      process.env.CRON_SECRET &&
      req.headers.get('authorization') === 'Bearer ' + process.env.CRON_SECRET
    ) {
      await query('DELETE FROM quiz_rooms WHERE expires_at<=now()', [])
      return send({ ok: true })
    }
    if (req.method !== 'POST') return fail(405)
    if (
      req.headers.get('sec-fetch-site') === 'cross-site' ||
      !req.headers.get('content-type')?.startsWith('application/json')
    )
      return fail(403)
    const text = await req.text()
    if (text.length > 16000) return fail(413)
    let b: unknown
    try {
      b = JSON.parse(text)
    } catch {
      return fail(400)
    }
    if (!isObject(b)) return fail(400)
    const { op, token, invite, names, revision, entries, page } = b
    const pair = process.env.QUIZ_PAIR
      ? (JSON.parse(process.env.QUIZ_PAIR) as {
          id: string
          names: [string, string]
          keys: [string, string]
        })
      : null
    const personal = page === 'responder' || page === 'adivinhar'
    const quiz = personal && (b.quiz === 0 || b.quiz === 1) ? b.quiz : undefined
    const seatByPage: Seat = page === 'responder' ? 0 : 1
    if (typeof token !== 'string' || (personal ? !/^[a-f0-9]{32}$/.test(token) : !secret(token)))
      return fail(400)
    const digest = hash(token)
    if (personal && (!pair || pair.keys[seatByPage] !== digest)) return fail(404)
    if (pair && !personal && (b.id === pair.id || op === 'create')) return fail(403)
    const id = personal ? pair!.id : b.id
    if (typeof id !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))
      return fail(400)
    if (personal && op !== 'read' && op !== 'submit' && op !== 'remove') return fail(400)
    if (op === 'create') {
      if (
        !secret(invite) ||
        token === invite ||
        !Array.isArray(names) ||
        names.length !== 2 ||
        !names.every((n) => typeof n === 'string' && n.trim() && n.length <= 30)
      )
        return fail(400)
      const g = start(names[0], names[1])
      const creator = createHmac('sha256', key())
        .update(req.headers.get('x-vercel-forwarded-for') || 'local')
        .digest('hex')
      const [created] = await query(
        `INSERT INTO quiz_rooms (id,host_hash,invite_hash,sealed,creator_hash)
      SELECT $1,$2,$3,$4,$5 WHERE (SELECT count(*) FROM quiz_rooms WHERE creator_hash=$5 AND created_at>now()-interval '1 hour')<30
      ON CONFLICT DO NOTHING RETURNING *`,
        [id, digest, hash(invite), seal(id, g), creator],
      )
      return created ? send(project(created, 1)) : fail(429)
    }
    if (op === 'join') {
      if (!secret(invite) || token === invite) return fail(400)
      const [joined] = await query(
        `UPDATE quiz_rooms SET guest_hash=$1,invite_hash=NULL,revision=revision+1
       WHERE id=$2 AND invite_hash=$3 AND host_hash<>$1 AND guest_hash IS NULL AND expires_at>now() RETURNING *`,
        [digest, id, hash(invite)],
      )
      if (joined) return send(project(joined, 0))
      // Recover a lost response only for the exact same device credential.
      const [same] = await query(
        'SELECT * FROM quiz_rooms WHERE id=$1 AND guest_hash=$2 AND expires_at>now()',
        [id, digest],
      )
      return same ? send(project(same, 0)) : fail(404)
    }
    const [row] = await query(
      'SELECT * FROM quiz_rooms WHERE id=$1 AND (host_hash=$2 OR guest_hash=$2) AND expires_at>now()',
      [id, digest],
    )
    // A private link can wait indefinitely. Only a completed first batch starts the timer.
    if (!row && personal && pair) {
      const game = start(...pair.names)
      if (op === 'read') return send({ game, seat: seatByPage, revision: 0, expires: '', joined: true })
      if (op === 'remove' && revision === 0) return send({ ok: true })
      if (revision !== 0) return fail(409)
      if (quiz === 1 || seatByPage !== 0 || op !== 'submit') return fail(403)
      const next = submit(game, entries)
      if (!next) return fail(400)
      const [created] = await query(
        `INSERT INTO quiz_rooms(id,host_hash,guest_hash,sealed,creator_hash,revision)
        VALUES ($1,$2,$3,$4,'private',$5)
        ON CONFLICT (id) DO UPDATE SET
          sealed=excluded.sealed,revision=excluded.revision,created_at=now(),expires_at=excluded.expires_at,
          guest_hash=excluded.guest_hash,host_hash=excluded.host_hash
        WHERE quiz_rooms.expires_at<=now() RETURNING *`,
        [id, pair.keys[1], pair.keys[0], seal(id, next), randomInt(1, 2000000000)],
      )
      return created ? send(project(created, 0, quiz)) : fail(409)
    }
    if (!row) return fail(404)
    if (personal && op === 'remove') {
      if (revision !== row.revision) return fail(409)
      const [deleted] = await query(
        'DELETE FROM quiz_rooms WHERE id=$1 AND revision=$2 AND (host_hash=$3 OR guest_hash=$3) RETURNING id',
        [id, revision, digest],
      )
      return deleted ? send({ ok: true }) : fail(409)
    }
    const seat = row.host_hash === digest ? 1 : 0
    if (op === 'read') return send(project(row, seat, quiz))
    if (op === 'remove') {
      await query('DELETE FROM quiz_rooms WHERE id=$1 AND (host_hash=$2 OR guest_hash=$2)', [
        id,
        digest,
      ])
      return send({ ok: true })
    }
    if (op !== 'submit') return fail(400)
    const game = open(row)
    const parallel = personal && (quiz !== undefined || !!game.roundVersions)
    if (parallel) {
      selectQuiz(game, quiz ?? game.index)
      game.roundVersions ??= [row.revision, row.revision]
    }
    const expected = game.roundVersions?.[game.index] ?? row.revision
    if (revision !== expected) return fail(409)
    if (parallel && game.phase === 'score') return fail(409)
    const showFinal = game.index === 1 && game.phase === 'score'
    if (!row.guest_hash || (!showFinal && actor(game) !== seat) || game.phase === 'final')
      return fail(403)
    const next = submit(game, entries)
    if (!next) return fail(400)
    // A write to the other quiz must not invalidate this player's unsent draft.
    if (game.roundVersions) game.roundVersions[game.index] = row.revision + 1
    const [saved] = await query(
      `UPDATE quiz_rooms SET sealed=$1,revision=revision+1
     WHERE id=$2 AND revision=$3 AND expires_at>now() AND (host_hash=$4 OR guest_hash=$4) RETURNING *`,
      [seal(id, next), id, row.revision, digest],
    )
    return saved ? send(project(saved, seat, quiz)) : fail(409)
  } catch {
    return fail(503)
  }
}
