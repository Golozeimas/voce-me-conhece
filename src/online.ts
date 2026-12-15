import type { Game } from './game.ts'
export type Seat = 0 | 1
export type Snapshot = {
  game: Game
  revision: number
  roomRevision?: number
  otherPhase?: Game['phase']
  seat: Seat
  joined: boolean
  expires: string
}
export function actor(g: Game): Seat {
  return (g.phase === 'answers' || g.phase === 'review' ? g.index : 1 - g.index) as Seat
}
export const onlineKey = 'voce-me-conhece:online:v1'
