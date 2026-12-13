<template>
  <div v-reveal class="reveal card p-4 sm:p-5">
    <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <h3 class="text-base font-bold text-ink-main lg:text-lg">历届奖金池演变</h3>
        <p class="mt-0.5 text-xs text-ink-muted">
          <template v-if="activeItem">
            <strong class="text-gold">{{ formatTiLabel(activeItem.tiNo) }}</strong>（{{ activeItem.year }}）·
            冠军 {{ activeItem.championName }} ·
            <span class="font-mono text-ink-main">{{ formatUsd(activeItem.prizePoolUsd) }}</span>
          </template>
          <template v-else>
            悬停或点击柱条查看当届详情 · 红点标记中国战队夺冠届次
          </template>
        </p>
      </div>
      <span v-if="peak" class="chip chip-gold font-mono">
        峰值 {{ formatTiLabel(peak.tiNo) }} · {{ formatShortUsd(peak.prizePoolUsd) }}
      </span>
    </div>

    <div class="scroll-x overflow-x-auto">
      <svg
        :viewBox="`0 0 ${chartW} ${chartH}`"
        class="h-56 min-w-[580px] w-full"
        role="img"
        aria-label="Ti1 到最新一届奖金池柱状趋势图"
        preserveAspectRatio="xMidYMid meet"
        @mouseleave="activeItem = null"
      >
        <!-- horizontal guide lines -->
        <g v-for="tick in yTicks" :key="tick">
          <line
            :x1="pad.l"
            :y1="barY(tick)"
            :x2="chartW - pad.r"
            :y2="barY(tick)"
            stroke="rgb(var(--border) / 0.45)"
            stroke-dasharray="3 3"
          />
          <text
            :x="pad.l"
            :y="barY(tick) - 4"
            fill="rgb(var(--text-muted) / 0.75)"
            style="font-size: 9px; font-family: ui-monospace, monospace"
          >{{ shortTick(tick) }}</text>
        </g>

        <!-- baseline -->
        <line :x1="pad.l" :y1="chartH - pad.b" :x2="chartW - pad.r" :y2="chartH - pad.b" stroke="rgb(var(--border))" />

        <g
          v-for="(p, i) in byYear"
          :key="p.tiNo"
          class="cursor-pointer"
          tabindex="0"
          role="link"
          :aria-label="`${formatTiLabel(p.tiNo)} ${p.year} 奖金池 ${formatUsd(p.prizePoolUsd)} 冠军 ${p.championName}`"
          @mouseenter="activeItem = p"
          @focus="activeItem = p"
          @click="navigateTo(`/ti/${p.routeId}`)"
          @keydown.enter.prevent="navigateTo(`/ti/${p.routeId}`)"
        >
          <rect
            :x="barX(i)"
            :y="barY(p.prizePoolUsd)"
            :width="barW"
            :height="Math.max(barH(p.prizePoolUsd), 3)"
            rx="3"
            :fill="p.tiNo === peak?.tiNo ? 'rgb(var(--gold))' : activeItem?.tiNo === p.tiNo ? 'rgb(var(--gold))' : 'rgb(var(--gold) / 0.72)'"
            :style="{ '--i': Math.min(i, 10) }"
            class="bar-grow transition-opacity"
          >
            <title>{{ formatTiLabel(p.tiNo) }} ({{ p.year }}) · {{ p.championName }} · {{ formatUsd(p.prizePoolUsd) }}</title>
          </rect>

          <!-- China champion crimson marker -->
          <circle
            v-if="p.isChinaChampion"
            :cx="barX(i) + barW / 2"
            :cy="barY(p.prizePoolUsd) - 18"
            r="3"
            fill="rgb(var(--red-bright))"
          />

          <!-- value label -->
          <text
            :x="barX(i) + barW / 2"
            :y="barY(p.prizePoolUsd) - 6"
            text-anchor="middle"
            :fill="p.tiNo === peak?.tiNo || activeItem?.tiNo === p.tiNo ? 'rgb(var(--gold))' : 'rgb(var(--text-muted))'"
            style="font-size: 9px; font-family: ui-monospace, monospace"
          >{{ shortUsd(p.prizePoolUsd) }}</text>

          <!-- TI label -->
          <text
            :x="barX(i) + barW / 2"
            :y="chartH - pad.b + 15"
            text-anchor="middle"
            :fill="activeItem?.tiNo === p.tiNo ? 'rgb(var(--text-main))' : 'rgb(var(--text-muted))'"
            style="font-size: 10px; font-weight: 600"
          >{{ formatTiLabel(p.tiNo) }}</text>
        </g>
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatShortUsd, formatTiLabel, formatUsd } from '~/composables/tiData'
import type { PrizePoolRow } from '~/types/ti'

const props = defineProps<{ prizePools: PrizePoolRow[] }>()
const activeItem = ref<PrizePoolRow | null>(null)

const byYear = computed(() => [...props.prizePools].sort((a, b) => a.tiNo - b.tiNo))
const peak = computed(() => [...props.prizePools].sort((a, b) => b.prizePoolUsd - a.prizePoolUsd)[0] ?? null)

const pad = { l: 12, r: 12, t: 30, b: 24 }
const chartW = 720
const chartH = 220
const innerH = chartH - pad.t - pad.b
const gap = 12

const maxVal = computed(() => Math.max(...byYear.value.map((p) => p.prizePoolUsd), 1))
const yTicks = [10_000_000, 20_000_000, 30_000_000, 40_000_000]
const slotW = computed(() => (chartW - pad.l - pad.r) / Math.max(byYear.value.length, 1))
const barW = computed(() => Math.max(14, Math.min(slotW.value - gap, 32)))

function barX(i: number) {
  return pad.l + i * slotW.value + (slotW.value - barW.value) / 2
}
function barY(v: number) {
  return chartH - pad.b - (v / maxVal.value) * innerH
}
function barH(v: number) {
  return (v / maxVal.value) * innerH
}
function shortUsd(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${Math.round(v / 1_000)}K`
  return String(v)
}
function shortTick(v: number) {
  return `$${v / 1_000_000}M`
}
</script>
