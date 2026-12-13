<template>
  <div class="mx-auto max-w-shell px-4 py-8">
    <header v-reveal class="reveal mb-6">
      <h1 class="text-2xl font-black text-ink-main sm:text-3xl">历届赛事</h1>
      <p class="mt-1 text-sm text-ink-muted">Dota2 国际邀请赛 Ti1 到 Ti{{ maxNo }}（含 2020 年取消存档）</p>
    </header>

    <!-- 搜索与筛选 -->
    <div class="mb-6 space-y-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label class="relative block flex-1">
          <span class="sr-only">搜索 Ti / 战队</span>
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">
            <Icon name="search" :size="16" />
          </span>
          <input
            ref="inputEl"
            v-model="q"
            type="search"
            inputmode="search"
            enterkeyhint="search"
            autocomplete="off"
            spellcheck="false"
            maxlength="60"
            placeholder="搜索届号 / 年份 / 城市 / 冠军 / 参赛战队…"
            class="min-h-11 w-full rounded-lg border border-edge bg-bg-card py-2.5 pl-9 pr-16 text-sm text-ink-main placeholder:text-ink-muted/70 transition-colors focus:border-gold/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/40"
            @keydown.esc.prevent="clear"
          />
          <button
            v-if="q"
            type="button"
            class="absolute right-2 top-1/2 inline-flex min-h-10 -translate-y-1/2 items-center rounded px-3 py-1 text-xs text-ink-muted transition-colors hover:text-gold"
            aria-label="清空搜索"
            @click="clear"
          >清空</button>
        </label>

        <div class="flex shrink-0 items-center gap-1.5" role="group" aria-label="排序方式">
          <button
            type="button"
            class="min-h-10 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="sortBy === 'year' ? 'border-gold/60 bg-gold/10 text-gold' : 'border-edge bg-bg-card text-ink-muted hover:border-gold/40 hover:text-ink-main'"
            @click="sortBy = 'year'"
          >按年份</button>
          <button
            type="button"
            class="min-h-10 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="sortBy === 'prize' ? 'border-gold/60 bg-gold/10 text-gold' : 'border-edge bg-bg-card text-ink-muted hover:border-gold/40 hover:text-ink-main'"
            @click="sortBy = 'prize'"
          >按奖金池</button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5" role="group" aria-label="赛事筛选">
        <button
          v-for="f in filterOptions"
          :key="f.key"
          type="button"
          class="chip min-h-8 cursor-pointer transition-colors"
          :class="activeFilter === f.key ? (f.key.startsWith('china') ? 'chip-red' : 'chip-gold') : 'hover:border-gold/50 hover:text-ink-main'"
          @click="activeFilter = f.key"
        >
          {{ f.label }}
        </button>
      </div>

      <p aria-live="polite" class="text-xs text-ink-muted">
        <template v-if="q || activeFilter !== 'all'">匹配 {{ filtered.length }} / {{ tournaments.length }} 届 · 按 <kbd class="rounded border border-edge px-1 font-mono">/</kbd> 聚焦</template>
        <template v-else>共 {{ tournaments.length }} 条档案（{{ officialCount }} 届正赛）· 按 <kbd class="rounded border border-edge px-1 font-mono">/</kbd> 快速搜索</template>
      </p>
    </div>

    <!-- 空结果 -->
    <div v-if="!filtered.length" class="card p-10 text-center">
      <p class="text-sm text-ink-muted">未找到匹配的赛事记录。</p>
      <button
        type="button"
        class="mt-3 rounded-lg border border-edge px-3 py-1.5 text-sm text-ink-main transition-colors hover:border-gold/60"
        @click="resetAll"
      >重置筛选</button>
    </div>

    <!-- 列表 -->
    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <TiCard
        v-for="(t, i) in filtered"
        :key="t.id"
        v-reveal
        :style="{ '--i': Math.min(i, 6) }"
        :tournament="t"
        :best-china-rank="t.bestChinaRank"
        :best-china-placement="t.bestChinaPlacement"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: tournaments } = await useTournaments()
const officialCount = computed(() => tournaments.value.filter((t) => t.status !== 'cancelled').length)
const maxNo = computed(() => {
  const numbered = tournaments.value.filter((t) => t.status !== 'cancelled')
  return numbered.length ? Math.max(...numbered.map((t) => t.tiNo)) : 15
})

const q = ref('')
const activeFilter = ref<'all' | 'china-champ' | 'china-final' | '10m-era' | 'cancelled'>('all')
const sortBy = ref<'year' | 'prize'>('year')
const inputEl = ref<HTMLInputElement | null>(null)

const filterOptions = [
  { key: 'all', label: '全部' },
  { key: 'china-champ', label: '🇨🇳 中国夺冠' },
  { key: 'china-final', label: '🇨🇳 中国进决赛' },
  { key: '10m-era', label: '千万美元时代' },
  { key: 'cancelled', label: '取消存档' },
] as const

const haystack = computed(() => {
  return new Map(
    tournaments.value.map((t) => {
      const teams = t.participantTeamNames.join(' ')
      return [
        t.id,
        [t.tiNo, `ti${t.tiNo}`, t.year, t.city, t.country, t.name, t.nameZh, t.champion, t.runnerUp, teams]
          .join(' ')
          .toLowerCase(),
      ]
    }),
  )
})

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase()
  const list = tournaments.value.filter((t) => {
    if (activeFilter.value === 'china-champ' && t.bestChinaRank !== 1) return false
    if (activeFilter.value === 'china-final' && !(t.bestChinaRank === 1 || t.bestChinaRank === 2)) return false
    if (activeFilter.value === '10m-era' && !(t.prizePoolUsd && t.prizePoolUsd >= 10_000_000)) return false
    if (activeFilter.value === 'cancelled' && t.status !== 'cancelled') return false
    if (!needle) return true
    return haystack.value.get(t.id)?.includes(needle)
  })

  if (sortBy.value === 'prize') {
    return [...list].sort((a, b) => (b.prizePoolUsd || 0) - (a.prizePoolUsd || 0) || b.year - a.year)
  }
  return list
})

function clear() {
  q.value = ''
  inputEl.value?.focus()
}

function resetAll() {
  q.value = ''
  activeFilter.value = 'all'
  sortBy.value = 'year'
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
  const el = e.target as HTMLElement
  if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
  e.preventDefault()
  inputEl.value?.focus()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

usePageSeo('历届赛事 — Ti 百科', '浏览 Ti1 至今的赛事档案、冠军、奖金与中国战队成绩。', '/ti')
</script>
