import { useState } from 'react'
import { ArrowRight, Share2, Trophy, Heart, RotateCcw } from 'lucide-react'
import { compare, score, display, shareText, total, type Game } from './game'
import { QUESTIONS_MOCK as questions } from './questions'
import type { Props } from './Quiz'

const labels = {
  correct: 'Acerto',
  incorrect: 'Erro',
  inconclusive: 'Inconclusiva',
  pending: 'Em revisão',
}
function Summary({ game, i }: { game: Game; i: number }) {
  const s = score(game.rounds[i])
  return (
    <div className="summary">
      <h3>{game.names[1 - i]}</h3>
      <strong>
        {s.points}
        <small> / 100 pts</small>
      </strong>
      <p>
        {s.correct} de {total} acertos ({Math.round(s.percent)}%)
      </p>
      <small>
        {s.incorrect} {s.incorrect === 1 ? 'erro' : 'erros'} · {s.inconclusive}{' '}
        {s.inconclusive === 1 ? 'inconclusiva' : 'inconclusivas'}
      </small>
    </div>
  )
}
function Pairs({ game, dispatch, i, review = false }: Props & { i: number; review?: boolean }) {
  const round = game.rounds[i]
  return (
    <div className="pairs">
      {questions.map((q) => {
        const verdict = compare(q, round)
        if (review && verdict !== 'pending' && round.review[q.id] === undefined) return null
        return (
          <article key={q.id}>
            <span className={'tag ' + verdict}>{labels[verdict]}</span>
            <b>
              {q.id}. {q.guess.replace('@', () => game.names[i])}
            </b>
            <div className="pair">
              <div>
                <small>Resposta de {game.names[i]}</small>
                {display(q, round.answers[q.id]!)}
              </div>
              <div>
                <small>Palpite de {game.names[1 - i]}</small>
                {display(q, round.guesses[q.id]!)}
              </div>
            </div>
            {review && (
              <div className="choices">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={round.review[q.id] === v}
                    onClick={() => dispatch({ type: 'judge', id: q.id, correct: v })}
                  >
                    {v ? 'Vale acerto' : 'Vale erro'}
                  </button>
                ))}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
export function Results({
  game,
  dispatch,
  reset,
  otherQuiz,
  spectator = false,
  remote = false,
}: Props & { reset: () => void; spectator?: boolean; remote?: boolean; otherQuiz?: string }) {
  const [feedback, setFeedback] = useState('')
  const { index, rounds, names, phase } = game
  const pending = score(rounds[index]).pending
  const next = () => dispatch({ type: 'next' })
  const delta = score(rounds[1]).points - score(rounds[0]).points
  async function share() {
    const text = shareText(game)
    try {
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      setFeedback('Placar copiado!')
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setFeedback(text)
    }
  }
  if (phase === 'review')
    return (
      <section className="card results">
        <div className="eyebrow">Rodada {index + 1} · Revisão</div>
        <h1>Vale o ponto?</h1>
        <p>
          {remote
            ? 'Confira se os palpites têm o mesmo sentido das suas respostas.'
            : 'Decidam juntos se as respostas têm o mesmo sentido.'}
        </p>
        <Pairs game={game} dispatch={dispatch} i={index} review />
        <button className="primary" disabled={!!pending} onClick={next}>
          {pending
            ? pending === 1
              ? 'Falta 1 decisão'
              : 'Faltam ' + pending + ' decisões'
            : 'Ver resultado da rodada'}{' '}
          <ArrowRight />
        </button>
      </section>
    )
  const final = phase === 'final'
  return (
    <section className="card results">
      {final ? <Trophy className="trophy" /> : <Heart className="trophy" fill="currentColor" />}
      <div className="eyebrow">{final ? 'Placar final' : 'Resultado da rodada ' + (index + 1)}</div>
      <h1>
        {final
          ? delta === 0
            ? 'Deu empate!'
            : names[delta > 0 ? 0 : 1] + ' venceu!'
          : 'Hora de conferir!'}
      </h1>
      <div className="scores">
        {(final ? [1, 0] : [index]).map((i) => (
          <Summary key={i} game={game} i={i} />
        ))}
      </div>
      {final ? (
        <>
          <button className="primary" onClick={share}>
            <Share2 /> Compartilhar placar
          </button>
          <p className="fine" role="status">
            {feedback || 'Compartilha apenas nomes e pontos.'}
          </p>
          <button className="plain" onClick={reset}>
            <RotateCcw /> Jogar de novo
          </button>
        </>
      ) : otherQuiz ? (
        <a href={otherQuiz} className="primary other-quiz">
          Quiz sobre {names[1 - index]} <ArrowRight />
        </a>
      ) : (
        <>
          <p>
            {index === 0
              ? 'Agora ' + names[1] + ' responde e ' + names[0] + ' adivinha.'
              : 'As duas rodadas terminaram.'}
          </p>
          {spectator ? (
            <p className="fine">{remote ? 'Aguardando ' + names[1 - index] + ' continuar…' : ''}</p>
          ) : (
            <button className="primary" onClick={next}>
              {index === 0 ? 'Começar a 2ª rodada' : 'Ver placar final'} <ArrowRight />
            </button>
          )}
        </>
      )}
      {(final ? [0, 1] : [index]).map((i) => (
        <details key={i}>
          <summary>Comparar respostas {final ? '· Rodada ' + (i + 1) : '(' + total + ')'}</summary>
          <Pairs game={game} dispatch={dispatch} i={i} />
        </details>
      ))}
    </section>
  )
}
