import { describe, expect, it } from 'vitest'
import {
  addRoute,
  emptyRoutes,
  MAX_ROUTE_NAME_LENGTH
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routeNameProblem } from './route-name-problem.ts'

const ROUTES = addRoute(emptyRoutes(), {
  name: 'A - Tm1',
  kind: 'train',
  tiles: []
})

describe('routeNameProblem', () => {
  it('accepts a free name', () => {
    expect(routeNameProblem(ROUTES, 'B - Tm2')).toBeUndefined()
  })

  it.each(['', '   '])('rejects a blank name: %j', name => {
    expect(routeNameProblem(ROUTES, name)).toBe(
      `1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`
    )
  })

  it('rejects a name that is too long', () => {
    expect(
      routeNameProblem(ROUTES, 'x'.repeat(MAX_ROUTE_NAME_LENGTH + 1))
    ).toBe(`1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`)
  })

  it('rejects a name taken by another route, ignoring case', () => {
    expect(routeNameProblem(ROUTES, 'a - tm1')).toBe(
      'A route with this name already exists'
    )
  })

  it('lets the renamed route keep its name or change its case', () => {
    expect(routeNameProblem(ROUTES, 'A - Tm1', 'A - Tm1')).toBeUndefined()
    expect(routeNameProblem(ROUTES, 'a - tm1', 'A - Tm1')).toBeUndefined()
  })
})
