<template>
  <div class="card reveal overflow-hidden border-red/30">
    <div class="border-b border-edge bg-red/5 px-3.5 py-2.5 lg:px-5 lg:py-4">
      <h3 class="flex items-center gap-2 text-base font-bold text-ink-main lg:text-lg">
        🇨🇳 中国战队表现
      </h3>
    </div>

    <div class="p-3.5 lg:p-5">
      <div class="flex flex-wrap items-center gap-2 rounded-lg border border-edge bg-bg-subtle px-3 py-2.5 sm:gap-3">
        <span class="text-xs text-ink-muted lg:text-sm">本届最佳</span>
        <NuxtLink
          v-if="perf.teams[0]?.teamId"
          :to="`/teams/${perf.teams[0].teamId}`"
          class="min-w-0 text-left text-[15px] font-black leading-5 transition-colors hover:text-gold lg:text-lg"
          :class="perf.bestRank === 1 ? 'text-gold' : 'text-ink-main'"
        >
          {{ perf.bestTeamName }}
        </NuxtLink>
        <span v-else class="text-[15px] font-black leading-5 text-ink-main lg:text-lg">{{ perf.bestTeamName }}</span>
        <span class="chip sm:ml-auto" :class="perf.bestRank === 1 ? 'chip-gold' : 'chip-red'">{{ perf.bestPlacement }}</span>
      </div>

      <p class="mt-2.5 text-sm leading-6 text-ink-muted lg:mt-3 lg:text-base lg:leading-8">{{ perf.summary }}</p>

      <ul v-if="perf.teams.length" class="mt-3 space-y-1 text-sm lg:mt-4 lg:text-base">
        <li
          v-for="(team, i) in perf.teams"
          :key="team.teamId + i"
          class="flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-bg-subtle"
        >
          <span class="w-10 shrink-0 text-right font-mono text-xs text-ink-muted">{{ team.rankLabel || team.rank }}</span>
          <NuxtLink
            :to="`/teams/${team.teamId}`"
            class="min-w-0 flex-1 truncate text-left text-sm font-medium text-ink-main transition-colors hover:text-gold lg:text-base"
          >
            {{ team.teamName }}
          </NuxtLink>
          <span v-if="team.prizeUsd > 0" class="hidden font-mono text-xs text-ink-muted sm:inline">
            {{ formatUsd(team.prizeUsd) }}
          </span>
          <span class="chip shrink-0" :class="team.rank === 1 ? 'chip-gold' : ''">{{ team.placement }}</span>
          <button
            type="button"
            class="shrink-0 rounded border border-edge px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-gold/60 hover:text-gold"
            @click="emit('focus-team', team.teamId)"
          >
            阵容
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatUsd } from '~/composables/tiData'
import type { ChinaPerformance } from '~/types/ti'
defineProps<{ perf: ChinaPerformance }>()
const emit = defineEmits<{ 'focus-team': [teamId: string] }>()
</script>
