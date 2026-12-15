import { useState } from 'react'
import { ArrowRight, Copy, Heart, RefreshCw, Share2, Smartphone } from 'lucide-react'
import { personalPage, type useRoom } from './useRoom'
import { Hearts } from './Hearts'
import { Results } from './Results'
type Room = ReturnType<typeof useRoom>
export function Invitation({ room }: { room: Room }) {
  return (
    <section className="card center join">
      <Hearts />
      <div className="eyebrow">Convite para dois</div>
      <h1>
        Você me <em>conhece?</em>
      </h1>
      <p>
        Você começa! Responda a 20 perguntas sobre você. Depois, quem te convidou tenta acertar no outro
        celular.
      </p>
      <p className="fine">
        Abra o convite no navegador que vai usar até o fim. Ao concluir cada etapa, seus dados serão
        enviados para a sala privada. Vocês dois poderão comparar as respostas depois dos 20 palpites. A
        sala expira em 48 horas a partir da criação.
      </p>
      {room.active && (
        <p className="error">Entrar neste convite substitui o acesso à sala atual neste navegador.</p>
      )}
      <button className="primary" disabled={room.busy} onClick={room.join}>
        Aceitar e responder <ArrowRight />
      </button>
      <button className="plain full" disabled={room.busy} onClick={room.dismiss}>
        Voltar
      </button>
    </section>
  )
}
export function Waiting({ room }: { room: Room }) {
  const [copied, setCopied] = useState('')
  const [previous, setPrevious] = useState(false)
  const { snapshot: s, link } = room
  async function share(copy = false) {
    if (!link) return
    try {
      if (!copy && navigator.share) {
        await navigator.share({
          title: 'Você me conhece?',
          text: 'Vamos jogar? Você responde primeiro e eu tento acertar! 💕',
          url: link,
        })
        return
      }
      await navigator.clipboard.writeText(link)
      setCopied('Link copiado!')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setCopied('Selecione o link acima para copiar.')
    }
  }
  if (!s || room.expired)
    return (
      <section className="card center">
        <Heart className="trophy" fill="currentColor" />
        <h1>{room.expired ? 'Sala indisponível' : 'Retomando a partida…'}</h1>
        {!room.expired && (
          <button className="primary" disabled={room.busy} onClick={() => room.refresh()}>
            Tentar novamente
          </button>
        )}
        <button className="plain full" disabled={room.busy} onClick={room.forget}>
          Voltar ao início
        </button>
      </section>
    )
  const { game: g, seat } = s
  const other = g.names[1 - seat]
  if (previous)
    return (
      <>
        <button className="plain" onClick={() => setPrevious(false)}>
          Voltar à sala
        </button>
        <Results
          game={{ ...g, index: 0, phase: 'score' }}
          dispatch={() => {}}
          reset={() => {}}
          spectator
        />
      </>
    )
  const intro = !s.joined
  return (
    <section className="card center wait">
      <div className="stamp">
        <Smartphone />
        <Heart fill="currentColor" />
      </div>
      <div className="eyebrow">Rodada {g.index + 1} de 2 · Dois celulares</div>
      <h1>
        {intro ? (
          <>
            Convide <em>{other}</em>
          </>
        ) : (
          <>
            É a vez de <em>{other}</em>
          </>
        )}
      </h1>
      {intro && link ? (
        <>
          <p>
            Envie este link só para {other}. Ela responde primeiro e seus palpites serão liberados aqui.
          </p>
          <div className="copy">
            <input
              readOnly
              aria-label="Link de convite"
              value={link}
              onFocus={(e) => e.target.select()}
            />
            <button className="icon" aria-label="Copiar link" onClick={() => share(true)}>
              <Copy />
            </button>
          </div>
          <button className="primary" onClick={() => share()}>
            <Share2 />
            Enviar convite
          </button>
          <p className="fine" role="status">
            {copied || 'O convite pode ser aceito uma única vez.'}
          </p>
        </>
      ) : (
        <p>
          {g.phase === 'guesses'
            ? 'Suas respostas foram enviadas. Agora ' + other + ' vai tentar acertar.'
            : g.phase === 'review'
              ? other + ' está conferindo os palpites.'
              : 'Assim que ' + other + ' terminar de responder, você poderá dar seus palpites.'}
        </p>
      )}
      <p className="fine">
        A tela atualiza sozinha.{' '}
        {personalPage
          ? 'Se sair, volte pelo seu link pessoal.'
          : 'Se sair, volte neste mesmo navegador.'}
      </p>
      <button className="plain" onClick={() => room.refresh()} disabled={room.busy}>
        <RefreshCw /> Atualizar agora
      </button>
      {!s.otherPhase && g.index === 1 && (
        <button className="plain" onClick={() => setPrevious(true)}>
          Ver 1ª rodada
        </button>
      )}
    </section>
  )
}
