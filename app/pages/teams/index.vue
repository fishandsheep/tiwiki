<template>
  <div class="mx-auto max-w-shell px-3 py-5 sm:px-4 sm:py-8">
    <header v-reveal class="reveal mb-5 sm:mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <span class="chip">共 {{ teams.length }} 支战队</span>
        <span class="chip chip-gold">{{ championTeamsCount }} 支冠军战队</span>
        <span class="chip chip-red">🇨🇳 {{ chinaTeamsCount }} 支中国战队</span>
      </div>
      <h1 class="mt-3 text-2xl font-black text-ink-main sm:text-3xl">战队档案</h1>
      <p class="mt-1 text-sm text-ink-muted">
        收录 Ti1–Ti15 全部正赛参赛战队。支持按队名、中文外号（如老干爹、雪碧、液体、护国神翼）与赛区筛选。
      </p>
    </header>

    <!-- 筛选与排序 -->
    <div class="mb-5 space-y-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label class="relative block flex-1">
          <span class="sr-only">搜索战队或中文简称</span>
          <Icon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            v-model="q"
            type="search"
            inputmode="search"
            autocomplete="off"
            spellcheck="false"
            maxlength="50"
            placeholder="搜索队名 / 外号（如 PSG.LGD、雪碧、液体、Wings）…"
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

      <div class="flex flex-wrap gap-1.5" role="group" aria-label="赛区与标签筛选">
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
        显示 {{ filtered.length }} / {{ teams.length }} 支战队
      </p>
    </div>

    <div v-if="!filtered.length" class="card p-10 text-center">
      <p class="text-sm text-ink-muted">没有匹配的战队记录。</p>
      <button
        type="button"
        class="mt-3 rounded-lg border border-edge px-3 py-1.5 text-sm text-ink-main transition-colors hover:border-gold/60"
        @click="resetFilters"
      >重置筛选</button>
    </div>

    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <NuxtLink
        v-for="team in filtered"
        :key="team.id"
        :to="`/teams/${team.id}`"
        class="card card-hover flex flex-col justify-between p-4"
      >
        <div class="flex items-start gap-3">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-edge bg-bg-subtle">
            <img
              v-if="team.logo"
              :src="team.logo"
              :alt="`${team.name} logo`"
              class="max-h-9 max-w-9 object-contain"
              loading="lazy"
            >
            <span v-else class="text-xs font-bold text-gold">{{ initials(team.name) }}</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <h2 class="min-w-0 truncate text-base font-bold text-ink-main">{{ team.name }}</h2>
              <span v-if="team.championshipCount > 0" class="chip chip-gold">{{ team.championshipCount }} 冠</span>
            </div>
            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <span v-if="team.isChinaTeam" class="chip chip-red">🇨🇳 中国</span>
              <span v-else-if="team.region" class="chip">{{ team.region }}</span>
              <span v-if="team.aliases.length" class="truncate text-xs text-ink-muted">
                {{ team.aliases.slice(0, 2).join(' / ') }}
              </span>
            </div>
          </div>
        </div>

        <dl class="mt-4 grid grid-cols-3 gap-2 border-t border-edge pt-3 text-xs">
          <div>
            <dt class="text-ink-muted">参赛</dt>
            <dd class="mt-0.5 font-mono font-bold text-ink-main">{{ team.appearances }} 届</dd>
          </div>
          <div>
            <dt class="text-ink-muted">最佳</dt>
            <dd class="mt-0.5 font-bold" :class="team.bestRank === 1 ? 'text-gold' : 'text-ink-main'">{{ team.bestPlacement }}</dd>
          </div>
          <div class="text-right">
            <dt class="text-ink-muted">Ti 总奖金</dt>
            <dd class="mt-0.5 font-mono font-bold text-ink-main">{{ team.totalPrizeUsd > 0 ? formatShortUsd(team.totalPrizeUsd) : '—' }}</dd>
          </div>
        </dl>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatShortUsd, initials } from '~/composables/tiData'

const { data: teams } = await useTeams()

const q = ref('')
const activeFilter = ref<'all' | 'china' | 'champion' | '欧洲' | '独联体' | '北美' | '东南亚' | '南美'>('all')
const sortBy = ref<'titles' | 'appearances' | 'prize'>('titles')

const filterOptions = [
  { key: 'all', label: '全部' },
  { key: 'china', label: '🇨🇳 中国战队' },
  { key: 'champion', label: '冠军战队' },
  { key: '欧洲', label: '欧洲' },
  { key: '独联体', label: '独联体' },
  { key: '北美', label: '北美' },
  { key: '东南亚', label: '东南亚' },
  { key: '南美', label: '南美' },
] as const

const sortOptions = [
  { key: 'titles', label: '按冠军' },
  { key: 'appearances', label: '按参赛' },
  { key: 'prize', label: '按总奖金' },
] as const

const championTeamsCount = computed(() => teams.value.filter((t) => t.championshipCount > 0).length)
const chinaTeamsCount = computed(() => teams.value.filter((t) => t.isChinaTeam).length)

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase()
  const list = teams.value.filter((team) => {
    if (activeFilter.value === 'china' && !team.isChinaTeam) return false
    if (activeFilter.value === 'champion' && team.championshipCount === 0) return false
    if (
      activeFilter.value !== 'all'
      && activeFilter.value !== 'china'
      && activeFilter.value !== 'champion'
      && team.region !== activeFilter.value
    ) {
      return false
    }
    if (!needle) return true
    const hay = [team.id, team.name, team.nameZh, team.region, ...team.aliases].join(' ').toLowerCase()
    return hay.includes(needle)
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'prize') {
      return b.totalPrizeUsd - a.totalPrizeUsd || b.championshipCount - a.championshipCount
    }
    if (sortBy.value === 'appearances') {
      return b.appearances - a.appearances || b.championshipCount - a.championshipCount || b.totalPrizeUsd - a.totalPrizeUsd
    }
    return b.championshipCount - a.championshipCount || b.appearances - a.appearances || b.totalPrizeUsd - a.totalPrizeUsd
  })
})

function resetFilters() {
  q.value = ''
  activeFilter.value = 'all'
}

usePageSeo('战队档案 — Ti 百科', '浏览历届 Dota2 Ti 全部参赛战队、冠军记录、历史总奖金与参赛阵容。', '/teams')
</script>
