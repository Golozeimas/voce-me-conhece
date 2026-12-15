import { ArrowLeft, ArrowRight, Check, Heart } from 'lucide-react'
import { QUESTIONS_MOCK } from './questions'
import { valid, total, type Action, type Game, type Answer } from './game'
export type Props = { game: Game; dispatch: (action: Action) => void }
const colors: Record<string, string> = {
  blue: '#498bea',
  pink: '#ff92bd',
  white: '#fff',
  black: '#28212a',
  green: '#3fb178',
  red: '#e43343',
  yellow: '#ffd244',
  purple: '#9c65d7',
}

export function Quiz({ game, dispatch }: Props) {
  const { names, index, phase, rounds, step } = game
  const self = phase === 'answers',
    q = QUESTIONS_MOCK[step]
  const entry = rounds[index][self ? 'answers' : 'guesses'][q.id]
  const heading = self ? q.self : q.guess.replace('@', () => names[index])
  const player = names[self ? index : 1 - index]
  const edit = (kind: Answer['kind'], value: string) =>
    dispatch({ type: 'edit', answer: { kind, value } })
  function choose(id: string) {
    if (id === 'other') edit('other', entry?.kind === 'other' ? entry.value : '')
    else edit(id === 'na' ? 'na' : 'option', id)
  }
  const selected = entry?.kind === 'other' ? 'other' : entry?.value || ''
  const ready = valid(q, entry)
  const last = step + 1 === total
  return (
    <section className="quiz">
      <div className="player">
        <Heart fill="currentColor" />
        <b>{player}</b> · {self ? 'Responda sobre você' : 'Adivinhe as respostas de ' + names[index]}
      </div>
      <form
        className="card question"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) dispatch({ type: 'next' })
        }}
      >
        <div className="spread">
          <b>Rodada {index + 1} de 2</b>
          <span>
            Pergunta <b>{step + 1}</b> de {total}
          </span>
        </div>
        <progress max={total} value={step + 1} aria-label="Progresso da fase" />
        <div className="eyebrow">{q.category}</div>
        <h1 id="question">{heading}</h1>
        {q.type === 'select' &&
          (q.options.length > 12 ? (
            <select
              aria-labelledby="question"
              value={selected}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="" disabled>
                Selecione uma opção
              </option>
              {q.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id === 'na' && !self ? 'Não usa' : o.label}
                </option>
              ))}
            </select>
          ) : (
            <div
              className={'choices ' + (q.id === 1 ? 'colors' : '')}
              role="group"
              aria-labelledby="question"
            >
              {q.options.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  aria-pressed={selected === o.id}
                  onClick={() => choose(o.id)}
                >
                  {q.id === 1 && o.id !== 'other' && <i style={{ backgroundColor: colors[o.id] }} />}
                  {o.id === 'na' && !self ? 'Não usa' : o.label}
                  {selected === o.id && <Check size={16} />}
                </button>
              ))}
            </div>
          ))}
        {(q.type !== 'select' || entry?.kind === 'other') && (
          <div className="free">
            <input
              aria-label={
                q.type === 'number'
                  ? heading
                  : entry?.kind === 'other'
                    ? 'Especifique a opção'
                    : heading
              }
              placeholder={
                q.type === 'number'
                  ? 'Altura em cm'
                  : entry?.kind === 'other'
                    ? 'Qual?'
                    : self
                      ? 'Escreva sua resposta'
                      : 'Escreva seu palpite'
              }
              autoComplete="off"
              spellCheck={false}
              maxLength={q.type === 'number' ? 3 : 120}
              inputMode={q.type === 'number' ? 'numeric' : 'text'}
              value={entry?.value || ''}
              onChange={(e) => edit(q.type === 'select' ? 'other' : q.type, e.target.value)}
            />
            {q.type === 'number' && entry?.value && !ready && (
              <p className="error">Digite um número inteiro positivo em centímetros.</p>
            )}
          </div>
        )}
        <div className="pass">
          <button type="button" className="plain" onClick={() => dispatch({ type: 'unknown' })}>
            Não sei
          </button>
          <span>·</span>
          <button type="button" className="plain" onClick={() => dispatch({ type: 'skip' })}>
            Pular pergunta
          </button>
        </div>
        <div className="actions">
          <button
            type="button"
            className="back"
            onClick={() => dispatch({ type: 'back' })}
            disabled={!step}
          >
            <ArrowLeft />
            Voltar
          </button>
          <button className="primary" disabled={!ready}>
            {last ? (self ? 'Concluir respostas' : 'Concluir palpites') : 'Próxima'} <ArrowRight />
          </button>
        </div>
      </form>
    </section>
  )
}
