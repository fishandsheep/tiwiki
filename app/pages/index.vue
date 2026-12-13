<template>
  <div>
    <!-- Hero -->
    <section
      v-reveal
      class="reveal ti-hero relative overflow-hidden border-b border-edge"
    >
      <div class="ti-hero-backdrop pointer-events-none absolute inset-0" />
      <div class="ti-hero-glow pointer-events-none absolute inset-0" />
      <div class="relative mx-auto grid min-h-[inherit] max-w-shell items-center gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,350px)] lg:gap-10 lg:py-0">
        <div class="min-w-0">
          <span class="chip chip-gold">Dota2 · The International</span>
          <h1 class="mt-3 text-[2.15rem] font-black leading-[1.06] text-ink-main sm:text-[2.7rem] lg:max-w-[12ch] lg:text-[3rem]">
            <span class="ti-wordmark text-[2.55rem] sm:text-[3.15rem] lg:text-[3.55rem]">Ti</span> 百科
          </h1>
          <p class="mt-3 max-w-[60ch] text-[0.95rem] leading-7 text-ink-muted">
            Dota2 国际邀请赛中文资料库。收录 Ti1–Ti15 冠军、奖金池、完整排名、战队选手档案与中国战队战绩，打开任一届，30 秒读懂全貌。
          </p>
          <div class="mt-5 flex flex-wrap items-center gap-2.5">
            <NuxtLink to="/ti" class="inline-flex min-h-11 items-center rounded-lg bg-gold px-4 py-2 text-sm font-bold text-bg-main transition-opacity hover:opacity-90">
              进入赛事索引 →
            </NuxtLink>
            <NuxtLink to="/china" class="inline-flex min-h-11 items-center rounded-lg border border-edge bg-bg-card/55 px-4 py-2 text-sm font-medium text-ink-main transition-colors hover:border-gold/60">
              🇨🇳 中国战队专题
            </NuxtLink>
            <button
              type="button"
              class="inline-flex min-h-11 items-center gap-2 rounded-lg border border-edge bg-bg-card/45 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:border-gold/60 hover:text-ink-main"
              @click="openSearch"
            >
              <Icon name="search" :size="15" />
              <span>搜赛事 / 战队 / 外号</span>
              <kbd class="hidden rounded border border-edge bg-bg-subtle px-1.5 py-0.5 font-mono text-[10px] sm:inline">⌘K</kbd>
            </button>
          </div>
        </div>

        <NuxtLink
          v-if="featured"
          :to="`/ti/${featured.routeId}`"
          class="card card-hover group block overflow-hidden p-0"
        >
          <div class="border-b border-edge bg-gold/6 px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <span class="chip chip-gold">{{ featured.status === 'ongoing' ? '最新赛事' : '最新完赛' }}</span>
              <span class="text-sm font-bold text-gold">{{ formatTiLabel(featured.tiNo) }}</span>
            </div>
            <p class="mt-2 text-lg font-black text-ink-main">{{ featured.nameZh }}</p>
            <p class="mt-1 text-sm text-ink-muted">{{ featured.year }} · {{ featured.city }}</p>
          </div>

          <div class="space-y-4 px-4 py-4">
            <div>
              <p class="text-xs text-ink-muted">{{ featured.status === 'ongoing' ? '状态' : '冠军' }}</p>
              <p class="mt-1 text-2xl font-black text-gold">{{ featured.status === 'ongoing' ? '进行中' : featured.champion }}</p>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <p class="text-xs text-ink-muted">亚军</p>
                <p class="mt-1 truncate text-base font-bold text-ink-main">{{ featured.runnerUp }}</p>
              </div>
              <div>
                <p class="text-xs text-ink-muted">奖金池</p>
                <p class="mt-1 font-mono text-base font-bold text-ink-main">{{ formatUsd(featured.prizePoolUsd, featured.status) }}</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span v-if="latestChinaTag" class="chip" :class="featured.bestChinaRank === 1 ? 'chip-gold' : 'chip-red'">{{ latestChinaTag }}</span>
              <span class="ml-auto text-sm font-medium text-gold transition-transform group-hover:translate-x-1">查看详情 →</span>
            </div>
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- 30 秒索引 + 数据脊柱 -->
    <section v-reveal class="reveal mx-auto max-w-shell px-4 pt-7 pb-4">
      <div class="home-intro-band">
        <div class="min-w-0">
          <h2 class="text-lg font-black text-ink-main sm:text-xl">30 秒读懂 Ti</h2>
          <p class="mt-2 max-w-[64ch] text-sm leading-7 text-ink-muted">
            The International（简称 Ti）是 Valve 自 2011 年主办的 Dota 2 最高规格年度世界赛。玩家购买 Compendium / Battle Pass 长期反哺总奖金池（Ti10 达 4,001 万美元），非商业社区转播与线下现场共同构成了 Dota 独有的年度聚会。
          </p>
        </div>

        <div class="home-metric-strip">
          <div v-for="s in statsCards" :key="s.label" class="home-metric">
            <p class="text-xs text-ink-muted">{{ s.label }}</p>
            <p class="mt-1 font-mono text-xl font-black text-ink-main">
              {{ s.value }}<span v-if="s.suffix" class="ml-0.5 font-sans text-xs font-medium text-ink-muted">{{ s.suffix }}</span>
            </p>
            <p v-if="s.sub" class="mt-0.5 text-xs text-gold/85">{{ s.sub }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 中国战队高光脊柱 -->
    <section v-if="chinaChampions.length" v-reveal class="reveal mx-auto max-w-shell px-4 py-4">
      <div class="overflow-hidden rounded-xl border border-red/35 bg-bg-card/85">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-edge bg-red/8 px-4 py-3 sm:px-5">
          <div class="flex items-center gap-2">
            <span class="chip chip-red">🇨🇳 中国战队脊柱</span>
            <h2 class="text-base font-bold text-ink-main">三座不朽盾与历届征程</h2>
          </div>
          <NuxtLink to="/china" class="text-xs font-medium text-gold hover:underline sm:text-sm">
            完整中国战绩走势 →
          </NuxtLink>
        </div>
        <div class="grid divide-y divide-edge sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <NuxtLink
            v-for="c in chinaChampions"
            :key="c.tiNo"
            :to="`/ti/${c.routeId}`"
            class="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-bg-subtle/60 sm:px-5"
          >
            <span class="ti-wordmark text-2xl">{{ formatTiLabel(c.tiNo) }}</span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-black text-ink-main">{{ c.champion }}</p>
              <p class="font-mono text-xs text-ink-muted">{{ c.year }} · {{ formatShortUsd(c.prizePoolUsd || 0) }}</p>
            </div>
            <span class="chip chip-gold shrink-0">冠军</span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- 历届赛事 -->
    <section class="mx-auto max-w-shell px-4 py-7">
      <SectionTitle title="近期赛事" to="/ti" />
      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <TiCard
          v-for="(t, i) in displayTournaments"
          :key="t.id"
          v-reveal
          :style="{ '--i': Math.min(i, 6) }"
          :tournament="t"
          :best-china-rank="t.bestChinaRank"
          :best-china-placement="t.bestChinaPlacement"
        />
      </div>
    </section>

    <!-- 档案索引导览条（打破卡片重复节奏） -->
    <section v-reveal class="reveal mx-auto max-w-shell px-4 pb-4">
      <div class="grid divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-bg-card/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <NuxtLink to="/rankings" class="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-bg-subtle/50">
          <Icon name="chart" :size="20" class="shrink-0 text-gold" />
          <div class="min-w-0">
            <p class="text-sm font-bold text-ink-main">榜单与纪录</p>
            <p class="truncate text-xs text-ink-muted">冠军选手 · 王朝战队 · 奖金池趋势</p>
          </div>
        </NuxtLink>
        <NuxtLink to="/teams" class="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-bg-subtle/50">
          <Icon name="shield" :size="20" class="shrink-0 text-gold" />
          <div class="min-w-0">
            <p class="text-sm font-bold text-ink-main">战队档案（{{ stats.totalTeamsCount }}）</p>
            <p class="truncate text-xs text-ink-muted">历届战绩、总奖金与体系沿革</p>
          </div>
        </NuxtLink>
        <NuxtLink to="/players" class="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-bg-subtle/50">
          <Icon name="users" :size="20" class="shrink-0 text-gold" />
          <div class="min-w-0">
            <p class="text-sm font-bold text-ink-main">选手档案（{{ stats.totalPlayersCount }}）</p>
            <p class="truncate text-xs text-ink-muted">选手/教练冠数、生涯轨迹与搭档</p>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { formatShortUsd, formatTiLabel, formatUsd } from '~/composables/tiData'

const { open: openSearch } = useCommandSearch()
const { data: tournaments } = await useTournaments()
const { data: stats } = await useStats()

const allTournaments = computed(() => tournaments.value.filter((t) => t.status !== 'cancelled'))
const displayTournaments = computed(() => allTournaments.value.slice(0, 6))
const chinaChampions = computed(() =>
  allTournaments.value.filter((t) => t.bestChinaRank === 1).sort((a, b) => a.tiNo - b.tiNo),
)

const featured = computed(() => allTournaments.value[0] ?? null)

const latestChinaTag = computed(() => {
  if (!featured.value || featured.value.status !== 'completed') return ''
  if (featured.value.bestChinaRank == null) return ''
  const label = featured.value.bestChinaPlacement || `${featured.value.bestChinaRank} 名`
  if (featured.value.bestChinaRank === 1) return `🇨🇳 ${label}`
  return `🇨🇳 中国最佳 ${label}`
})

const statsCards = computed(() => [
  { label: '正式届数', value: String(stats.value.totalTIs), sub: 'Ti1 – Ti15' },
  { label: '中国冠军', value: String(stats.value.chinaChampionsCount), suffix: '次', sub: 'iG · Newbee · Wings' },
  { label: '最高奖金池', value: formatShortUsd(stats.value.maxPrizePool), sub: formatTiLabel(stats.value.maxPrizeTiNo) },
])

const canonical = usePageSeo(
  'Ti 百科 — Dota2 国际邀请赛中文资料库',
  '按年份查询 Dota2 Ti1–Ti15 历届冠军、奖金池、最终排名、战队选手档案与中国战队表现。',
  '/',
)

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Ti 百科',
      url: canonical,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${canonical.replace(/\/$/, '')}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    }),
  }],
})
</script>
