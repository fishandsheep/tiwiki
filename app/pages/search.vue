<template>
  <div class="mx-auto max-w-shell px-4 py-8">
    <header class="mb-6">
      <h1 class="text-2xl font-black text-ink-main sm:text-3xl">全站搜索</h1>
      <p class="mt-1 text-sm text-ink-muted">
        搜索历届赛事、年份、战队、选手及中文外号（如老干爹、雪碧、液体、萧瑟、大爹）。搜索在本地完成，不上传关键词。
      </p>
    </header>

    <label class="relative block">
      <span class="sr-only">搜索 Ti 百科</span>
      <Icon name="search" :size="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
      <input
        ref="inputEl"
        :value="query"
        @input="handleInput"
        @keydown.esc.prevent="clear"
        type="search"
        inputmode="search"
        enterkeyhint="search"
        autocomplete="off"
        spellcheck="false"
        class="min-h-12 w-full rounded-lg border border-edge bg-bg-card py-3 pl-10 pr-16 text-sm text-ink-main placeholder:text-ink-muted/70 focus:border-gold/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
        placeholder="例如：Ti6、Wings、老干爹、雪碧、Ame、萧瑟、2018…"
      >
      <button
        v-if="query"
        type="button"
        class="absolute right-2 top-1/2 inline-flex min-h-10 -translate-y-1/2 items-center rounded px-3 text-xs text-ink-muted hover:text-gold"
        aria-label="清空搜索"
        @click="clear"
      >清空</button>
    </label>

    <!-- 热门检索词 -->
    <div v-if="!needle" class="mt-4">
      <p class="text-xs text-ink-muted">快捷热词</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button
          v-for="term in hotTerms"
          :key="term"
          type="button"
          class="chip min-h-8 cursor-pointer transition-colors hover:border-gold/60 hover:text-gold"
          @click="setQuery(term)"
        >
          {{ term }}
        </button>
      </div>
    </div>

    <!-- 分类筛选 -->
    <div v-else class="mt-4 flex flex-wrap items-center gap-2">
      <button
        v-for="tab in kindTabs"
        :key="tab.key"
        type="button"
        class="chip min-h-8 cursor-pointer transition-colors"
        :class="activeKind === tab.key ? 'chip-gold' : 'hover:border-gold/50 hover:text-ink-main'"
        @click="activeKind = tab.key"
      >
        {{ tab.label }} <span class="font-mono opacity-80">{{ tab.count }}</span>
      </button>
    </div>

    <p aria-live="polite" class="mt-3 text-xs text-ink-muted">
      <template v-if="needle">找到 {{ visibleResults.length }} 条匹配结果</template>
      <template v-else>本地索引已收录 {{ index.length }} 条赛事、战队与选手档案</template>
    </p>

    <div v-if="needle && !visibleResults.length" class="card mt-5 p-8 text-center">
      <p class="text-sm text-ink-muted">没有匹配「{{ query }}」的结果。</p>
      <button
        type="button"
        class="mt-3 rounded-lg border border-edge px-3 py-1.5 text-sm text-ink-main transition-colors hover:border-gold/60"
        @click="clear"
      >清空搜索</button>
    </div>

    <ul v-else-if="visibleResults.length" class="mt-5 grid gap-3 sm:grid-cols-2">
      <li v-for="entry in visibleResults" :key="entry.id">
        <NuxtLink :to="entry.href" class="card card-hover block min-h-24 p-4">
          <div class="flex items-center gap-2">
            <span class="chip">{{ kindLabel[entry.kind] }}</span>
            <span v-if="entry.badge" class="chip" :class="entry.isChina ? 'chip-red' : ''">{{ entry.badge }}</span>
          </div>
          <h2 class="mt-2 font-bold text-ink-main">{{ entry.label }}</h2>
          <p class="mt-1 text-sm text-ink-muted">{{ entry.description }}</p>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { SearchEntry } from '~~/shared/types/ti'
import { rankSearchResults } from '~/composables/useCommandSearch'

const route = useRoute()
const router = useRouter()

const { data: index } = useAsyncData<SearchEntry[]>('static-search-index', () => $fetch('/search-index.json'), {
  default: () => [],
  server: false,
})

const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const activeKind = ref<'all' | 'tournament' | 'team' | 'player'>('all')
const inputEl = ref<HTMLInputElement | null>(null)
const needle = computed(() => query.value.trim().toLowerCase())

const allMatches = computed(() => rankSearchResults(index.value, query.value, 120))
const visibleResults = computed(() => {
  if (activeKind.value === 'all') return allMatches.value.slice(0, 60)
  return allMatches.value.filter((entry) => entry.kind === activeKind.value).slice(0, 60)
})

const kindTabs = computed(() => [
  { key: 'all' as const, label: '全部', count: allMatches.value.length },
  { key: 'tournament' as const, label: '赛事', count: allMatches.value.filter((e) => e.kind === 'tournament').length },
  { key: 'team' as const, label: '战队', count: allMatches.value.filter((e) => e.kind === 'team').length },
  { key: 'player' as const, label: '选手', count: allMatches.value.filter((e) => e.kind === 'player').length },
])

const kindLabel = { tournament: '赛事', team: '战队', player: '选手' } as const
const hotTerms = ['Ti6', 'Ti15', 'Wings', '老干爹', '雪碧', '液体', '萧瑟', 'Yatoro', '大爹', '拳酱']

function setQuery(val: string) {
  query.value = val
  activeKind.value = 'all'
  inputEl.value?.focus()
}

function handleInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value
  activeKind.value = 'all'
}

function clear() {
  query.value = ''
  activeKind.value = 'all'
  inputEl.value?.focus()
}

watch(query, (val) => {
  if (!import.meta.client) return
  const trimmed = val.trim()
  const currentQ = typeof route.query.q === 'string' ? route.query.q : ''
  if (trimmed === currentQ) return
  router.replace({ query: trimmed ? { q: trimmed } : {} })
})

onMounted(() => {
  inputEl.value?.focus()
  if (inputEl.value?.value && !query.value) query.value = inputEl.value.value
})

usePageSeo('全站搜索 — Ti 百科', '搜索 Ti 历届赛事、战队、选手与历史中文外号。', '/search')
</script>
