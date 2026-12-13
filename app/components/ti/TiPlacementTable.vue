<template>
  <div class="card overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-3.5 py-2.5 lg:px-5 lg:py-4">
      <div>
        <h3 class="text-base font-bold text-ink-main lg:text-lg">最终排名</h3>
        <p class="text-xs text-ink-muted lg:text-sm">{{ status === 'ongoing' ? `按赛区罗列 · 共 ${placements.length} 支队伍` : `共 ${visiblePlacements.length} 支队伍` }}</p>
      </div>
      <div v-if="status === 'completed' && chinaCount > 0" class="flex items-center gap-1" role="group" aria-label="排名筛选">
        <button
          type="button"
          class="chip min-h-8 cursor-pointer transition-colors"
          :class="!chinaOnly ? 'chip-gold' : 'hover:border-gold/50 hover:text-ink-main'"
          @click="chinaOnly = false"
        >全部 ({{ placements.length }})</button>
        <button
          type="button"
          class="chip min-h-8 cursor-pointer transition-colors"
          :class="chinaOnly ? 'chip-red' : 'hover:border-gold/50 hover:text-ink-main'"
          @click="chinaOnly = true"
        >🇨🇳 中国 ({{ chinaCount }})</button>
      </div>
    </div>

    <div v-if="status === 'cancelled'" class="px-4 py-8 text-center text-sm text-ink-muted">
      该届赛事已取消，未产生最终排名。
    </div>
    <template v-else-if="status === 'ongoing'">
      <div class="divide-y divide-edge">
        <section v-for="group in ongoingGroups" :key="group.region" class="px-3.5 py-3 lg:px-5 lg:py-4">
          <div class="mb-3 flex items-center gap-2">
            <span class="chip chip-gold">{{ group.region }}</span>
            <span class="text-xs text-ink-muted">{{ group.items.length }} 支队伍</span>
          </div>
          <div class="grid gap-2.5 lg:grid-cols-2">
            <article
              v-for="p in group.items"
              :key="p.teamId"
              class="rounded-xl border border-edge bg-bg-subtle/60 px-3 py-3"
            >
              <div class="flex min-w-0 items-start gap-2.5">
                <span class="w-8 shrink-0 pt-1 text-center font-mono text-sm font-bold text-ink-muted">-</span>
                <div class="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-edge bg-bg-card">
                  <img
                    v-if="p.teamLogo"
                    v-media-zoom="{ src: p.teamLogo, alt: `${p.teamName} logo`, caption: p.teamName, subcaption: p.region, kind: 'logo' }"
                    :src="p.teamLogo"
                    :alt="`${p.teamName} logo`"
                    class="max-h-7 max-w-7 object-contain"
                    loading="lazy"
                  >
                  <span v-else class="text-xs font-bold text-gold">{{ initials(p.teamName) }}</span>
                </div>
                <div class="min-w-0 flex-1">
                  <NuxtLink
                    :to="`/teams/${p.teamId}`"
                    class="flex min-w-0 items-center text-left text-sm font-medium leading-5 transition-colors hover:text-gold"
                    :class="p.isChinaTeam ? 'text-gold' : 'text-ink-main'"
                  ><span class="truncate">{{ p.teamName }}</span></NuxtLink>
                  <div class="mt-0.5 flex flex-wrap items-center gap-1">
                    <span class="text-xs text-ink-muted">{{ p.region || '赛区待补' }}</span>
                    <span v-if="p.inviteType" class="chip text-[10px]">{{ p.inviteType }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  class="shrink-0 rounded border border-edge px-2 py-0.5 text-[11px] text-ink-muted hover:border-gold/60 hover:text-gold"
                  @click="emit('focus-team', p.teamId)"
                >阵容</button>
              </div>
            </article>
          </div>
        </section>
      </div>
    </template>

    <template v-else-if="visiblePlacements.length">
      <div class="divide-y divide-edge sm:hidden">
        <article
          v-for="p in visiblePlacements"
          :key="p.teamId + p.rank"
          class="px-3.5 py-2.5"
        >
          <div class="flex min-w-0 items-start gap-2.5">
            <span class="w-10 shrink-0 pt-1 text-center font-mono text-xs font-bold" :class="rankColor(p.rank)">{{ p.rankLabel || displayRank(p.rank) }}</span>
            <div class="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-edge bg-bg-subtle">
              <img
                v-if="p.teamLogo"
                v-media-zoom="{ src: p.teamLogo, alt: `${p.teamName} logo`, caption: p.teamName, subcaption: p.region, kind: 'logo' }"
                :src="p.teamLogo"
                :alt="`${p.teamName} logo`"
                class="max-h-7 max-w-7 object-contain"
                loading="lazy"
              >
              <span v-else class="text-xs font-bold text-gold">{{ initials(p.teamName) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <NuxtLink
                :to="`/teams/${p.teamId}`"
                class="flex min-w-0 items-center gap-1 text-left text-sm font-medium leading-5 transition-colors hover:text-gold"
                :class="p.isChinaTeam ? 'text-gold' : 'text-ink-main'"
              >
                <span v-if="p.isChinaTeam" aria-label="中国战队">🇨🇳</span>
                <span class="truncate">{{ p.teamName }}</span>
              </NuxtLink>
              <div class="mt-0.5 flex flex-wrap items-center gap-1">
                <span class="text-xs text-ink-muted">{{ p.region || '赛区待补' }}</span>
                <span v-if="p.inviteType" class="chip text-[10px]">{{ p.inviteType }}</span>
              </div>
            </div>
            <span class="shrink-0 pt-1 text-right font-mono text-[11px] leading-5 text-ink-muted">
              {{ p.prizeUsd ? formatUsd(p.prizeUsd) : '—' }}
            </span>
          </div>
        </article>
      </div>

      <div class="scroll-x hidden overflow-x-auto sm:block">
        <table class="w-full min-w-[640px] text-sm lg:text-base">
          <thead>
            <tr class="border-b border-edge text-left text-xs text-ink-muted">
              <th class="px-4 py-2.5 font-bold">名次</th>
              <th class="px-4 py-2.5 font-bold">队伍</th>
              <th class="px-4 py-2.5 font-bold">赛区</th>
              <th class="px-4 py-2.5 font-bold">出线</th>
              <th class="px-4 py-2.5 text-right font-bold">奖金</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-edge">
            <tr v-for="p in visiblePlacements" :key="p.teamId + p.rank" class="transition-colors hover:bg-bg-subtle">
              <td class="whitespace-nowrap px-4 py-3">
                <span class="font-mono font-bold" :class="rankColor(p.rank)">{{ p.rankLabel || displayRank(p.rank) }}</span>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <NuxtLink
                    :to="`/teams/${p.teamId}`"
                    class="inline-flex min-h-10 min-w-0 items-center gap-2 text-left font-medium transition-colors hover:text-gold"
                    :class="p.isChinaTeam ? 'text-gold' : 'text-ink-main'"
                  >
                    <span class="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-edge bg-bg-subtle">
                      <img
                        v-if="p.teamLogo"
                        v-media-zoom="{ src: p.teamLogo, alt: `${p.teamName} logo`, caption: p.teamName, subcaption: p.region, kind: 'logo', toggleOnClick: false }"
                        :src="p.teamLogo"
                        :alt="`${p.teamName} logo`"
                        class="max-h-6 max-w-6 object-contain"
                        loading="lazy"
                      >
                      <span v-else class="text-[10px] font-bold text-gold">{{ initials(p.teamName) }}</span>
                    </span>
                    <span v-if="p.isChinaTeam" class="shrink-0 text-xs" aria-label="中国战队">🇨🇳</span>
                    <span class="truncate">{{ p.teamName }}</span>
                  </NuxtLink>
                  <button
                    type="button"
                    class="shrink-0 rounded border border-edge px-1.5 py-0.5 text-[10px] text-ink-muted transition-colors hover:border-gold/60 hover:text-gold"
                    @click="emit('focus-team', p.teamId)"
                  >阵容</button>
                </div>
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-ink-muted">{{ p.region || '—' }}</td>
              <td class="px-4 py-3">
                <span v-if="p.inviteType" class="chip text-[10px]">{{ p.inviteType }}</span>
                <span v-else class="text-ink-muted">—</span>
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-ink-muted lg:text-sm">
                {{ p.prizeUsd ? formatUsd(p.prizeUsd) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { formatUsd, initials } from '~/composables/tiData'
import type { Placement, TournamentStatus } from '~/types/ti'

const props = defineProps<{ placements: Placement[]; status?: TournamentStatus }>()
const emit = defineEmits<{ 'focus-team': [teamId: string] }>()

const chinaOnly = ref(false)
const chinaCount = computed(() => props.placements.filter((p) => p.isChinaTeam).length)
const visiblePlacements = computed(() =>
  chinaOnly.value ? props.placements.filter((p) => p.isChinaTeam) : props.placements,
)

const ongoingGroups = computed(() => {
  const groups = new Map<string, Placement[]>()
  for (const placement of props.placements) {
    const region = placement.region || '赛区待补'
    groups.set(region, [...(groups.get(region) || []), placement])
  }
  return Array.from(groups.entries()).map(([region, items]) => ({ region, items }))
})

function rankColor(rank: number) {
  if (rank === 1) return 'text-gold'
  if (rank === 2) return 'text-ink-main'
  return 'text-ink-muted'
}

function displayRank(rank: number) {
  return props.status === 'ongoing' ? '-' : String(rank)
}
</script>
