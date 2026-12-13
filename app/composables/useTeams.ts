import type { TeamDetail, TeamSummary } from '~/types/ti'

export function useTeams() {
  return useAsyncData<TeamSummary[]>('teams', () => $fetch('/api/teams'), {
    default: () => [],
  })
}

export function useTeam(id: string) {
  return useAsyncData<TeamDetail | null>(
    `team:${id}`,
    () => $fetch(`/api/teams/${encodeURIComponent(id)}`),
    {
      default: () => null,
    },
  )
}
