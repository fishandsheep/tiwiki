<template>
  <div v-if="player">
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-edge">
      <div class="ti-hero-glow pointer-events-none absolute inset-0" />
      <div class="relative mx-auto max-w-shell px-3 py-7 sm:px-4 sm:py-10">
        <NuxtLink to="/players" class="inline-flex min-h-10 items-center text-xs text-ink-muted transition-colors hover:text-gold lg:text-sm">
          ← 选手档案
        </NuxtLink>

        <div class="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div class="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/30 bg-bg-card sm:h-20 sm:w-20">
            <img
              v-if="player.avatar"
              v-media-zoom="{ src: player.avatar, alt: player.handle, caption: player.handle, subcaption: player.countryZh || player.country, kind: 'avatar' }"
              :src="player.avatar"
              :alt="player.handle"
              class="h-full w-full object-cover object-top"
            >
            <span v-else class="text-xl font-black text-gold">{{ initials(player.handle) }}</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span v-if="player.championshipCount > 0" class="chip chip-gold">{{ championshipBreakdown }}</span>
              <span v-if="player.isChinaPlayer" class="chip chip-red">🇨🇳 中国选手</span>
              <span v-else-if="player.countryZh" class="chip">{{ player.countryZh }}</span>
              <span v-for="role in player.roles.slice(0, 3)" :key="role" class="chip">{{ role }}</span>
            </div>

            <h1 class="mt-2 text-2xl font-black text-ink-main sm:text-3xl lg:text-4xl">{{ player.handle }}</h1>

            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted sm:text-sm">
              <span v-if="player.aliases.length">社区常称：{{ player.aliases.join(' / ') }}</span>
              <a
                v-if="player.liquipediaUrl"
                :href="player.liquipediaUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-ink-muted transition-colors hover:text-gold"
              >
                Liquipedia <Icon name="external" :size="12" />
              </a>
            </div>
          </div>
        </div>

        <!-- KPI Strip -->
        <dl class="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3">
            <dt class="text-xs text-ink-muted">Ti 参赛届数</dt>
            <dd class="mt-1 font-mono text-xl font-black text-ink-main">{{ player.appearances }}</dd>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3" :class="player.championshipCount > 0 ? 'border-gold/40 bg-gold/5' : ''">
            <dt class="text-xs text-ink-muted">Ti 夺冠</dt>
            <dd class="mt-1 font-mono text-xl font-black" :class="player.championshipCount > 0 ? 'text-gold' : 'text-ink-main'">
              {{ player.championshipCount }}
            </dd>
            <p v-if="player.championshipCount > 0" class="mt-0.5 text-[11px] text-ink-muted">{{ championshipDetailNote }}</p>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3">
            <dt class="text-xs text-ink-muted">历史最佳</dt>
            <dd class="mt-1 text-xl font-black" :class="player.bestRank === 1 ? 'text-gold' : 'text-ink-main'">{{ player.bestPlacement }}</dd>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3">
            <dt class="text-xs text-ink-muted">效力队伍累计奖金</dt>
            <dd class="mt-1 font-mono text-lg font-black text-ink-main sm:text-xl">{{ player.totalTeamPrizeUsd > 0 ? formatUsd(player.totalTeamPrizeUsd) : '—' }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <div class="mx-auto max-w-shell space-y-6 px-3 py-6 sm:px-4 sm:py-8">
      <!-- 历史 ID 关联 -->
      <section v-if="player.relatedPlayers.length" class="card p-4 sm:p-5">
        <p class="text-xs font-medium text-ink-muted">历史比赛 ID 关联（按当届参赛名独立归档）</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <NuxtLink
            v-for="rel in player.relatedPlayers"
            :key="rel.id"
            :to="`/players/${rel.id}`"
            class="inline-flex min-h-10 items-center gap-2 rounded-lg border border-edge bg-bg-subtle px-3 py-1.5 text-sm font-medium text-ink-main transition-colors hover:border-gold/60 hover:text-gold"
          >
            <span>{{ rel.label }}</span>
            <span class="text-xs text-ink-muted">· {{ rel.note }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- 历届 Ti 征程 -->
      <section>
        <SectionTitle title="历届 Ti 征程" />
        <div class="card divide-y divide-edge">
          <div
            v-for="record in player.history"
            :key="`${record.tournamentId}-${record.teamId}`"
            class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-bg-subtle/60"
          >
            <NuxtLink
              :to="`/ti/${record.routeId}`"
              class="w-14 shrink-0 font-black transition-colors hover:text-gold"
              :class="record.rank === 1 ? 'text-gold' : 'text-ink-main'"
            >
              {{ formatTiLabel(record.tiNo) }}
            </NuxtLink>

            <span class="w-11 shrink-0 font-mono text-xs text-ink-muted">{{ record.year }}</span>

            <NuxtLink
              :to="`/teams/${record.teamId}`"
              class="inline-flex min-w-0 flex-1 items-center gap-2 text-sm font-bold transition-colors hover:text-gold"
              :class="record.isChinaTeam ? 'text-gold' : 'text-ink-main'"
            >
              <span class="grid h-7 w-7 shrink-0 place-items-center rounded border border-edge bg-bg-subtle">
                <img v-if="record.teamLogo" :src="record.teamLogo" :alt="`${record.teamName} logo`" class="max-h-5 max-w-5 object-contain" loading="lazy">
                <span v-else class="text-[10px] font-bold text-gold">{{ initials(record.teamName) }}</span>
              </span>
              <span class="truncate">{{ record.teamName }}</span>
            </NuxtLink>

            <span class="chip" :class="record.isCoach ? 'border-gold/30 text-gold' : ''">{{ record.role }}</span>
            <span class="chip" :class="record.rank === 1 ? 'chip-gold' : ''">{{ record.placementLabel }}</span>
            <span class="w-24 shrink-0 text-right font-mono text-xs text-ink-muted">
              {{ record.prizeUsd > 0 ? formatUsd(record.prizeUsd) : '—' }}
            </span>
          </div>
        </div>
      </section>

      <!-- 并肩作战最多的队友 -->
      <section v-if="player.teammates.length">
        <SectionTitle title="并肩作战最多的 Ti 队友" />
        <div class="card divide-y divide-edge sm:grid sm:grid-cols-2 sm:gap-px sm:divide-y-0 sm:bg-edge lg:grid-cols-3">
          <NuxtLink
            v-for="mate in player.teammates"
            :key="mate.playerId"
            :to="`/players/${mate.playerId}`"
            class="flex items-center gap-3 bg-bg-card px-4 py-3 transition-colors hover:bg-bg-subtle"
          >
            <div class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/20 bg-bg-subtle">
              <img v-if="mate.avatar" :src="mate.avatar" :alt="mate.handle" class="h-full w-full object-cover object-top" loading="lazy">
              <span v-else class="text-xs font-bold text-gold">{{ initials(mate.handle) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-bold text-ink-main">{{ mate.handle }}</span>
                <span class="chip text-[10px]">同队 {{ mate.sharedCount }} 届</span>
              </div>
              <p class="mt-0.5 truncate text-xs text-ink-muted">
                {{ mate.sharedTiNos.map((n) => `Ti${n}`).join(' / ') }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatTiLabel, formatUsd, initials } from '~/composables/tiData'

const route = useRoute()
const id = String(route.params.id)
const { data: player } = await usePlayer(id)

if (!player.value) {
  throw createError({ statusCode: 404, statusMessage: '未找到该选手档案', fatal: true })
}

const championshipBreakdown = computed(() => {
  const p = player.value!
  if (p.playerChampionshipCount > 0 && p.coachChampionshipCount > 0) {
    return `${p.championshipCount} 冠（选手 ${p.playerChampionshipCount} · 教练 ${p.coachChampionshipCount}）`
  }
  if (p.coachChampionshipCount > 0) return `教练 ${p.coachChampionshipCount} 冠`
  return `${p.championshipCount} 届 Ti 冠军`
})

const championshipDetailNote = computed(() => {
  const p = player.value!
  const parts: string[] = []
  if (p.playerChampionshipCount > 0) parts.push(`选手 ${p.playerChampionshipCount}`)
  if (p.coachChampionshipCount > 0) parts.push(`教练 ${p.coachChampionshipCount}`)
  return parts.join(' · ')
})

const desc = `${player.value.handle} 在 Dota2 Ti 共参赛 ${player.value.appearances} 届，夺冠 ${player.value.championshipCount} 次，历史最佳成绩 ${player.value.bestPlacement}。`
const canonical = usePageSeo(`${player.value.handle} — 选手档案 — Ti 百科`, desc, `/players/${player.value.id}`)

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: player.value.handle,
      url: canonical,
      nationality: player.value.countryZh || player.value.country || undefined,
      sameAs: player.value.liquipediaUrl ? [player.value.liquipediaUrl] : undefined,
    }),
  }],
})
</script>
