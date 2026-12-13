import type { PlayerDetail, PlayerSummary } from '~/types/ti'

export function usePlayers() {
  return useAsyncData<PlayerSummary[]>('players', () => $fetch('/api/players'), {
    default: () => [],
  })
}

export function usePlayer(id: string) {
  return useAsyncData<PlayerDetail | null>(
    `player:${id}`,
    () => $fetch(`/api/players/${encodeURIComponent(id)}`),
    {
      default: () => null,
    },
  )
}
