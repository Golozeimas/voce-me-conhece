import { useState } from 'react'
import { restore, storageKey, type Game } from './game.ts'
function load() {
  try {
    const raw = localStorage.getItem(storageKey)
    const game = restore(raw)
    if (!raw) {
      localStorage.setItem(storageKey, '')
      localStorage.removeItem(storageKey)
    }
    return { game, warning: raw && !game ? 'A partida salva é inválida. Comece uma nova partida.' : '' }
  } catch {
    return { game: null, warning: 'Armazenamento indisponível. O progresso será perdido ao sair.' }
  }
}
export function useGame() {
  const [state, setState] = useState(load)
  function save(game: Game | null) {
    let warning = ''
    try {
      if (game) localStorage.setItem(storageKey, JSON.stringify(game))
      else localStorage.removeItem(storageKey)
    } catch {
      warning = game
        ? 'Sem acesso ao armazenamento. Seu progresso atual será perdido ao sair.'
        : 'Não foi possível limpar o armazenamento. Apague os dados do site no navegador.'
    }
    setState({ game, warning })
  }
  return { ...state, save }
}
