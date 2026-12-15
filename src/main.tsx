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
import { useRoom, personalPage, quizLink } from './useRoom'
import { Waiting, Invitation } from './Room'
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
function Title() {
  return (
    <>
      {' '}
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
    </>
  )
}
function PersonalHome({ room, play }: { room: ReturnType<typeof useRoom>; play: () => void }) {
  const s = room.snapshot
  const denied = room.expired || !room.active
  const me = s?.game.names[s.seat]
  const other = s?.game.names[1 - s.seat]
  const answering = s?.game.phase === 'answers'
  return (
    <section className="home personal">
      <Title />
      <div className="card welcome">
        {denied ? (
          <>
            <div className="eyebrow">Partida privada</div>
            <h2>{personalPage ? 'Confira seu link' : 'Só entre vocês dois'}</h2>
            <p>
              {personalPage
                ? 'Abra o link completo que recebeu, incluindo o trecho depois de #.'
                : 'Use seu link pessoal para entrar na partida. Cada pessoa joga no próprio celular.'}
            </p>
          </>
        ) : !s ? (
          <>
            <h2>{room.error ? 'A conexão falhou' : 'Abrindo a partida…'}</h2>
            {room.error && (
              <button className="primary" onClick={() => room.refresh()}>
                Tentar novamente
              </button>
            )}
          </>
        ) : (
          <>
            <h2>
              Oi, <em>{me}!</em>
            </h2>
            {room.waiting ? (
              <>
                <p>Assim que {other} enviar as 20 respostas, você poderá dar seus palpites aqui.</p>
                <div className="waitingLabel" role="status">
                  <Heart fill="currentColor" /> Aguardando {other}
                </div>
                <small>A página atualiza sozinha. Você também pode voltar pelo seu link.</small>
              </>
            ) : (
              <>
                <p>
                  {answering
                    ? 'Responda às 20 perguntas sobre você. Depois, ' +
                      other +
                      ' vai tentar acertar no outro celular.'
                    : other +
                      ' já respondeu às 20 perguntas. Agora é a sua vez de adivinhar as respostas.'}
                </p>
                <button className="primary begin" onClick={play}>
                  {answering ? 'Começar a responder' : 'Dar meus palpites'} <ArrowRight />
                </button>
                <small>
                  Ao concluir, suas respostas vão para a sala privada. Vocês poderão compará-las após os
                  20 palpites.
                </small>
              </>
            )}
          </>
        )}
      </div>
    </section>
  )
}
function Home({
  play,
  room,
  online,
  setOnline,
}: {
  play: (g: Game) => void
  room: ReturnType<typeof useRoom>
  online: boolean
  setOnline: (v: boolean) => void
}) {
  const [a, setA] = useState(''),
    [b, setB] = useState('')
  const [error, setError] = useState(false)
  return (
    <section className="home">
      <Title />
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
          if (online) room.create(start(a, b))
          else play(start(a, b))
        }}
      >
        {location.protocol !== 'file:' && (
          <div className="modes" role="group" aria-label="Como jogar a dois">
            <button
              type="button"
              aria-pressed={online}
              disabled={room.busy}
              onClick={() => setOnline(true)}
            >
              Dois celulares
            </button>
            <button
              type="button"
              aria-pressed={!online}
              disabled={room.busy}
              onClick={() => {
                room.dismiss()
                setOnline(false)
              }}
            >
              Mesmo aparelho
            </button>
          </div>
        )}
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
        <button className="primary" disabled={room.busy}>
          {online ? (room.busy ? 'Criando sala…' : 'Criar convite') : 'Começar o jogo'} <ArrowRight />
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
  const { game: local, save, warning } = useGame()
  const room = useRoom()
  const [online, setOnline] = useState(location.protocol !== 'file:')
  const personal =
    !!personalPage || (location.protocol !== 'file:' && !room.active && !room.pending && !local)
  const g = room.active ? room.snapshot?.game : personal ? null : local
  const [started, setStarted] = useState<string | null>(null)
  const turn = room.snapshot?.revision + '-' + g?.phase + '-' + g?.index
  const showWelcome =
    personal &&
    (!g ||
      room.expired ||
      (g.step === 0 &&
        ((g.phase === 'answers' && !g.rounds[g.index].answers[1]) ||
          (g.phase === 'guesses' && !room.waiting && !g.rounds[g.index].guesses[1])) &&
        started !== turn))
  const begin = () => {
    setStarted(turn)
    if (sound) chime()
  }
  const remote = personal || !!room.pending || room.active || (!local && online)
  const [modal, setModal] = useState<'rules' | 'reset' | null>(null)
  const [sound, setSound] = useState(false)
  const main = useRef<HTMLElement>(null)
  const page = showWelcome
    ? 'welcome-' + turn
    : room.pending
      ? 'invite'
      : g
        ? [room.active, g.index, g.phase, g.step, room.snapshot?.joined].join('-')
        : room.active
          ? 'restore'
          : 'home'
  useEffect(() => {
    if (g) main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [page])
  function dispatch(a: Action) {
    if (!g) return
    if (room.active) {
      if (sound && a.type !== 'edit') chime()
      room.dispatch(a)
      return
    }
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
          {(g || room.active) && !room.pending && (!personal || !!room.snapshot?.revision) && (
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
      {warning && !remote && (
        <div role="alert" className="notice">
          {warning}
        </div>
      )}
      {room.error && (
        <div className="notice" role="alert">
          {room.error}
        </div>
      )}
      {room.volatile && (
        <div className="notice" role="alert">
          Não feche esta aba. Não foi possível salvar o acesso à sala.
        </div>
      )}
      <main ref={main} tabIndex={-1} key={page} aria-busy={room.busy}>
        {personalPage && g && room.snapshot?.otherPhase && g.phase !== 'final' && (
          <nav className="quiz-switch" aria-label="Escolher quiz">
            {g.names.map((name, i) => (
              <a key={i} aria-current={g.index === i ? 'page' : undefined} href={quizLink(i)}>
                {i === room.snapshot?.seat ? 'Sobre mim' : 'Sobre ' + name}
              </a>
            ))}
          </nav>
        )}
        {showWelcome ? (
          <PersonalHome room={room} play={begin} />
        ) : room.pending ? (
          <Invitation room={room} />
        ) : room.active && (!g || room.expired || (room.waiting && g.phase !== 'score')) ? (
          <Waiting room={room} />
        ) : !g ? (
          <Home
            room={room}
            online={online}
            setOnline={setOnline}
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
          <Results
            game={g}
            dispatch={dispatch}
            reset={reset}
            otherQuiz={room.snapshot?.otherPhase ? quizLink(1 - g.index) : undefined}
            spectator={!!room.waiting}
            remote={room.active}
          />
        )}
        {room.busy && room.active && (
          <div className="sync" role="status">
            Sincronizando…
          </div>
        )}
        <div className="privacy">
          <LockKeyhole />
          {personal && !room.snapshot?.expires
            ? 'Cada pessoa tem seu próprio link privado.'
            : remote
              ? room.active && room.snapshot
                ? 'Sala privada até ' +
                  new Date(room.snapshot.expires).toLocaleString('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                : 'Sala privada por 48 horas. Respostas reveladas após os palpites.'
              : warning
                ? 'Nenhuma resposta é enviada ao servidor.'
                : 'As respostas ficam só neste aparelho.'}
        </div>
      </main>
      {modal === 'rules' && (
        <Dialog title="Como jogar" close={close}>
          {personal ? (
            <>
              <ol>
                <li>
                  <strong>Dois links, uma partida.</strong> Quem começa abre a página de respostas. A
                  outra pessoa abre a de palpites no próprio celular.
                </li>
                <li>
                  <strong>20 perguntas por vez.</strong> Os palpites ficam liberados depois do envio das
                  20 respostas. Vocês podem pular qualquer pergunta.
                </li>
                <li>
                  <strong>Confiram juntos.</strong> Depois dos palpites, quem respondeu sobre si confere
                  os textos diferentes. Cada acerto vale 5 pontos.
                </li>
                <li>
                  <strong>Sobre mim.</strong> Após o primeiro envio, cada pessoa pode escolher o quiz
                  pelo nome. Os dois quizzes têm progresso próprio. O placar final aparece quando os
                  dois terminarem.
                </li>
              </ol>
              <p className="fine">
                Só compartilhe o link com a pessoa certa. Quem tiver o link pode assumir aquele papel.
                Rascunhos ficam neste navegador. As respostas e os palpites são enviados ao concluir
                cada etapa e ficam criptografados no servidor. A partida dura 48 horas após o primeiro
                envio. Os dados expirados são removidos na limpeza diária.
              </p>
            </>
          ) : (
            <>
              {' '}
              <ol>
                <li>
                  <strong>Ela começa.</strong>{' '}
                  {remote
                    ? 'Crie o convite e envie o link só para ela. Ela abre no celular dela e responde às 20 perguntas.'
                    : 'Ela responde às 20 perguntas sobre si, sem mostrar a tela.'}
                </li>
                <li>
                  <strong>Sua vez de adivinhar.</strong>{' '}
                  {remote
                    ? 'Volte a este site no navegador em que criou a sala e dê seus palpites.'
                    : 'No mesmo aparelho, tente acertar as respostas dela.'}
                  Só depois dos 20 palpites vocês podem comparar.
                </li>
                <li>
                  <strong>Confiram juntos.</strong>{' '}
                  {remote
                    ? 'Quem respondeu sobre si confirma se os textos diferentes valem ponto.'
                    : 'Decidam se textos diferentes valem como acerto.'}{' '}
                  Cada acerto vale 5 pontos. Pular, “Não sei” e “Não uso” deixam a questão inconclusiva.
                </li>
                <li>
                  <strong>Troquem os papéis.</strong> Você responde e ela adivinha. Quem somar mais
                  pontos vence. O máximo é 100 para cada um.
                </li>
              </ol>
              <p className="fine">
                {remote
                  ? 'Os nomes são enviados na criação. Respostas e palpites ficam no navegador até o fim de cada etapa e depois são guardados de forma criptografada no servidor. Só compartilhe o convite com quem vai jogar. Ao encerrar, a sala é apagada para ambos. Após 48 horas, o acesso expira e a limpeza diária remove a sala.'
                  : 'Nomes e respostas ficam neste navegador até reiniciar a partida ou limpar os dados. Quem usa este aparelho pode acessá-los.'}{' '}
                Só os nomes e pontos entram no compartilhamento opcional.
              </p>
            </>
          )}
          <button onClick={close} className="primary">
            Entendi <Sparkles />
          </button>
        </Dialog>
      )}
      {modal === 'reset' && (
        <Dialog title="Reiniciar o jogo?" close={close}>
          <p>
            {room.active
              ? 'A sala e os dados da partida serão apagados para os dois jogadores.'
              : 'Os nomes, as respostas e os pontos desta partida serão apagados deste navegador.'}
          </p>
          <button
            disabled={room.busy}
            className="primary"
            onClick={() => {
              close()
              if (room.active) room.remove()
              else save(null)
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
