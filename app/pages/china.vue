<template>
  <div class="mx-auto max-w-shell px-3 py-5 sm:px-4 sm:py-8">
    <header v-reveal class="reveal mb-6">
      <span class="chip chip-red">🇨🇳 中国战队专题</span>
      <h1 class="mt-3 text-2xl font-black text-ink-main sm:text-3xl">中国战队的 Ti 征程</h1>
      <p class="mt-1 max-w-2xl text-sm text-ink-muted">
        从 Ti2 Invictus Gaming 首夺不朽盾，到 Ti4 包揽冠亚军、Ti6 Wings 护国神翼，再到上海主场的跌宕起伏——用完整数据还原中国 Dota 的每一届 Ti。
      </p>

      <!-- KPI Strip -->
      <dl class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div class="rounded-xl border border-gold/40 bg-gold/5 px-4 py-3">
          <dt class="text-xs text-ink-muted">不朽盾冠军</dt>
          <dd class="mt-1 font-mono text-2xl font-black text-gold">{{ chronicle.totalTitles }}</dd>
          <p class="mt-0.5 text-[11px] text-ink-muted">Ti2 · Ti4 · Ti6</p>
        </div>
        <div class="rounded-xl border border-edge bg-bg-card px-4 py-3">
          <dt class="text-xs text-ink-muted">亚军次数</dt>
          <dd class="mt-1 font-mono text-2xl font-black text-ink-main">{{ chronicle.totalRunnerUps }}</dd>
          <p class="mt-0.5 text-[11px] text-ink-muted">距盾一步之遥</p>
        </div>
        <div class="rounded-xl border border-edge bg-bg-card px-4 py-3">
          <dt class="text-xs text-ink-muted">前四名人次</dt>
          <dd class="mt-1 font-mono text-2xl font-black text-ink-main">{{ chronicle.totalTop4Finishes }}</dd>
          <p class="mt-0.5 text-[11px] text-ink-muted">共 {{ chronicle.totalTeamEntries }} 队次参赛</p>
        </div>
        <div class="rounded-xl border border-edge bg-bg-card px-4 py-3">
          <dt class="text-xs text-ink-muted">累计 Ti 总奖金</dt>
          <dd class="mt-1 font-mono text-xl font-black text-ink-main sm:text-2xl">{{ formatShortUsd(chronicle.totalChinaPrizeUsd) }}</dd>
          <p class="mt-0.5 font-mono text-[11px] text-ink-muted">{{ formatUsd(chronicle.totalChinaPrizeUsd) }}</p>
        </div>
      </dl>
    </header>

    <!-- 三座不朽盾高光 -->
    <section v-if="chronicle.champions.length" class="mb-8">
      <SectionTitle title="中国冠军展柜" />
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <article
          v-for="(c, i) in chronicle.champions"
          :key="c.tiNo"
          v-reveal
          :style="{ '--i': i }"
          class="card reveal flex flex-col justify-between border-gold/45 bg-gold/5 p-4 sm:p-5"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div>
                <NuxtLink :to="`/ti/${c.routeId}`" class="ti-wordmark text-3xl hover:opacity-85">
                  {{ formatTiLabel(c.tiNo) }}
                </NuxtLink>
                <p class="mt-1 font-mono text-xs text-ink-muted">{{ c.year }} · {{ c.city }}</p>
              </div>
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-gold/30 bg-bg-card">
                <img v-if="c.bestTeamLogo" :src="c.bestTeamLogo" :alt="`${c.bestTeamName} logo`" class="max-h-9 max-w-9 object-contain" loading="lazy">
                <span v-else class="text-xs font-bold text-gold">{{ initials(c.bestTeamName) }}</span>
              </div>
            </div>

            <NuxtLink :to="`/teams/${c.bestTeamId}`" class="mt-3 block text-lg font-black text-ink-main transition-colors hover:text-gold">
              {{ c.bestTeamName }}
            </NuxtLink>
            <p class="mt-1.5 text-xs leading-6 text-ink-muted">{{ c.summary }}</p>
          </div>

          <div v-if="c.championRoster?.length" class="mt-4 border-t border-edge pt-3">
            <p class="text-[11px] text-ink-muted">夺冠阵容</p>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="p in c.championRoster"
                :key="p.playerId"
                :to="`/players/${p.playerId}`"
                class="chip transition-colors hover:border-gold/60 hover:text-gold"
              >
                {{ p.handle }}
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 历届最佳名次走势图 -->
    <section v-if="chronologicalEditions.length" v-reveal class="reveal mb-8">
      <SectionTitle title="历届中国最佳名次走势" />
      <div class="card p-4 sm:p-5">
        <p class="mb-3 text-xs text-ink-muted">
          <template v-if="hoveredEdition">
            <strong class="text-gold">{{ formatTiLabel(hoveredEdition.tiNo) }}</strong>（{{ hoveredEdition.year }}）·
            {{ hoveredEdition.bestTeamName }} · <span class="text-ink-main">{{ hoveredEdition.bestPlacement }}</span> ·
            共 {{ hoveredEdition.chinaTeamCount }} 支中国战队
          </template>
          <template v-else>
            纵轴越靠上代表名次越高（顶线为冠军），悬停或点击节点直达当届档案
          </template>
        </p>
        <div class="scroll-x overflow-x-auto">
          <svg
            :viewBox="`0 0 ${chartW} ${chartH}`"
            class="h-52 min-w-[580px] w-full"
            role="img"
            aria-label="历届中国战队最佳名次走势折线图"
            @mouseleave="hoveredEdition = null"
          >
            <g v-for="guide in rankGuides" :key="guide.rank">
              <line
                :x1="pad.l"
                :y1="rankY(guide.rank)"
                :x2="chartW - pad.r"
                :y2="rankY(guide.rank)"
                stroke="rgb(var(--border) / 0.45)"
                stroke-dasharray="3 3"
              />
              <text
                :x="pad.l - 6"
                :y="rankY(guide.rank) + 3"
                text-anchor="end"
                fill="rgb(var(--text-muted))"
                style="font-size: 9px"
              >{{ guide.label }}</text>
            </g>

            <polyline
              fill="none"
              stroke="rgb(var(--red-bright) / 0.85)"
              stroke-width="2"
              stroke-linejoin="round"
              :points="linePoints"
            />

            <g
              v-for="(ed, i) in chronologicalEditions"
              :key="ed.tiNo"
              class="cursor-pointer"
              tabindex="0"
              role="link"
              :aria-label="`${formatTiLabel(ed.tiNo)} ${ed.bestTeamName} ${ed.bestPlacement}`"
              @mouseenter="hoveredEdition = ed"
              @focus="hoveredEdition = ed"
              @click="navigateTo(`/ti/${ed.routeId}`)"
              @keydown.enter.prevent="navigateTo(`/ti/${ed.routeId}`)"
            >
              <circle
                :cx="pointX(i)"
                :cy="rankY(ed.bestRank)"
                :r="ed.bestRank === 1 ? 6 : 4.5"
                :fill="ed.bestRank === 1 ? 'rgb(var(--gold))' : 'rgb(var(--red-bright))'"
                stroke="rgb(var(--bg-card))"
                stroke-width="2"
              >
                <title>{{ formatTiLabel(ed.tiNo) }} ({{ ed.year }}) · {{ ed.bestTeamName }} · {{ ed.bestPlacement }}</title>
              </circle>
              <text
                :x="pointX(i)"
                :y="chartH - 8"
                text-anchor="middle"
                fill="rgb(var(--text-muted))"
                style="font-size: 10px"
              >{{ formatTiLabel(ed.tiNo) }}</text>
            </g>
          </svg>
        </div>
      </div>
    </section>

    <!-- 历届中国完整战绩 -->
    <section v-reveal class="reveal">
      <SectionTitle title="历届中国战队完整战绩" />
      <div class="space-y-3">
        <article
          v-for="ed in chronicle.editions"
          :key="ed.tiNo"
          class="card overflow-hidden"
          :class="ed.bestRank === 1 ? 'border-gold/45' : ''"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-4 py-3" :class="ed.bestRank === 1 ? 'bg-gold/6' : ''">
            <div class="flex flex-wrap items-center gap-2.5">
              <NuxtLink :to="`/ti/${ed.routeId}`" class="font-black transition-colors hover:text-gold" :class="ed.bestRank === 1 ? 'text-gold' : 'text-ink-main'">
                {{ formatTiLabel(ed.tiNo) }}
              </NuxtLink>
              <span class="font-mono text-xs text-ink-muted">{{ ed.year }}</span>
              <span class="text-xs text-ink-muted">{{ ed.city }}</span>
              <span class="chip" :class="ed.bestRank === 1 ? 'chip-gold' : ed.bestRank === 2 ? 'chip-red' : ''">
                最佳：{{ ed.bestTeamName }}（{{ ed.bestPlacement }}）
              </span>
            </div>
            <div class="flex items-center gap-3 text-xs text-ink-muted">
              <span>{{ ed.chinaTeamCount }} 支战队</span>
              <span class="font-mono text-ink-main">{{ formatShortUsd(ed.chinaTotalPrizeUsd) }}</span>
              <NuxtLink :to="`/ti/${ed.routeId}`" class="text-gold hover:underline">当届详情 →</NuxtLink>
            </div>
          </div>

          <div class="px-4 py-3">
            <p class="text-xs leading-6 text-ink-muted sm:text-sm">{{ ed.summary }}</p>
            <ul v-if="ed.teams.length" class="mt-3 flex flex-wrap gap-2">
              <li v-for="team in ed.teams" :key="`${ed.tiNo}-${team.teamId}`">
                <NuxtLink
                  :to="`/teams/${team.teamId}`"
                  class="inline-flex items-center gap-2 rounded-lg border border-edge bg-bg-subtle/75 px-2.5 py-1.5 text-xs transition-colors hover:border-gold/60"
                >
                  <span class="font-mono font-bold" :class="team.rank === 1 ? 'text-gold' : 'text-ink-muted'">{{ team.rankLabel }}</span>
                  <span class="font-bold text-ink-main">{{ team.teamName }}</span>
                  <span class="font-mono text-[11px] text-ink-muted">{{ team.prizeUsd > 0 ? formatShortUsd(team.prizeUsd) : '—' }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { formatShortUsd, formatTiLabel, formatUsd, initials } from '~/composables/tiData'
import type { ChinaChronicleEdition } from '~/types/ti'

const { data: chronicle } = await useChinaChronicle()
const hoveredEdition = ref<ChinaChronicleEdition | null>(null)

const chronologicalEditions = computed(() =>
  [...chronicle.value.editions].sort((a, b) => a.tiNo - b.tiNo),
)

const chartW = 720
const chartH = 210
const pad = { l: 44, r: 22, t: 20, b: 28 }
const rankGuides = [
  { rank: 1, label: '冠军' },
  { rank: 2, label: '亚军' },
  { rank: 4, label: '4 名' },
  { rank: 9, label: '9+ 名' },
]

function pointX(i: number) {
  const count = Math.max(chronologicalEditions.value.length - 1, 1)
  return pad.l + (i / count) * (chartW - pad.l - pad.r)
}

function rankY(rank: number) {
  const clamped = Math.max(1, Math.min(rank, 12))
  const ratio = (clamped - 1) / 11
  return pad.t + ratio * (chartH - pad.t - pad.b)
}

const linePoints = computed(() =>
  chronologicalEditions.value.map((ed, i) => `${pointX(i)},${rankY(ed.bestRank)}`).join(' '),
)

usePageSeo('中国战队专题 — Ti 百科', '回顾中国 Dota2 战队历届 Ti 夺冠历程、名次走势、完整战队成绩与累计奖金。', '/china')
</script>
