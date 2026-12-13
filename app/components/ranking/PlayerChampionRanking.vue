<template>
  <div class="card overflow-hidden">
    <div class="border-b border-edge px-3.5 py-3 lg:px-5 lg:py-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 class="text-base font-bold text-ink-main lg:text-lg">冠军数量排行</h3>
          <p class="text-xs text-ink-muted lg:text-sm">
            <template v-if="q || roleFilter !== 'all'">匹配 {{ filteredPlayers.length }} / {{ players.length }} 位 Ti 冠军成员</template>
            <template v-else>已统计 {{ players.length }} 位 Ti 冠军选手与教练（按夺冠次数排序）</template>
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div class="flex items-center gap-1" role="group" aria-label="身份筛选">
            <button
              v-for="f in roleFilters"
              :key="f.key"
              type="button"
              class="chip min-h-8 cursor-pointer transition-colors"
              :class="roleFilter === f.key ? 'chip-gold' : 'hover:border-gold/50 hover:text-ink-main'"
              @click="roleFilter = f.key"
            >
              {{ f.label }}
            </button>
          </div>

          <label class="relative block sm:w-[17rem]">
            <span class="sr-only">搜索冠军选手</span>
            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">
              <Icon name="search" :size="15" />
            </span>
            <input
              ref="inputEl"
              v-model="q"
              type="search"
              inputmode="search"
              enterkeyhint="search"
              autocomplete="off"
              spellcheck="false"
              maxlength="40"
              placeholder="搜索选手 / 国籍 / 战队"
              class="min-h-10 w-full rounded-lg border border-edge bg-bg-card py-2 pl-9 pr-14 text-sm text-ink-main placeholder:text-ink-muted/70 transition-colors focus:border-gold/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/40"
              @keydown.esc.prevent="clear"
            >
            <button
              v-if="q"
              type="button"
              class="absolute right-2 top-1/2 inline-flex min-h-9 -translate-y-1/2 items-center rounded px-2.5 text-xs text-ink-muted transition-colors hover:text-gold"
              aria-label="清空搜索"
              @click="clear"
            >清空</button>
          </label>
        </div>
      </div>
    </div>

    <div v-if="filteredPlayers.length" class="grid gap-px bg-edge md:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="(player, i) in filteredPlayers"
        :key="player.playerId"
        class="relative flex items-start gap-2.5 bg-bg-card px-3.5 py-3.5 lg:gap-3 lg:px-5 lg:py-4"
      >
        <div class="flex w-10 shrink-0 flex-col items-center gap-1.5 lg:w-12 lg:gap-2">
          <span class="font-mono text-xs text-ink-muted">#{{ i + 1 }}</span>
          <div
            class="champion-avatar grid h-10 w-10 place-items-center rounded-full border border-gold/25 text-sm font-bold text-gold lg:h-11 lg:w-11"
            :style="{ background: avatarBg(player.handle) }"
          >
            <img
              v-if="player.avatar"
              v-media-zoom="{ src: player.avatar, alt: player.handle, caption: player.handle, subcaption: nationality(player), kind: 'avatar' }"
              :src="player.avatar"
              :alt="player.handle"
              class="champion-avatar-img"
              loading="lazy"
            >
            <span v-else>{{ initials(player.handle) }}</span>
          </div>
        </div>

        <div class="min-w-0 flex-1 pr-5 lg:pr-6">
          <div class="flex flex-wrap items-center gap-1.5">
            <NuxtLink
              :to="`/players/${player.playerId}`"
              class="min-w-0 max-w-full break-words text-[15px] font-bold leading-5 text-ink-main transition-colors hover:text-gold lg:text-lg"
            >
              {{ player.handle }}
            </NuxtLink>
            <span class="chip chip-gold">{{ displayCount(player) }} 冠</span>
            <span class="chip">{{ nationality(player) }}</span>
          </div>

          <p v-if="roleBreakdown(player)" class="mt-1 text-xs text-ink-muted">
            {{ roleBreakdown(player) }}
          </p>

          <div class="mt-2.5 flex flex-wrap gap-1.5">
            <NuxtLink
              v-for="championship in visibleChampionships(player)"
              :key="`${player.playerId}-${championship.routeId}`"
              :to="`/ti/${championship.routeId}`"
              class="championship-link border-gold/30 bg-gold/10 text-gold hover:border-gold/60 hover:bg-gold/15"
              :title="`${formatTiLabel(championship.tiNo)} (${championship.year}) · ${championship.teamName} · ${championship.role}`"
            >
              <span class="ti-wordmark text-[11px] lg:text-xs">{{ formatTiLabel(championship.tiNo) }}</span>
              <span class="font-mono text-[10px] text-ink-muted">{{ championship.year }}</span>
              <span v-if="championship.isCoach" class="rounded bg-bg-main/70 px-1 py-0.5 text-[9px] text-ink-muted">教</span>
            </NuxtLink>
          </div>
        </div>
        <a
          v-if="player.liquipediaUrl"
          :href="player.liquipediaUrl"
          target="_blank"
          rel="noreferrer"
          class="wiki-link-icon absolute right-3 top-3 lg:right-5 lg:top-4"
          aria-label="打开选手 Liquipedia 页面"
        >
          <Icon name="external" :size="12" />
        </a>
      </article>
    </div>

    <div v-else class="px-3.5 py-8 text-center lg:px-5">
      <p class="text-sm text-ink-muted">未找到匹配的冠军成员。</p>
      <button
        type="button"
        class="mt-3 rounded-lg border border-edge px-3 py-1.5 text-sm text-ink-main transition-colors hover:border-gold/60"
        @click="resetAll"
      >重置筛选</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatTiLabel, initials } from '~/composables/tiData'
