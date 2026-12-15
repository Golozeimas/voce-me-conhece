import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  CircleHelp,
  Heart,
  LockKeyhole,
  RotateCcw,
  X,
  Volume2,
  VolumeX,
  UsersRound,
  Layers,
  MessageCircleQuestion,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { Backdrop, Hearts } from './Hearts'
import { start, update, type Game, type Action, total } from './game'
import { useGame } from './useGame'
import { Quiz } from './Quiz'
import { Results } from './Results'
import './style.css'

let audio: AudioContext | undefined
function chime() {
  try {
    audio ??= new AudioContext()
    const ctx = audio
    void ctx.resume().catch(() => {})
    for (const [i, f] of [523, 659].entries()) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + i * 0.065
      osc.frequency.value = f
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.07, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.21)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.22)
    }
  } catch {
    /* O jogo também funciona sem áudio. */
  }
}
function Dialog({ close, children, title }: { close: () => void; children: ReactNode; title: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialogInner">
        <button aria-label="Fechar" className="icon close" onClick={close}>
          <X />
        </button>
        <h2 id="dialog-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
function Home({ play }: { play: (g: Game) => void }) {
  const [a, setA] = useState(''),
    [b, setB] = useState('')
  const [error, setError] = useState(false)
  return (
    <section className="home">
      <Hearts />
      <h1>
        Você me{' '}
        <em>
          conhece?
          <svg aria-hidden="true" viewBox="0 0 282 15" preserveAspectRatio="none">
            <path
              d="M4 13Q99 -6 278 10Q155 3 4 13"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </svg>
        </em>
      </h1>
      <p className="subtitle">Descubram quem conhece melhor quem.</p>
      <div className="facts">
        <span>
          <UsersRound />2 jogadores
        </span>
        <i />
        <span>
          <Layers />2 rodadas
        </span>
        <i />
        <span>
          <MessageCircleQuestion />
          {total} perguntas
        </span>
      </div>
      <form
        className="card start"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          if (!a.trim() || !b.trim()) {
            setError(true)
            document.getElementById(!a.trim() ? 'a' : 'b')?.focus()
            return
          }
          play(start(a, b))
        }}
      >
        <div className="names">
          {[a, b].map((v, i) => (
            <div key={i}>
              <label htmlFor={i ? 'b' : 'a'}>
                <Heart className={i ? 'red' : 'pink'} fill="currentColor" />
                {i ? 'Seu nome' : 'Nome dela'}
              </label>
              <input
                id={i ? 'b' : 'a'}
                placeholder={i ? 'Digite seu nome' : 'Digite o nome dela'}
                value={v}
                maxLength={30}
                aria-required="true"
                aria-invalid={error && !v.trim()}
                aria-describedby={'role' + i}
                onChange={(e) => (i ? setB : setA)(e.target.value)}
              />
              <small id={'role' + i}>{i ? 'Adivinha primeiro' : 'Responde primeiro'}</small>
            </div>
          ))}
        </div>
        {error && (!a.trim() || !b.trim()) && (
          <p className="error" role="alert">
            Preencham os dois nomes para jogar.
          </p>
        )}
        <button className="primary">
          Começar o jogo <ArrowRight />
        </button>
      </form>
    </section>
  )
}
function Handoff({ game, next }: { game: Game; next: () => void }) {
  const { names, index } = game
  return (
    <section className="card center">
      <div className="stamp">
        <Smartphone />
        <Heart fill="currentColor" />
      </div>
      <div className="eyebrow">Rodada {index + 1} de 2 · Troca de jogador</div>
      <h1>
        Passe o aparelho para <em>{names[1 - index]}</em>
      </h1>
      <p>
        As respostas de {names[index]} estão escondidas. Agora é a vez de {names[1 - index]} dar {total}{' '}
        palpites.
      </p>
      <button className="primary" onClick={next}>
        Começar os palpites <ArrowRight />
      </button>
    </section>
  )
}
function App() {
  const { game: g, save, warning } = useGame()
  const [modal, setModal] = useState<'rules' | 'reset' | null>(null)
  const [sound, setSound] = useState(false)
  const main = useRef<HTMLElement>(null)
  const page = g ? [g.index, g.phase, g.step].join('-') : 'home'
  useEffect(() => {
    if (g) main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [page])
  function dispatch(a: Action) {
    if (!g) return
    const changed = update(g, a)
    if (sound && changed !== g && a.type !== 'edit') chime()
    save(changed)
  }
  const close = () => setModal(null)
  const reset = () => setModal('reset')
  return (
    <>
      <Backdrop />
      <header>
        <div className="brand">
          <svg viewBox="0 0 48 40" aria-hidden="true">
            <use href="#petal" fill="#ff91ac" transform="translate(12 7) rotate(14 15 15) scale(.55)" />
            <use href="#petal" fill="#e83249" transform="translate(2 2) rotate(-14 15 15) scale(.54)" />
          </svg>
          Entre Nós
        </div>
        <nav>
          {g && (
            <button
              className="icon"
              title="Reiniciar partida"
              aria-label="Reiniciar partida"
              onClick={reset}
            >
              <RotateCcw />
            </button>
          )}
          <button
            className="icon"
            aria-label={sound ? 'Desativar som' : 'Ativar som'}
            title={sound ? 'Desativar som' : 'Ativar som'}
            onClick={() => {
              if (!sound) chime()
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="help" aria-label="Como jogar" onClick={() => setModal('rules')}>
            <CircleHelp />
            <span>Como jogar</span>
          </button>
        </nav>
      </header>
      {warning && (
        <div role="alert" className="notice">
          {warning}
        </div>
      )}
      <main ref={main} tabIndex={-1} key={page}>
        {!g ? (
          <Home
            play={(game) => {
              if (sound) chime()
              save(game)
            }}
          />
        ) : g.phase === 'answers' || g.phase === 'guesses' ? (
          <Quiz game={g} dispatch={dispatch} />
        ) : g.phase === 'handoff' ? (
          <Handoff game={g} next={() => dispatch({ type: 'next' })} />
        ) : (
          <Results game={g} dispatch={dispatch} reset={reset} />
        )}
        <div className="privacy">
          <LockKeyhole />
          {warning
            ? 'Nenhuma resposta é enviada ao servidor.'
            : 'As respostas ficam só neste aparelho.'}
        </div>
      </main>
      {modal === 'rules' && (
        <Dialog title="Como jogar" close={close}>
          <ol>
            <li>
              <strong>Ela começa.</strong> Ela responde às 20 perguntas sobre si, sem mostrar a tela.
            </li>
            <li>
              <strong>Sua vez de adivinhar.</strong> No mesmo aparelho, tente acertar as respostas dela.
              Só depois dos 20 palpites vocês podem comparar.
            </li>
            <li>
              <strong>Confiram juntos.</strong> Decidam se textos diferentes valem como acerto. Cada
              acerto vale 5 pontos. Pular, “Não sei” e “Não uso” deixam a questão inconclusiva.
            </li>
            <li>
              <strong>Troquem os papéis.</strong> Você responde e ela adivinha. Quem somar mais pontos
              vence. O máximo é 100 para cada um.
            </li>
          </ol>
          <p className="fine">
            Nomes e respostas ficam neste navegador até reiniciar a partida ou limpar os dados. Quem usa
            este aparelho pode acessá-los. Só os nomes e pontos entram no compartilhamento opcional.
          </p>
          <button onClick={close} className="primary">
            Entendi <Sparkles />
          </button>
        </Dialog>
      )}
      {modal === 'reset' && (
        <Dialog title="Reiniciar o jogo?" close={close}>
          <p>Os nomes, as respostas e os pontos desta partida serão apagados deste navegador.</p>
          <button
            className="primary"
            onClick={() => {
              close()
              save(null)
            }}
          >
            Apagar e reiniciar
          </button>
          <button className="plain full" onClick={close}>
            Cancelar
          </button>
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
