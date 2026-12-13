<template>
  <div class="card divide-y divide-edge">
    <NuxtLink
      v-for="(p, i) in prizePools"
      :key="p.tiNo"
      :to="`/ti/${p.routeId}`"
      class="grid grid-cols-[1.5rem_3.25rem_1fr] items-center gap-x-2.5 gap-y-1.5 px-3.5 py-2.5 transition-colors hover:bg-bg-subtle/60 sm:flex sm:gap-3 sm:px-4"
    >
      <span class="text-center font-mono text-xs text-ink-muted sm:w-5">{{ i + 1 }}</span>
      <span class="font-black sm:w-14" :class="i === 0 ? 'text-gold' : 'text-ink-main'">{{ formatTiLabel(p.tiNo) }}</span>
      <span class="text-xs text-ink-muted sm:w-11">{{ p.year }}</span>
      <span class="col-span-2 col-start-2 truncate text-xs text-ink-muted sm:col-auto sm:w-36">
        <span v-if="p.isChinaChampion" class="mr-1">🇨🇳</span>{{ p.championName }}
      </span>
      <div class="col-span-2 col-start-2 min-w-0 sm:col-auto sm:flex-1">
        <div class="h-1.5 overflow-hidden rounded-full bg-bg-subtle">
          <div class="h-full rounded-full bg-gold" :style="{ width: pct(p.prizePoolUsd) + '%' }" />
        </div>
      </div>
      <span class="col-span-2 col-start-2 font-mono text-xs font-medium leading-5 text-ink-main sm:col-auto sm:w-28 sm:text-right">{{ formatUsd(p.prizePoolUsd) }}</span>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
import { formatTiLabel, formatUsd } from '~/composables/tiData'
import type { PrizePoolRow } from '~/types/ti'

const props = defineProps<{ prizePools: PrizePoolRow[] }>()

function pct(val: number) {
  const max = props.prizePools[0]?.prizePoolUsd ?? 1
  return Math.max(4, Math.round((val / max) * 100))
}
</script>
