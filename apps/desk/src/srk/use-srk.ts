import { useMemo, useState, useSyncExternalStore } from 'react'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { setTurnoutsRefusal } from './srk-commands.ts'
import type { Srk } from './srk-engine.ts'
import {
  createStableTileStates,
  srkTileStates,
  type SrkTileState
} from './srk-tile-states.ts'

export type SrkDesk = {
  // By cell key, for the desk grid.
  tileStates: ReadonlyMap<string, SrkTileState>
  // Why the last press was refused, until the next press.
  notice?: string
  press: (cell: Cell) => void
  // Whether all turnouts can be set at once: no route locked, every signal at stop.
  canSetTurnouts: boolean
}

// The desk as the SRK module shows it; the component renders again whenever the state changes.
export function useSrk(srk: Srk): SrkDesk {
  const state = useSyncExternalStore(srk.subscribe, srk.getState)
  const [keepUnchanged] = useState(createStableTileStates)
  // New tile states only for a new state, and a tile that did not change keeps its object.
  const tileStates = useMemo(
    () => keepUnchanged(srkTileStates(state, srk.topology)),
    [state, srk, keepUnchanged]
  )
  return {
    tileStates,
    notice: state.notice,
    press: srk.press,
    canSetTurnouts: setTurnoutsRefusal(state) === undefined
  }
}