import type { PlayerChampionRow } from '~/types/ti'

const props = defineProps<{ players: PlayerChampionRow[] }>()
const q = ref('')
const roleFilter = ref<'all' | 'player' | 'coach'>('all')
const inputEl = ref<HTMLInputElement | null>(null)

const roleFilters = [
  { key: 'all', label: '全部' },
  { key: 'player', label: '仅选手' },
  { key: 'coach', label: '含教练' },
] as const

const searchableText = computed(() => {
  return new Map(
    props.players.map((player) => [
      player.playerId,
      [
        player.handle,
        player.country,
        player.countryZh,
        player.region,
        ...player.championshipYears.map(String),
        ...player.championships.flatMap((c) => [formatTiLabel(c.tiNo), `ti${c.tiNo}`, c.teamName, c.role]),
      ]
        .join(' ')
        .toLowerCase(),
    ]),
  )
})

const filteredPlayers = computed(() => {
  const needle = q.value.trim().toLowerCase()
  const list = props.players.filter((player) => {
    if (roleFilter.value === 'player' && player.playerChampionshipCount === 0) return false
    if (roleFilter.value === 'coach' && player.coachChampionshipCount === 0) return false
    if (!needle) return true
    return searchableText.value.get(player.playerId)?.includes(needle)
  })

  if (roleFilter.value === 'player') {
    return [...list].sort(
      (a, b) => b.playerChampionshipCount - a.playerChampionshipCount || a.handle.localeCompare(b.handle),
    )
  }
  if (roleFilter.value === 'coach') {
    return [...list].sort(
      (a, b) => b.coachChampionshipCount - a.coachChampionshipCount || a.handle.localeCompare(b.handle),
    )
  }
  return list
})

function displayCount(player: PlayerChampionRow) {
  if (roleFilter.value === 'player') return player.playerChampionshipCount
  if (roleFilter.value === 'coach') return player.coachChampionshipCount
  return player.championshipCount
}

function visibleChampionships(player: PlayerChampionRow) {
  if (roleFilter.value === 'player') return player.championships.filter((c) => !c.isCoach)
  if (roleFilter.value === 'coach') return player.championships.filter((c) => c.isCoach)
  return player.championships
}

function roleBreakdown(player: PlayerChampionRow) {
  if (player.playerChampionshipCount > 0 && player.coachChampionshipCount > 0) {
    return `选手 ${player.playerChampionshipCount} 冠 · 教练 ${player.coachChampionshipCount} 冠`
  }
  if (player.coachChampionshipCount > 0) return '教练身份夺冠'
  return ''
}

function avatarBg(seed: string) {
  let hash = 0
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 360
  const variants = [
    'linear-gradient(135deg, rgb(var(--red) / 0.5), rgb(var(--bg-subtle)))',
    'linear-gradient(135deg, rgb(var(--gold) / 0.36), rgb(var(--bg-subtle)))',
    'linear-gradient(135deg, rgb(var(--ember) / 0.42), rgb(var(--bg-subtle)))',
    'linear-gradient(135deg, rgb(var(--teal) / 0.38), rgb(var(--bg-subtle)))',
  ]
  return variants[hash % variants.length]
}

function nationality(player: PlayerChampionRow) {
  return player.countryZh || player.country || player.region || '国籍待补'
}

function clear() {
  q.value = ''
  inputEl.value?.focus()
}

function resetAll() {
  q.value = ''
  roleFilter.value = 'all'
}
</script>

<style scoped>
.champion-avatar {
  overflow: hidden;
}

.champion-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 18%;
}

.championship-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid rgb(var(--border) / 0.9);
  border-radius: 0.5rem;
  background: rgb(var(--bg-subtle) / 0.92);
  padding: 0.35rem 0.55rem;
  font-size: 0.75rem;
  line-height: 1;
  color: rgb(var(--text-main));
  text-decoration: none;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    color 160ms ease;
}

.championship-link:hover {
  border-color: rgb(var(--gold) / 0.6);
  background: rgb(var(--gold) / 0.12);
  color: rgb(var(--gold));
}

.championship-link:focus-visible {
  outline: 1px solid rgb(var(--gold) / 0.72);
  outline-offset: 2px;
}
</style>
