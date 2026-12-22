import {
  isRouteNameTaken,
  isValidRouteName,
  MAX_ROUTE_NAME_LENGTH,
  type DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'

// The message under the name field, or undefined when the name can be used.
// `currentName` is the name of the route being renamed: it may keep it or change its case.
export function routeNameProblem(
  routes: DeskRoutes,
  name: string,
  currentName?: string
): string | undefined {
  if (!isValidRouteName(name)) {
    return `1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`
  }
  return isRouteNameTaken(routes, name, currentName)
    ? 'A route with this name already exists'
    : undefined
}
