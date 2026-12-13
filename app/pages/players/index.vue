<template>
  <div class="mx-auto max-w-shell px-3 py-5 sm:px-4 sm:py-8">
    <header v-reveal class="reveal mb-5 sm:mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <span class="chip">共 {{ players.length }} 位选手/教练</span>
        <span class="chip chip-gold">{{ championCount }} 位 Ti 冠军</span>
        <span class="chip chip-red">🇨🇳 {{ chinaCount }} 位中国选手</span>
      </div>
      <h1 class="mt-3 text-2xl font-black text-ink-main sm:text-3xl">选手档案</h1>
      <p class="mt-1 text-sm text-ink-muted">
        覆盖历届 Ti 参赛选手与教练。支持按 ID、中文外号（如萧瑟、大爹、拳酱、奇迹哥、八师傅）、国籍与战队检索。
      </p>
    </header>

    <div class="mb-5 space-y-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label class="relative block flex-1">
          <span class="sr-only">搜索选手或中文外号</span>
          <Icon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            v-model="q"
            type="search"
            inputmode="search"
            autocomplete="off"
            spellcheck="false"
            maxlength="50"
            placeholder="搜索 ID / 外号 / 国籍 / 战队（如 Ame、萧瑟、Yatoro、中国）…"
            class="min-h-11 w-full rounded-lg border border-edge bg-bg-card py-2.5 pl-9 pr-14 text-sm text-ink-main placeholder:text-ink-muted/70 transition-colors focus:border-gold/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/40"
            @keydown.esc.prevent="q = ''"
          >
          <button
            v-if="q"
            type="button"
            class="absolute right-2 top-1/2 inline-flex min-h-9 -translate-y-1/2 items-center rounded px-2.5 text-xs text-ink-muted hover:text-gold"
            @click="q = ''"
          >清空</button>
        </label>

        <div class="flex shrink-0 items-center gap-1.5" role="group" aria-label="排序方式">
          <button
            v-for="opt in sortOptions"
            :key="opt.key"
            type="button"
            class="min-h-10 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="sortBy === opt.key ? 'border-gold/60 bg-gold/10 text-gold' : 'border-edge bg-bg-card text-ink-muted hover:border-gold/40 hover:text-ink-main'"
            @click="sortBy = opt.key"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5" role="group" aria-label="选手筛选">
        <button
          v-for="f in filterOptions"
          :key="f.key"
          type="button"
          class="chip min-h-8 cursor-pointer transition-colors"
          :class="activeFilter === f.key ? (f.key === 'china' ? 'chip-red' : 'chip-gold') : 'hover:border-gold/50 hover:text-ink-main'"
          @click="activeFilter = f.key"
        >
          {{ f.label }}
        </button>
      </div>

      <p aria-live="polite" class="text-xs text-ink-muted">
        匹配 {{ filtered.length }} 位 · 当前展示 {{ visiblePlayers.length }} 位
      </p>
    </div>

    <div v-if="!filtered.length" class="card p-10 text-center">
      <p class="text-sm text-ink-muted">未找到匹配的选手记录。</p>
      <button
        type="button"
        class="mt-3 rounded-lg border border-edge px-3 py-1.5 text-sm text-ink-main transition-colors hover:border-gold/60"
        @click="resetFilters"
      >重置筛选</button>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="player in visiblePlayers"
          :key="player.id"
          :to="`/players/${player.id}`"
          class="card card-hover flex items-start gap-3 p-4"
        >
          <div class="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/25 bg-bg-subtle">
            <img
              v-if="player.avatar"
              :src="player.avatar"
              :alt="player.handle"
              class="h-full w-full object-cover object-top"
              loading="lazy"
            >
            <span v-else class="text-xs font-bold text-gold">{{ initials(player.handle) }}</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <h2 class="min-w-0 truncate text-base font-bold text-ink-main">{{ player.handle }}</h2>
              <span v-if="player.championshipCount > 0" class="chip chip-gold">{{ player.championshipCount }} 冠</span>
              <span v-if="player.isChinaPlayer" class="chip chip-red">🇨🇳</span>
            </div>
            <p class="mt-1 truncate text-xs text-ink-muted">
              {{ [player.countryZh || player.country || '国籍待补', player.roles[0] || '选手', player.latestTeamName].filter(Boolean).join(' · ') }}
            </p>
            <div class="mt-2.5 flex items-center justify-between border-t border-edge pt-2 text-xs">
              <span class="font-mono text-ink-muted">参赛 <strong class="text-ink-main">{{ player.appearances }}</strong> 届</span>
              <span class="font-medium" :class="player.bestRank === 1 ? 'text-gold' : 'text-ink-main'">最佳 {{ player.bestPlacement }}</span>
            </div>
          </div>
        </NuxtLink>
      </div>

      <div v-if="visiblePlayers.length < filtered.length" class="mt-6 text-center">
        <button
          type="button"
          class="inline-flex min-h-11 items-center rounded-lg border border-edge bg-bg-card px-5 py-2 text-sm font-medium text-ink-main transition-colors hover:border-gold/60 hover:text-gold"
          @click="visibleLimit += 60"
        >
          展开更多（剩余 {{ filtered.length - visiblePlayers.length }} 位）
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { initials } from '~/composables/tiData'

