<template>
  <div class="mx-auto max-w-shell px-3 py-5 sm:px-4 sm:py-8">
    <header v-reveal class="reveal mb-5 sm:mb-6">
      <h1 class="text-2xl font-black text-ink-main sm:text-3xl">榜单与纪录</h1>
      <p class="mt-1 text-sm text-ink-muted">
        Ti1–Ti15 冠军选手、王朝战队、奖金池演变、历史总奖金与参赛常青树总览。
      </p>

      <nav aria-label="榜单目录" class="mt-4 flex flex-wrap gap-2">
        <a
          v-for="item in anchors"
          :key="item.href"
          :href="item.href"
          class="chip min-h-8 transition-colors hover:border-gold/60 hover:text-gold"
        >
          {{ item.label }}
        </a>
      </nav>
    </header>

    <div class="space-y-8 sm:space-y-10">
      <!-- 1. 选手冠军榜 -->
      <section id="player-champions" class="scroll-mt-20">
        <SectionTitle title="选手冠军榜" to="/players" />
        <PlayerChampionRanking :players="rankings.playerChampions" />
      </section>

      <!-- 2. 战队冠军榜（王朝墙） -->
      <section id="team-champions" v-reveal class="reveal scroll-mt-20">
        <SectionTitle title="战队夺冠榜" to="/teams" />
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="(team, i) in rankings.teamChampions"
            :key="team.teamId"
            :to="`/teams/${team.teamId}`"
            class="card card-hover flex items-start gap-3 p-4"
            :class="i === 0 ? 'border-gold/50 bg-gold/5' : ''"
          >
            <div class="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-edge bg-bg-subtle">
              <img
                v-if="team.teamLogo"
                :src="team.teamLogo"
                :alt="`${team.teamName} logo`"
                class="max-h-9 max-w-9 object-contain"
                loading="lazy"
              >
              <span v-else class="text-xs font-bold text-gold">{{ initials(team.teamName) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <h3 class="truncate text-base font-black text-ink-main">{{ team.teamName }}</h3>
                <span class="chip chip-gold">{{ team.championshipCount }} 冠</span>
                <span v-if="team.isChinaTeam" class="chip chip-red">🇨🇳</span>
              </div>
              <p class="mt-1 font-mono text-xs text-gold/90">
                {{ team.championTiNos.map((n) => `Ti${n}`).join(' · ') }}
              </p>
              <p class="mt-1.5 text-xs text-ink-muted">
                参赛 {{ team.appearances }} 届 · 累计 <span class="font-mono text-ink-main">{{ formatUsd(team.totalPrizeUsd) }}</span>
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- 3. 奖金池趋势 + 排行 -->
      <section id="prize-pools" v-reveal class="reveal scroll-mt-20 space-y-4">
        <SectionTitle title="奖金池演变与排行" />
        <PrizePoolTrend :prize-pools="rankings.prizePools" />
        <PrizePoolRanking :prize-pools="rankings.prizePools" />
      </section>

      <!-- 4. 战队历史 Ti 总奖金榜 -->
      <section id="team-earnings" v-reveal class="reveal scroll-mt-20">
        <SectionTitle title="战队 Ti 历史总奖金榜（Top 20）" to="/teams" />
        <div class="card divide-y divide-edge">
          <NuxtLink
            v-for="(team, i) in rankings.teamEarnings"
            :key="team.teamId"
            :to="`/teams/${team.teamId}`"
            class="flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-bg-subtle/60 sm:px-4"
          >
            <span class="w-6 shrink-0 text-center font-mono text-xs" :class="i < 3 ? 'font-bold text-gold' : 'text-ink-muted'">{{ i + 1 }}</span>
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded border border-edge bg-bg-subtle">
              <img v-if="team.teamLogo" :src="team.teamLogo" :alt="`${team.teamName} logo`" class="max-h-6 max-w-6 object-contain" loading="lazy">
              <span v-else class="text-[10px] font-bold text-gold">{{ initials(team.teamName) }}</span>
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="truncate text-sm font-bold text-ink-main">{{ team.teamName }}</span>
                <span v-if="team.isChinaTeam" class="chip chip-red text-[10px]">🇨🇳</span>
                <span v-if="team.championshipCount > 0" class="chip chip-gold text-[10px]">{{ team.championshipCount }} 冠</span>
              </div>
              <p class="text-xs text-ink-muted">参赛 {{ team.appearances }} 届 · 最佳 {{ team.bestPlacement }}</p>
            </div>
            <span class="shrink-0 font-mono text-xs font-bold text-ink-main sm:text-sm">{{ formatUsd(team.totalPrizeUsd) }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- 5. 参赛常青树榜 -->
      <section id="ironmen" v-reveal class="reveal scroll-mt-20">
        <SectionTitle title="Ti 参赛次数榜（Top 20）" to="/players" />
        <div class="card divide-y divide-edge sm:grid sm:grid-cols-2 sm:gap-px sm:divide-y-0 sm:bg-edge">
          <NuxtLink
            v-for="(p, i) in rankings.playerAppearances"
            :key="p.playerId"
            :to="`/players/${p.playerId}`"
            class="flex items-center gap-3 bg-bg-card px-4 py-3 transition-colors hover:bg-bg-subtle/60"
          >
            <span class="w-6 shrink-0 text-center font-mono text-xs" :class="i < 3 ? 'font-bold text-gold' : 'text-ink-muted'">{{ i + 1 }}</span>
            <div class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-gold/20 bg-bg-subtle">
              <img v-if="p.avatar" :src="p.avatar" :alt="p.handle" class="h-full w-full object-cover object-top" loading="lazy">
              <span v-else class="text-xs font-bold text-gold">{{ initials(p.handle) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="truncate text-sm font-bold text-ink-main">{{ p.handle }}</span>
                <span v-if="p.championshipCount > 0" class="chip chip-gold text-[10px]">{{ p.championshipCount }} 冠</span>
              </div>
              <p class="truncate text-xs text-ink-muted">
                {{ [p.countryZh || p.country, `最佳 ${p.bestPlacement}`, p.latestTeamName].filter(Boolean).join(' · ') }}
              </p>
            </div>
            <span class="shrink-0 font-mono text-sm font-black text-ink-main">{{ p.appearances }} <span class="font-sans text-xs font-normal text-ink-muted">届</span></span>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatUsd, initials } from '~/composables/tiData'

const { data: rankings } = await useRankings()

const anchors = [
  { href: '#player-champions', label: '选手冠军榜' },
  { href: '#team-champions', label: '战队夺冠榜' },
  { href: '#prize-pools', label: '奖金池趋势' },
  { href: '#team-earnings', label: '战队总奖金榜' },
  { href: '#ironmen', label: '参赛次数榜' },
]

usePageSeo('榜单与纪录 — Ti 百科', '查看 Dota2 Ti 历届冠军选手、王朝战队、奖金池趋势、历史总奖金与参赛常青树榜单。', '/rankings')
</script>
