import { useEffect, useState } from 'react'
import type { Srk } from '../srk/srk-engine.ts'
import { fetchTurnoutSetup, type TurnoutSetup } from './turnout-config.ts'
import { connectTurnouts, straightenAll } from './turnout-driver.ts'
import { openTurnoutLink, type TurnoutLink } from './turnout-link.ts'

export type Turnouts = {
  // What is wrong in the turnout files.
  problems: readonly string[]
  // Whether the connection that carries the moves to the server is lost.
  isDisconnected: boolean
  // Sets all turnouts straight; undefined while the desk drives no real turnout.
  straighten?: () => void
}

type Moves = Pick<TurnoutSetup, 'drives'> & Pick<TurnoutLink, 'send'>

// The real turnouts behind the desk: loads the turnout files and sends the moves to the server.
export function useTurnouts(srk: Srk): Turnouts {
  const [problems, setProblems] = useState<readonly string[]>([])
  const [isDisconnected, setIsDisconnected] = useState(false)
  const [moves, setMoves] = useState<Moves>()

  useEffect(() => {
    let isStopped = false
    let stop: (() => void) | undefined
    void fetchTurnoutSetup(srk.topology).then(setup => {
      if (isStopped || !setup) {
        return
      }
      setProblems(setup.problems)
      if (setup.drives.size === 0) {
        return
      }
      const link = openTurnoutLink(setIsDisconnected)
      const disconnect = connectTurnouts(srk, setup, link.send)
      setMoves({ drives: setup.drives, send: link.send })
      stop = () => {
        disconnect()
        link.close()
      }
    })
    return () => {
      isStopped = true
      stop?.()
    }
  }, [srk])

  return {
    problems,
    isDisconnected,
    straighten: moves && (() => straightenAll(srk, moves.drives, moves.send))
  }
}