const { data: players } = await usePlayers()

const q = ref('')
const activeFilter = ref<'all' | 'champion' | 'china' | 'veteran' | 'coach'>('all')
const sortBy = ref<'titles' | 'appearances' | 'best'>('titles')
const visibleLimit = ref(60)

watch([q, activeFilter, sortBy], () => {
  visibleLimit.value = 60
})

const filterOptions = [
  { key: 'all', label: '全部' },
  { key: 'champion', label: 'Ti 冠军' },
  { key: 'china', label: '🇨🇳 中国选手' },
  { key: 'veteran', label: '5 届以上常青树' },
  { key: 'coach', label: '含教练履历' },
] as const

const sortOptions = [
  { key: 'titles', label: '按冠军' },
  { key: 'appearances', label: '按届数' },
  { key: 'best', label: '按最佳名次' },
] as const

const championCount = computed(() => players.value.filter((p) => p.championshipCount > 0).length)
const chinaCount = computed(() => players.value.filter((p) => p.isChinaPlayer).length)

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase()
  const list = players.value.filter((p) => {
    if (activeFilter.value === 'champion' && p.championshipCount === 0) return false
    if (activeFilter.value === 'china' && !p.isChinaPlayer) return false
    if (activeFilter.value === 'veteran' && p.appearances < 5) return false
    if (activeFilter.value === 'coach' && !p.roles.some((r) => r.includes('教练'))) return false
    if (!needle) return true
    const hay = [
      p.id,
      p.handle,
      p.realName,
      p.country,
      p.countryZh,
      p.latestTeamName,
      ...p.aliases,
      ...p.roles,
    ].join(' ').toLowerCase()
    return hay.includes(needle)
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'appearances') {
      return b.appearances - a.appearances || b.championshipCount - a.championshipCount || (a.bestRank ?? 99) - (b.bestRank ?? 99)
    }
    if (sortBy.value === 'best') {
      return (a.bestRank ?? 99) - (b.bestRank ?? 99) || b.championshipCount - a.championshipCount || b.appearances - a.appearances
    }
    return b.championshipCount - a.championshipCount || b.playerChampionshipCount - a.playerChampionshipCount || b.appearances - a.appearances
  })
})

const visiblePlayers = computed(() => filtered.value.slice(0, visibleLimit.value))

function resetFilters() {
  q.value = ''
  activeFilter.value = 'all'
}

usePageSeo('选手档案 — Ti 百科', '检索历届 Dota2 Ti 全部参赛选手与教练的夺冠次数、历史战绩与搭档记录。', '/players')
</script>
