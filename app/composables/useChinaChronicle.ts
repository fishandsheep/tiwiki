import type { ChinaChronicle } from '~/types/ti'

export function useChinaChronicle() {
  return useAsyncData<ChinaChronicle>('china-chronicle', () => $fetch('/api/china'), {
    default: () => ({
      totalTitles: 0,
      totalRunnerUps: 0,
      totalTop4Finishes: 0,
      totalTeamEntries: 0,
      totalChinaPrizeUsd: 0,
      champions: [],
      editions: [],
    }),
  })
}
