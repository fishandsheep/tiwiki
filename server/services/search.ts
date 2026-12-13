import type { SearchEntry } from '../../shared/types/ti'
import { formatShortUsd } from '../../shared/ti-values'
import { listPlayers, listTeams, listTournaments } from './ti'

export async function getStaticSearchIndex(): Promise<SearchEntry[]> {
  const [tournaments, teams, players] = await Promise.all([
    listTournaments(),
    listTeams(),
    listPlayers(),
  ])

  const entries: SearchEntry[] = []

  for (const t of tournaments) {
    const isChinaChamp = t.bestChinaRank === 1
    entries.push({
      id: t.id,
      kind: 'tournament',
      label: t.status === 'cancelled' ? `${t.year} 国际邀请赛（取消）` : `Ti${t.tiNo} · ${t.nameZh}`,
      description: t.status === 'cancelled'
        ? `${t.year} · 赛事取消`
        : `${t.year} · 冠军 ${t.champion} · ${t.city}${t.prizePoolUsd ? ` · ${formatShortUsd(t.prizePoolUsd)}` : ''}`,
      href: `/ti/${t.routeId}`,
      badge: isChinaChamp ? '🇨🇳 中国夺冠' : t.status === 'cancelled' ? '取消存档' : `${t.year}`,
      isChina: isChinaChamp,
      priority: 100 + t.tiNo,
      keywords: [
        t.id,
        `ti${t.tiNo}`,
        t.tiNo,
        t.year,
        t.name,
        t.nameZh,
        t.city,
        t.country,
        t.champion,
        t.runnerUp,
        ...t.participantTeamNames,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })
  }

  for (const team of teams) {
    const statsParts = [
      team.championshipCount > 0 ? `${team.championshipCount} 冠` : `最高 ${team.bestPlacement}`,
      `参赛 ${team.appearances} 届`,
      team.totalPrizeUsd > 0 ? `总奖金 ${formatShortUsd(team.totalPrizeUsd)}` : '',
    ].filter(Boolean)
    entries.push({
      id: `team:${team.id}`,
      kind: 'team',
      label: team.name,
      description: `${team.region ? `${team.region} · ` : ''}${statsParts.join(' · ')}`,
      href: `/teams/${team.id}`,
      badge: team.championshipCount > 0 ? `${team.championshipCount} 冠战队` : team.isChinaTeam ? '🇨🇳 中国战队' : team.region || '战队',
      isChina: team.isChinaTeam,
      priority: 60 + team.championshipCount * 30 + team.appearances * 2,
      keywords: [
        team.id,
        team.name,
        team.nameZh,
        team.region,
        ...team.aliases,
        ...team.tiNos.map((n) => `ti${n}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })
  }

  for (const player of players) {
    const titlePart = player.championshipCount > 0
      ? `${player.championshipCount} 冠`
      : `最高 ${player.bestPlacement}`
    const descParts = [
      player.countryZh || player.country,
      titlePart,
      `参赛 ${player.appearances} 届`,
      player.latestTeamName ? `最近效力 ${player.latestTeamName}` : '',
    ].filter(Boolean)
    entries.push({
      id: `player:${player.id}`,
      kind: 'player',
      label: player.handle,
      description: descParts.join(' · '),
      href: `/players/${player.id}`,
      badge: player.championshipCount > 0 ? `${player.championshipCount} 冠` : player.roles[0] || '选手',
      isChina: player.isChinaPlayer,
      priority: 40 + player.championshipCount * 35 + player.appearances * 2,
      keywords: [
        player.id,
        player.handle,
        player.realName,
        player.country,
        player.countryZh,
        player.latestTeamName,
        ...player.aliases,
        ...player.roles,
        ...player.tiNos.map((n) => `ti${n}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })
  }

  return entries
}
