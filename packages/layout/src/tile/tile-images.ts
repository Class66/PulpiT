const PREFIX = '../../'

const modules = import.meta.glob<string>('../../assets/tiles/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
})

// 'assets/tiles/...png' -> URL served by Vite.
const urls = new Map(
  Object.entries(modules).map(([key, url]) => [key.slice(PREFIX.length), url])
)

export function tileImageUrl(path: string): string {
  const url = urls.get(path)
  if (!url) {
    throw new Error(`Unknown tile image: ${path}`)
  }
  return url
}
