import { useMemo, useSyncExternalStore } from 'react'
import type { Cell } from '../desk-layout/desk-layout.ts'
import type { Srk } from './srk-engine.ts'
import { srkTileStates, type SrkTileState } from './srk-tile-states.ts'

export type SrkDesk = {
  // By cell key, for the desk grid.
  tileStates: ReadonlyMap<string, SrkTileState>
  press: (cell: Cell) => void
}

// The desk as the SRK module shows it; the component renders again whenever the state changes.
export function useSrk(srk: Srk): SrkDesk {
  const state = useSyncExternalStore(srk.subscribe, srk.getState)
  // New tile states only for a new state, so the cells of the grid keep theirs between renders.
  const tileStates = useMemo(
    () => srkTileStates(state, srk.topology),
    [state, srk]
  )
  return { tileStates, press: srk.press }
}
