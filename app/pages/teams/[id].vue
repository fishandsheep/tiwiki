<template>
  <div v-if="team">
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-edge">
      <div class="ti-hero-glow pointer-events-none absolute inset-0" />
      <div class="relative mx-auto max-w-shell px-3 py-7 sm:px-4 sm:py-10">
        <NuxtLink to="/teams" class="inline-flex min-h-10 items-center text-xs text-ink-muted transition-colors hover:text-gold lg:text-sm">
          ← 战队档案
        </NuxtLink>

        <div class="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div class="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-edge bg-bg-card sm:h-20 sm:w-20">
            <img
              v-if="team.logo"
              v-media-zoom="{ src: team.logo, alt: `${team.name} logo`, caption: team.name, subcaption: team.region, kind: 'logo' }"
              :src="team.logo"
              :alt="`${team.name} logo`"
              class="max-h-14 max-w-14 object-contain sm:max-h-16 sm:max-w-16"
            >
            <span v-else class="text-xl font-black text-gold">{{ initials(team.name) }}</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span v-if="team.championshipCount > 0" class="chip chip-gold">{{ team.championshipCount }} 届 Ti 冠军</span>
              <span v-if="team.isChinaTeam" class="chip chip-red">🇨🇳 中国战队</span>
              <span v-else-if="team.region" class="chip">{{ team.region }}</span>
            </div>
            <h1 class="mt-2 text-2xl font-black text-ink-main sm:text-3xl lg:text-4xl">{{ team.name }}</h1>
            <div v-if="team.aliases.length || team.liquipediaUrl" class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted sm:text-sm">
              <span v-if="team.aliases.length">别称：{{ team.aliases.join(' / ') }}</span>
              <a
                v-if="team.liquipediaUrl"
                :href="team.liquipediaUrl"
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
            <dt class="text-xs text-ink-muted">参赛届数</dt>
            <dd class="mt-1 font-mono text-xl font-black text-ink-main">{{ team.appearances }}</dd>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3" :class="team.championshipCount > 0 ? 'border-gold/40 bg-gold/5' : ''">
            <dt class="text-xs text-ink-muted">Ti 冠军</dt>
            <dd class="mt-1 font-mono text-xl font-black" :class="team.championshipCount > 0 ? 'text-gold' : 'text-ink-main'">{{ team.championshipCount }}</dd>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3">
            <dt class="text-xs text-ink-muted">历史最佳</dt>
            <dd class="mt-1 text-xl font-black" :class="team.bestRank === 1 ? 'text-gold' : 'text-ink-main'">{{ team.bestPlacement }}</dd>
          </div>
          <div class="rounded-xl border border-edge bg-bg-card/85 px-4 py-3">
            <dt class="text-xs text-ink-muted">Ti 累计奖金</dt>
            <dd class="mt-1 font-mono text-lg font-black text-ink-main sm:text-xl">{{ team.totalPrizeUsd > 0 ? formatUsd(team.totalPrizeUsd) : '—' }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <div class="mx-auto max-w-shell space-y-6 px-3 py-6 sm:px-4 sm:py-8">
      <!-- 简介或体系关联 -->
      <section v-if="team.descriptionZh || team.relatedTeams.length" class="card space-y-4 p-4 sm:p-5">
        <p v-if="team.descriptionZh" class="max-w-prose text-sm leading-7 text-ink-muted sm:text-base">{{ team.descriptionZh }}</p>
        <div v-if="team.relatedTeams.length">
          <p class="text-xs font-medium text-ink-muted">体系关联条目（历史赛年名称独立归档，不合并记录）</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <NuxtLink
              v-for="rel in team.relatedTeams"
              :key="rel.id"
              :to="`/teams/${rel.id}`"
              class="inline-flex min-h-10 items-center gap-2 rounded-lg border border-edge bg-bg-subtle px-3 py-1.5 text-sm font-medium text-ink-main transition-colors hover:border-gold/60 hover:text-gold"
            >
              <img v-if="rel.logo" :src="rel.logo" :alt="`${rel.label} logo`" class="h-5 w-5 object-contain" loading="lazy">
              <span>{{ rel.label }}</span>
              <span class="text-xs text-ink-muted">· {{ rel.note }}</span>
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- 历届 Ti 战绩与阵容 -->
      <section>
        <SectionTitle title="历届 Ti 战绩与阵容" />
        <div class="space-y-3">
          <article
            v-for="record in team.history"
            :key="record.tournamentId"
            class="card overflow-hidden"
            :class="record.rank === 1 ? 'border-gold/45' : ''"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-4 py-3" :class="record.rank === 1 ? 'bg-gold/6' : ''">
              <div class="flex flex-wrap items-center gap-2.5">
                <NuxtLink :to="`/ti/${record.routeId}`" class="ti-wordmark text-xl hover:opacity-85">
                  {{ formatTiLabel(record.tiNo) }}
                </NuxtLink>
                <span class="text-xs text-ink-muted">{{ record.year }} · {{ record.city }}</span>
                <span v-if="record.inviteType" class="chip text-[10px]">{{ record.inviteType }}</span>
              </div>
              <div class="flex items-center gap-2.5">
                <span class="chip" :class="record.rank === 1 ? 'chip-gold' : ''">{{ record.placementLabel }}</span>
                <span class="font-mono text-xs font-medium text-ink-main sm:text-sm">
                  {{ record.prizeUsd > 0 ? formatUsd(record.prizeUsd) : '—' }}
                </span>
                <NuxtLink :to="`/ti/${record.routeId}#roster-${team.id}`" class="text-xs text-ink-muted transition-colors hover:text-gold">
                  当届详情 →
                </NuxtLink>
              </div>
            </div>

            <div v-if="record.players.length" class="px-4 py-3">
              <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                <li v-for="player in record.players" :key="`${record.tournamentId}-${player.playerId}`">
                  <NuxtLink
                    :to="`/players/${player.playerId}`"
                    class="flex items-center gap-2 rounded-lg border border-edge bg-bg-subtle/70 px-2.5 py-2 transition-colors hover:border-gold/55"
                  >
                    <div class="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/20 bg-bg-card">
                      <img v-if="player.avatar" :src="player.avatar" :alt="player.handle" class="h-full w-full object-cover" loading="lazy">
                      <span v-else class="text-[10px] font-bold text-gold">{{ initials(player.handle) }}</span>
                    </div>
                    <div class="min-w-0">
                      <p class="truncate text-xs font-bold text-ink-main sm:text-sm">{{ player.handle }}</p>
                      <p class="truncate text-[11px] text-ink-muted">{{ player.role }}</p>
                    </div>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </article>
        </div>
      </section>

      <!-- 代表选手 -->
      <section v-if="team.notablePlayers.length">
        <SectionTitle title="历届代表选手" />
        <div class="card divide-y divide-edge sm:grid sm:grid-cols-2 sm:gap-px sm:divide-y-0 sm:bg-edge lg:grid-cols-3">
          <NuxtLink
            v-for="p in team.notablePlayers.slice(0, 18)"
            :key="p.playerId"
            :to="`/players/${p.playerId}`"
            class="flex items-center gap-3 bg-bg-card px-4 py-3 transition-colors hover:bg-bg-subtle"
          >
            <div class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/20 bg-bg-subtle">
              <img v-if="p.avatar" :src="p.avatar" :alt="p.handle" class="h-full w-full object-cover" loading="lazy">
              <span v-else class="text-xs font-bold text-gold">{{ initials(p.handle) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span class="truncate text-sm font-bold text-ink-main">{{ p.handle }}</span>
                <span v-if="p.titlesWithTeam > 0" class="chip chip-gold text-[10px]">{{ p.titlesWithTeam }} 冠</span>
              </div>
              <p class="mt-0.5 truncate text-xs text-ink-muted">
                效力 {{ p.appearances }} 届 · {{ p.tiNos.map((n) => `Ti${n}`).join(' / ') }}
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
const { data: team } = await useTeam(id)

if (!team.value) {
  throw createError({ statusCode: 404, statusMessage: '未找到该战队档案', fatal: true })
}

const desc = `${team.value.name} 在 Dota2 Ti 共参赛 ${team.value.appearances} 届，历史最佳成绩 ${team.value.bestPlacement}${team.value.totalPrizeUsd > 0 ? `，累计奖金 ${formatUsd(team.value.totalPrizeUsd)}` : ''}。`
const canonical = usePageSeo(`${team.value.name} — 战队档案 — Ti 百科`, desc, `/teams/${team.value.id}`)

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SportsOrganization',
      name: team.value.name,
      url: canonical,
      sport: 'Dota 2',
      sameAs: team.value.liquipediaUrl ? [team.value.liquipediaUrl] : undefined,
    }),
  }],
})
</script>
