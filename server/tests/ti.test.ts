import test from 'node:test'
import assert from 'node:assert/strict'

import {
  getChinaChronicle,
  getChinaPerformance,
  getPlayerDetail,
  getRankings,
  getStats,
  getTeamDetail,
  getTournamentDetail,
  listPlayers,
  listTeams,
  listTournaments,
} from '../services/ti'
import { getStaticSearchIndex } from '../services/search'

test('listTournaments includes cancelled 2020 entry', async () => {
  const tournaments = await listTournaments()
  assert.ok(tournaments.length >= 15)
  const cancelled = tournaments.find((t) => t.status === 'cancelled' && t.year === 2020)
  assert.ok(cancelled)
  assert.equal(cancelled?.routeId, '2020')
})

test('Ti15 completed entry reflects Shanghai 2026 final results', async () => {
  const tournaments = await listTournaments()
  const ti15 = tournaments.find((t) => t.tiNo === 15)
  assert.ok(ti15)
  assert.equal(ti15?.status, 'completed')
  assert.equal(ti15?.champion, 'Team Spirit')
  assert.equal(ti15?.runnerUp, 'TEAM VISION')
  assert.equal(ti15?.bestChinaRank, 9)
  assert.ok(!ti15?.summaryZh.includes('最终排名待定'))
})

test('Ti15 detail shows all 16 teams with backfilled tied prizes and rosters', async () => {
  const detail = await getTournamentDetail('15')
  assert.ok(detail)
  assert.equal(detail?.status, 'completed')
  assert.equal(detail?.placements.length, 16)
  const liquid = detail?.placements.find((placement) => placement.teamId === 'liquid')
  assert.equal(liquid?.rank, 5)
  assert.equal(liquid?.prizeUsd, 172224)
  assert.ok(detail?.rosters.some((team) => team.teamId === 'lgd-gaming' && team.players.some((player) => player.handle === 'fcr' && player.role === '助理教练')))
})

test('TI6 detail exposes local team logos and player avatars', async () => {
  const detail = await getTournamentDetail('6')
  assert.ok(detail)
  assert.equal(detail?.tiNo, 6)
  assert.ok((detail?.placements.length || 0) >= 16)
  assert.ok((detail?.rosters.length || 0) >= 16)
  const teamLogos = [
    ...(detail?.participants.map((participant) => participant.teamLogo) || []),
    ...(detail?.placements.map((placement) => placement.teamLogo || '') || []),
    ...(detail?.rosters.map((team) => team.teamLogo) || []),
  ].filter(Boolean)
  assert.ok(teamLogos.length > 0)
  assert.ok(teamLogos.every((logo) => logo.startsWith('/media/')))
  const avatars = detail?.rosters.flatMap((team) => team.players.map((player) => player.avatar).filter(Boolean)) || []
  assert.ok(avatars.length > 0)
  assert.ok(avatars.every((avatar) => avatar.startsWith('/media/')))
})

test('rankings and stats return core aggregates', async () => {
  const tournaments = await listTournaments()
  const rankings = await getRankings()
  const stats = await getStats()
  assert.ok(rankings.champions.length >= 14)
  assert.ok(rankings.playerChampions.length >= 1)
  assert.ok(rankings.prizePools.length >= 14)
  assert.equal(stats.totalTIs, tournaments.filter((t) => t.status !== 'cancelled').length)
  assert.ok(stats.maxPrizePool > 0)
})

test('china performance exists for TI6', async () => {
  const detail = await getTournamentDetail('6')
  assert.ok(detail)
  const china = await getChinaPerformance(detail!.id)
  assert.ok(china)
  assert.equal(china?.bestRank, 1)
  assert.ok((china?.teams.length || 0) >= 1)
})

test('team and player archives return complete career history, lineage, and role breakdowns', async () => {
  const [teams, players, spirit, psglgd, aui, ame, chronicle, searchIndex] = await Promise.all([
    listTeams(),
    listPlayers(),
    getTeamDetail('team-spirit'),
    getTeamDetail('psglgd'),
    getPlayerDetail('aui-2000'),
    getPlayerDetail('ame'),
    getChinaChronicle(),
    getStaticSearchIndex(),
  ])

  assert.ok(teams.length >= 100)
  assert.ok(players.length >= 500)

  assert.equal(spirit?.championshipCount, 3)
  assert.ok((spirit?.totalPrizeUsd || 0) > 20_000_000)
  assert.ok((spirit?.history.length || 0) >= 5)

  assert.ok(psglgd?.relatedTeams.some((rel) => rel.id === 'lgd-gaming'))

  assert.equal(aui?.championshipCount, 3)
  assert.equal(aui?.playerChampionshipCount, 1)
  assert.equal(aui?.coachChampionshipCount, 2)

  assert.ok((ame?.appearances || 0) >= 6)
  assert.ok((ame?.teammates.length || 0) >= 5)
  assert.equal(ame?.countryZh, '中国')

  assert.equal(chronicle.totalTitles, 3)
  assert.equal(chronicle.champions.length, 3)
  assert.ok(chronicle.editions.length >= 15)
  assert.ok(chronicle.totalChinaPrizeUsd > 40_000_000)

  assert.ok(searchIndex.some((entry) => entry.id === 'team:team-spirit' && entry.keywords.includes('雪碧')))
  assert.ok(searchIndex.some((entry) => entry.id === 'player:ame' && entry.keywords.includes('萧瑟')))
  assert.ok(searchIndex.every((entry) => !entry.description.includes('本名未收录')))
})
