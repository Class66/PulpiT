import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { resourceTileFiles } from './resource-tile-files.ts'

// 'resources' is in the repository root, 'assets/...' in this package.
function dirUrl(key: string): URL {
  return key === 'resources'
    ? new URL('../../../../resources/', import.meta.url)
    : new URL(`../../${key}/`, import.meta.url)
}

describe('resourceTileFiles', () => {
  it('matches the files on disk', () => {
    for (const [key, files] of Object.entries(resourceTileFiles)) {
      const onDisk = readdirSync(fileURLToPath(dirUrl(key)), {
        withFileTypes: true
      })
        .filter(entry => entry.isFile())
        .map(entry => entry.name)
        .sort()
      expect({ key, files: onDisk }).toEqual({ key, files: [...files].sort() })
    }
  })
})
