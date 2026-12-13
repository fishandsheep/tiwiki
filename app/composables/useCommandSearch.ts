import type { SearchEntry } from '~~/shared/types/ti'

export function rankSearchResults(entries: SearchEntry[], rawQuery: string, limit = 60): SearchEntry[] {
  const needle = rawQuery.trim().toLowerCase()
  if (!needle) return []
  const tokens = needle.split(/\s+/).filter(Boolean)

  const scored: Array<{ entry: SearchEntry; score: number }> = []
  for (const entry of entries) {
    const label = entry.label.toLowerCase()
    const desc = entry.description.toLowerCase()
    const keywords = entry.keywords.toLowerCase()
    const haystack = `${label} ${desc} ${keywords}`

    if (!tokens.every((token) => haystack.includes(token))) continue

    let score = entry.priority || 0
    if (label === needle) score += 1000
    else if (label.startsWith(needle)) score += 600
    else if (label.includes(needle)) score += 320
    else if (keywords.split(' ').includes(needle)) score += 450
    else if (keywords.includes(needle)) score += 160
    else score += 80

    if (entry.kind === 'tournament' && /^ti\d+$/.test(needle)) score += 500
    scored.push({ entry, score })
  }

  return scored
    .sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label, 'zh-CN'))
    .slice(0, limit)
    .map((item) => item.entry)
}

export function useCommandSearch() {
  const isOpen = useState<boolean>('command-search-open', () => false)
  const index = useState<SearchEntry[]>('command-search-index', () => [])
  const loaded = useState<boolean>('command-search-loaded', () => false)
  const loading = useState<boolean>('command-search-loading', () => false)

  async function ensureIndex() {
    if (loaded.value || loading.value || !import.meta.client) return
    loading.value = true
    try {
      const data = await $fetch<SearchEntry[]>('/search-index.json')
      index.value = Array.isArray(data) ? data : []
      loaded.value = true
    } catch {
      index.value = []
    } finally {
      loading.value = false
    }
  }

  function open() {
    isOpen.value = true
    ensureIndex()
  }

  function close() {
    isOpen.value = false
  }

  function toggle() {
    if (isOpen.value) close()
    else open()
  }

  return { isOpen, index, loaded, loading, ensureIndex, open, close, toggle }
}
