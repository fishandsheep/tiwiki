import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { db, schema } from '../db/client'
import type {
  ChampionRow,
  ChinaAggregateRow,
  ChinaChronicle,
  ChinaChronicleEdition,
  ChinaPerformance,
  FieldProvenance,
  Participant,
  Placement,
  PlayerAppearanceRow,
  PlayerChampionRow,
  PlayerDetail,
  PlayerSummary,
  PlayerTeammateRow,
  PlayerTournamentRecord,
  RankingsData,
  RelatedEntityLink,
  RosterEntry,
  StatsData,
  TeamDetail,
  TeamNotablePlayer,
  TeamRankingRow,
  TeamRoster,
  TeamSummary,
  TeamTournamentRecord,
  Tournament,
  TournamentDetail,
  TournamentSummary,
} from '../../shared/types/ti'
import {
  formatPrizePool,
  formatRankRange,
  isCoachRole,
  normalizeRoleLabel,
  placementRangeLabel,
  translateCity,
  translateCountry,
} from '../../shared/ti-values'

function routeIdFor(t: Pick<Tournament, 'status' | 'year' | 'tiNo'>) {
  return t.status === 'cancelled' ? String(t.year) : String(t.tiNo)
}

function tournamentLabel(t: Pick<Tournament, 'status' | 'tiNo' | 'year'>) {
  return t.status === 'cancelled' ? `${t.year}（取消）` : `Ti${t.tiNo}`
}

const regionPriority = ['中国', '欧洲', '独联体', '北美', '南美', '东南亚', '中东与北非', '美洲']

function regionSortValue(region?: string | null) {
  const value = (region || '').trim()
  const index = regionPriority.indexOf(value)
  return index === -1 ? regionPriority.length : index
}

function compareRegionThenName<T extends { region?: string; teamName: string }>(a: T, b: T) {
  return regionSortValue(a.region) - regionSortValue(b.region)
    || a.teamName.localeCompare(b.teamName, 'en')
}

function dateRangeText(startDate: string, endDate: string, status: Tournament['status']) {
  if (status === 'cancelled') return '赛事取消'
  if (!startDate && !endDate) return '日期待定'
  if (startDate && endDate) return `${startDate} ~ ${endDate}`
  return startDate || endDate
}

function buildSummaryZh(t: Tournament) {
  if (t.summaryZh?.trim()) return t.summaryZh
  if (t.status === 'cancelled') {
    return `${t.year} 年国际邀请赛原定于 ${t.city || t.country || '原计划举办地'} 举行，后因疫情原因取消，未产生冠军与最终排名。`
  }
  if (t.status === 'ongoing') {
    return `${tournamentLabel(t)} 将于 ${dateRangeText(t.startDate, t.endDate, t.status)} 在 ${t.city} ${t.venue} 举办，参赛名单已定，最终排名待定。`
  }
  return `${tournamentLabel(t)} 于 ${dateRangeText(t.startDate, t.endDate, t.status)} 在 ${t.city} ${t.venue} 举办，冠军为 ${t.champion}，总奖金池 ${formatPrizePool(t.prizePoolUsd, t.status)}。`
}

function translateRegion(region?: string | null) {
  const value = (region || '').trim()
  if (!value) return ''
  const map: Record<string, string> = {
    China: '中国',
    Chinese: '中国',
    Americas: '美洲',
    Europe: '欧洲',
    'Western Europe': '西欧',
    'Eastern Europe': '东欧',
    CIS: '独联体',
    'North America': '北美',
    'South America': '南美',
    'Southeast Asia': '东南亚',
    SEA: '东南亚',
    MENA: '中东与北非',
  }
  return map[value] || value
}

function translateInviteType(inviteType?: string | null, region?: string | null) {
  const value = (inviteType || '').trim()
  const regionZh = translateRegion(region)
  if (!value) return ''
  const lower = value.toLowerCase()
  if (lower === 'invited' || lower === 'direct invite' || lower === 'directly invited') {
    return regionZh ? `直邀（${regionZh}）` : '直邀'
  }
  if (lower === 'wild card' || lower === 'wildcard') return '外卡赛'
  if (lower === 'wildcard match') return '外卡加赛'
  if (lower === 'last chance qualifier') return '最后机会预选'
  if (lower.startsWith('dota pro circuit #')) {
    return value.replace('Dota Pro Circuit', 'DPC 积分排名')
  }
  if (lower === 'east qualifiers') return '东区预选'
  if (lower === 'west qualifiers') return '西区预选'
  if (lower.includes('qualifier')) {
    const label = regionZh || value.replace(/qualifier/gi, '').replace(/[-/]/g, ' ').trim()
    return label ? `${label}预选` : '预选赛'
  }
  const translatedRegion = translateRegion(value)
  if (translatedRegion !== value) return `${translatedRegion}预选`
  return value
}

// Explicit organization/handle lineage links (respects data-contract: never merges historical entities).
const TEAM_LINEAGE_GROUPS: Array<{ ids: string[]; note: string }> = [
  { ids: ['lgd-gaming', 'psglgd', 'lgd-forever-young', 'lgd-international'], note: 'LGD 体系历史战队' },
  { ids: ['ig', 'ig-vitality', 'g2-x-ig'], note: 'iG 体系历史战队' },
  { ids: ['vici-gaming', 'vgreborn', 'vgj-thunder', 'vgjstorm'], note: 'VG 体系历史战队' },
  { ids: ['tnc-pro-team', 'tnc-predator'], note: 'TNC 历史冠名' },
  { ids: ['betboom-team', 'bb-team', 'bb-team-2024'], note: 'BetBoom 历史条目' },
  { ids: ['aurora', 'aurora-gaming'], note: 'Aurora 历史条目' },
  { ids: ['nouns', 'nouns-esports'], note: 'Nouns 历史条目' },
]

const PLAYER_LINEAGE_GROUPS: Array<{ ids: string[]; note: string }> = [
  { ids: ['somnus-m', 'maybe'], note: '同一选手不同时期比赛 ID' },
  { ids: ['faith-bian', 'bach'], note: '同一选手不同时期比赛 ID' },
]

function buildTiedCountMap(rows: Array<{ tournamentId: string; rank: number }>) {
  const counts = new Map<string, number>()
  for (const row of rows) {
    if (row.rank <= 0) continue
    const key = `${row.tournamentId}:${row.rank}`
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return counts
}

function normalizeTournament(row: typeof schema.tournaments.$inferSelect): Tournament {
  return {
    id: row.id,
    routeId: routeIdFor({ status: row.status as Tournament['status'], year: row.year, tiNo: row.tiNo }),
    tiNo: row.tiNo,
    status: row.status as Tournament['status'],
    name: row.name,
    nameZh: row.nameZh || row.name,
    year: row.year,
    startDate: row.startDate || '',
    endDate: row.endDate || '',
    country: translateCountry(row.country),
    city: translateCity(row.city),
    venue: row.venue || '',
    prizePoolUsd: row.prizePoolUsd ?? null,
    champion: row.championTeamId ? '' : row.status === 'completed' ? '未知' : row.status === 'ongoing' ? '待定' : '不适用',
    runnerUp: row.runnerUpTeamId ? '' : row.status === 'completed' ? '未知' : row.status === 'ongoing' ? '待定' : '不适用',
    championTeamId: row.championTeamId || '',
    runnerUpTeamId: row.runnerUpTeamId || '',
    summaryZh: row.summaryZh || '',
    chinaSummary: row.chinaSummary || '',
    liquipediaUrl: row.liquipediaUrl || '',
    fetchedAt: row.fetchedAt || '',
    verificationStatus: 'single-source',
    provenance: [],
  }
}

async function enrichTournamentNames(
  rows: typeof schema.tournaments.$inferSelect[],
): Promise<Tournament[]> {
  const tournaments = rows.map(normalizeTournament)
  const teamIds = Array.from(
    new Set(
      tournaments.flatMap((t) => [t.championTeamId, t.runnerUpTeamId]).filter(Boolean),
    ),
  )
  const teams = teamIds.length
    ? await db
        .select({ id: schema.teams.id, name: schema.teams.name })
        .from(schema.teams)
        .where(inArray(schema.teams.id, teamIds))
    : []
  const teamMap = new Map(teams.map((t) => [t.id, t.name]))
  const tournamentIds = tournaments.map((t) => t.id)
  const provenanceRows = tournamentIds.length
    ? await db
        .select({
          entityId: schema.fieldProvenance.entityId,
          fieldName: schema.fieldProvenance.fieldName,
          sourceKind: schema.fieldProvenance.sourceKind,
          sourceUrl: schema.fieldProvenance.sourceUrl,
          sourceRevision: schema.fieldProvenance.sourceRevision,
          fetchedAt: schema.fieldProvenance.fetchedAt,
          status: schema.fieldProvenance.verificationStatus,
          note: schema.fieldProvenance.note,
        })
        .from(schema.fieldProvenance)
        .where(and(
          eq(schema.fieldProvenance.entityType, 'tournament'),
          inArray(schema.fieldProvenance.entityId, tournamentIds),
        ))
    : []
  const provenance = new Map<string, FieldProvenance[]>()
  for (const row of provenanceRows) {
    provenance.set(row.entityId, [...(provenance.get(row.entityId) || []), {
      fieldName: row.fieldName,
      sourceKind: row.sourceKind as FieldProvenance['sourceKind'],
      sourceUrl: row.sourceUrl,
      sourceRevision: row.sourceRevision || '',
      fetchedAt: row.fetchedAt || '',
      verificationStatus: row.status as FieldProvenance['verificationStatus'],
      note: row.note,
    }])
  }

  return tournaments.map((t): Tournament => {
    const sources = provenance.get(t.id) || []
    return {
      ...t,
      champion: teamMap.get(t.championTeamId) || (t.status === 'completed' ? '未知' : t.status === 'ongoing' ? '待定' : '不适用'),
      runnerUp: teamMap.get(t.runnerUpTeamId) || (t.status === 'completed' ? '未知' : t.status === 'ongoing' ? '待定' : '不适用'),
      provenance: sources,
      verificationStatus: sources.some((source) => source.verificationStatus === 'pending')
        ? 'pending'
        : sources.length && sources.every((source) => source.verificationStatus === 'verified')
          ? 'verified'
          : 'single-source',
    }
  })
}

export async function listTournaments(): Promise<TournamentSummary[]> {
  const rows = await db.select().from(schema.tournaments).orderBy(desc(schema.tournaments.year))
  const tournaments = await enrichTournamentNames(rows)

  const participantRows = await db
    .select({
      tournamentId: schema.participants.tournamentId,
      teamName: schema.teams.name,
    })
    .from(schema.participants)
    .innerJoin(schema.teams, eq(schema.participants.teamId, schema.teams.id))

  const placementRows = await db
    .select({
      tournamentId: schema.placements.tournamentId,
      rank: schema.placements.rank,
      isChinaTeam: schema.placements.isChinaTeam,
    })
    .from(schema.placements)

  const tiedCounts = buildTiedCountMap(placementRows)

  const participantMap = new Map<string, string[]>()
  for (const row of participantRows) {
    participantMap.set(row.tournamentId, [...(participantMap.get(row.tournamentId) || []), row.teamName])
  }

  const bestChinaMap = new Map<string, number>()
  for (const row of placementRows) {
    if (!row.isChinaTeam) continue
    const current = bestChinaMap.get(row.tournamentId)
    if (current == null || row.rank < current) bestChinaMap.set(row.tournamentId, row.rank)
  }

  return tournaments.map((t) => {
    const bestRank = t.status === 'completed' ? (bestChinaMap.get(t.id) ?? null) : null
    const tiedCount = bestRank != null ? (tiedCounts.get(`${t.id}:${bestRank}`) || 1) : 1
    return {
      ...t,
      summaryZh: buildSummaryZh(t),
      bestChinaRank: bestRank,
      bestChinaPlacement: bestRank != null ? placementRangeLabel(bestRank, tiedCount) : '',
      participantTeamNames: participantMap.get(t.id) || [],
    }
  })
}

export async function getTournamentDetail(idOrNo: string): Promise<TournamentDetail | null> {
  const numeric = Number(idOrNo)
  const all = await db.select().from(schema.tournaments)
  const row = all.find((t) => {
    if (t.id === idOrNo) return true
    if (!Number.isNaN(numeric) && t.tiNo === numeric) return true
    if (!Number.isNaN(numeric) && t.status === 'cancelled' && t.year === numeric) return true
    return false
  })
  if (!row) return null

  const [tournament] = await enrichTournamentNames([row])
  if (!tournament) return null

  const participantRows = await db
    .select({
      tournamentId: schema.participants.tournamentId,
      teamId: schema.participants.teamId,
      displayName: schema.participants.displayName,
      teamName: schema.teams.name,
      teamLogo: schema.teams.logo,
      teamLiquipediaUrl: schema.teams.liquipediaUrl,
      region: schema.participants.region,
      teamRegion: schema.teams.region,
      country: schema.participants.country,
      inviteType: schema.participants.inviteType,
    })
    .from(schema.participants)
    .innerJoin(schema.teams, eq(schema.participants.teamId, schema.teams.id))
    .where(eq(schema.participants.tournamentId, tournament.id))
    .orderBy(asc(schema.teams.name))

  const participants: Participant[] = participantRows.map((pRow) => ({
    tournamentId: pRow.tournamentId,
    teamId: pRow.teamId,
    teamName: pRow.displayName || pRow.teamName,
    teamLogo: pRow.teamLogo || '',
    teamLiquipediaUrl: pRow.teamLiquipediaUrl || '',
    region: translateRegion(pRow.region || pRow.teamRegion || ''),
    country: pRow.country || '',
    inviteType: translateInviteType(pRow.inviteType || '', pRow.region || pRow.teamRegion || ''),
  })).sort(compareRegionThenName)

  const participantMap = new Map(participants.map((p) => [p.teamId, p]))

  const placementRows = await db
    .select({
      tournamentId: schema.placements.tournamentId,
      rank: schema.placements.rank,
      teamId: schema.placements.teamId,
      displayName: schema.participants.displayName,
      teamName: schema.teams.name,
      teamLogo: schema.teams.logo,
      teamLiquipediaUrl: schema.teams.liquipediaUrl,
      prizeUsd: schema.placements.prizeUsd,
      isChinaTeam: schema.placements.isChinaTeam,
    })
    .from(schema.placements)
    .innerJoin(schema.teams, eq(schema.placements.teamId, schema.teams.id))
    .leftJoin(
      schema.participants,
      and(
        eq(schema.placements.tournamentId, schema.participants.tournamentId),
        eq(schema.placements.teamId, schema.participants.teamId),
      ),
    )
    .where(eq(schema.placements.tournamentId, tournament.id))
    .orderBy(asc(schema.placements.rank), asc(schema.teams.name))

  const tiedCounts = buildTiedCountMap(placementRows)

  let placements: Placement[] = placementRows.map((pRow) => {
    const tiedCount = tiedCounts.get(`${pRow.tournamentId}:${pRow.rank}`) || 1
    return {
      tournamentId: pRow.tournamentId,
      rank: pRow.rank,
      tiedCount,
      rankLabel: formatRankRange(pRow.rank, tiedCount),
      placementLabel: placementRangeLabel(pRow.rank, tiedCount),
      teamId: pRow.teamId,
      teamName: pRow.displayName || pRow.teamName,
      teamLogo: pRow.teamLogo || participantMap.get(pRow.teamId)?.teamLogo || '',
      teamLiquipediaUrl: pRow.teamLiquipediaUrl || participantMap.get(pRow.teamId)?.teamLiquipediaUrl || '',
      prizeUsd: pRow.prizeUsd || 0,
      isChinaTeam: !!pRow.isChinaTeam,
      region: participantMap.get(pRow.teamId)?.region || '',
      inviteType: participantMap.get(pRow.teamId)?.inviteType || '',
    }
  })

  if (tournament.status === 'ongoing' && !placements.length) {
    placements = participants
      .map((participant) => ({
        tournamentId: participant.tournamentId,
        rank: 0,
        tiedCount: 1,
        rankLabel: '-',
        placementLabel: '待定',
        teamId: participant.teamId,
        teamName: participant.teamName,
        teamLogo: participant.teamLogo,
        teamLiquipediaUrl: participant.teamLiquipediaUrl,
        prizeUsd: 0,
        isChinaTeam: participant.region === '中国' || participant.country === '中国',
        region: participant.region,
        inviteType: participant.inviteType,
      }))
      .sort(compareRegionThenName)
  }

  const rosterRows = await db
    .select({
      teamId: schema.rosters.teamId,
      teamName: schema.teams.name,
      teamLogo: schema.teams.logo,
      teamLiquipediaUrl: schema.teams.liquipediaUrl,
      handle: schema.players.handle,
      playerId: schema.players.id,
      role: schema.rosters.role,
      avatar: schema.players.avatar,
      playerLiquipediaUrl: schema.players.liquipediaUrl,
      playerCountry: schema.rosters.playerCountry,
      fallbackCountry: schema.players.country,
    })
    .from(schema.rosters)
    .innerJoin(schema.teams, eq(schema.rosters.teamId, schema.teams.id))
    .innerJoin(schema.players, eq(schema.rosters.playerId, schema.players.id))
    .leftJoin(
      schema.participants,
      and(
        eq(schema.rosters.tournamentId, schema.participants.tournamentId),
        eq(schema.rosters.teamId, schema.participants.teamId),
      ),
    )
    .where(eq(schema.rosters.tournamentId, tournament.id))
    .orderBy(asc(schema.teams.name), asc(schema.rosters.id))

  const rosterMap = new Map<string, TeamRoster>()
  for (const rRow of rosterRows) {
    if (!rosterMap.has(rRow.teamId)) {
      const participant = participantMap.get(rRow.teamId)
      rosterMap.set(rRow.teamId, {
        teamId: rRow.teamId,
        teamName: participant?.teamName || rRow.teamName,
        inviteType: participant?.inviteType || '',
        region: participant?.region || '',
        teamLogo: rRow.teamLogo || participant?.teamLogo || '',
        teamLiquipediaUrl: rRow.teamLiquipediaUrl || participant?.teamLiquipediaUrl || '',
        players: [],
      })
    }
    const rawCountry = rRow.playerCountry || rRow.fallbackCountry || ''
    const role = normalizeRoleLabel(rRow.role)
    rosterMap.get(rRow.teamId)!.players.push({
      playerId: rRow.playerId,
      handle: rRow.handle,
      role,
      isCoach: isCoachRole(role),
      country: rawCountry,
      countryZh: translateCountry(rawCountry),
      avatar: rRow.avatar || '',
      liquipediaUrl: rRow.playerLiquipediaUrl || '',
    } satisfies RosterEntry)
  }

  return {
    ...tournament,
    summaryZh: buildSummaryZh(tournament),
    placements,
    participants,
    rosters: Array.from(rosterMap.values()).sort(compareRegionThenName),
  }
}

export async function listTeams(): Promise<TeamSummary[]> {
  const [teamRows, aliasRows, tournamentRows, participantRows, placementRows] = await Promise.all([
    db.select().from(schema.teams).orderBy(asc(schema.teams.name)),
    db.select().from(schema.teamAliases),
    db.select().from(schema.tournaments),
    db.select().from(schema.participants),
    db.select().from(schema.placements),
  ])

  const tournamentMap = new Map(tournamentRows.map((t) => [t.id, t]))
  const tiedCounts = buildTiedCountMap(placementRows)

  const aliasMap = new Map<string, string[]>()
  for (const row of aliasRows) {
    aliasMap.set(row.teamId, [...(aliasMap.get(row.teamId) || []), row.alias])
  }

  const participantsByTeam = new Map<string, typeof participantRows>()
  for (const row of participantRows) {
    participantsByTeam.set(row.teamId, [...(participantsByTeam.get(row.teamId) || []), row])
  }

  const placementsByTeam = new Map<string, typeof placementRows>()
  for (const row of placementRows) {
    placementsByTeam.set(row.teamId, [...(placementsByTeam.get(row.teamId) || []), row])
  }

  return teamRows
    .map((team): TeamSummary | null => {
      const partRows = participantsByTeam.get(team.id) || []
      const placeRows = placementsByTeam.get(team.id) || []
      const tournamentIds = Array.from(new Set([
        ...partRows.map((r) => r.tournamentId),
        ...placeRows.map((r) => r.tournamentId),
      ]))
      if (!tournamentIds.length) return null

      const tiNos = tournamentIds
        .map((id) => tournamentMap.get(id)?.tiNo || 0)
        .filter((n) => n > 0)
        .sort((a, b) => a - b)

      let bestRank: number | null = null
      let bestTiedCount = 1
      let championshipCount = 0
      let runnerUpCount = 0
      let top4Count = 0
      let totalPrizeUsd = 0
      let isChinaTeam = false

      for (const p of placeRows) {
        if (p.isChinaTeam) isChinaTeam = true
        totalPrizeUsd += p.prizeUsd || 0
        if (p.rank === 1) championshipCount += 1
        if (p.rank === 2) runnerUpCount += 1
        if (p.rank > 0 && p.rank <= 4) top4Count += 1
        if (p.rank > 0 && (bestRank == null || p.rank < bestRank)) {
          bestRank = p.rank
          bestTiedCount = tiedCounts.get(`${p.tournamentId}:${p.rank}`) || 1
        }
      }

      const region = translateRegion(team.region || partRows[0]?.region || '')
      if (!isChinaTeam && region === '中国') isChinaTeam = true

      return {
        id: team.id,
        name: team.name,
        nameZh: team.nameZh || team.name,
        region,
        country: team.country || '',
        isChinaTeam,
        logo: team.logo || '',
        descriptionZh: team.descriptionZh || '',
        liquipediaUrl: team.liquipediaUrl || '',
        aliases: aliasMap.get(team.id) || [],
        appearances: tournamentIds.length,
        championshipCount,
        runnerUpCount,
        top4Count,
        bestRank,
        bestPlacement: bestRank != null ? placementRangeLabel(bestRank, bestTiedCount) : '待定',
        totalPrizeUsd,
        latestTiNo: tiNos.length ? tiNos[tiNos.length - 1]! : null,
        tiNos,
      }
    })
    .filter((team): team is TeamSummary => team !== null)
    .sort((a, b) =>
      b.championshipCount - a.championshipCount
      || b.appearances - a.appearances
      || b.totalPrizeUsd - a.totalPrizeUsd
      || a.name.localeCompare(b.name, 'en'),
    )
}

export async function getTeamDetail(teamId: string): Promise<TeamDetail | null> {
  const allTeams = await listTeams()
  const summary = allTeams.find((t) => t.id === teamId)
  if (!summary) return null

  const [tournamentRows, allPlacements, participantRows, rosterRows] = await Promise.all([
    db.select().from(schema.tournaments),
    db.select().from(schema.placements),
    db.select().from(schema.participants).where(eq(schema.participants.teamId, teamId)),
    db
      .select({
        tournamentId: schema.rosters.tournamentId,
        playerId: schema.players.id,
        handle: schema.players.handle,
        role: schema.rosters.role,
        avatar: schema.players.avatar,
        playerLiquipediaUrl: schema.players.liquipediaUrl,
        playerCountry: schema.rosters.playerCountry,
        fallbackCountry: schema.players.country,
      })
      .from(schema.rosters)
      .innerJoin(schema.players, eq(schema.rosters.playerId, schema.players.id))
      .where(eq(schema.rosters.teamId, teamId))
      .orderBy(asc(schema.rosters.id)),
  ])

  const tournamentMap = new Map(tournamentRows.map((t) => [t.id, t]))
  const tiedCounts = buildTiedCountMap(allPlacements)
  const placementByTournament = new Map(
    allPlacements.filter((p) => p.teamId === teamId).map((p) => [p.tournamentId, p]),
  )
  const participantByTournament = new Map(participantRows.map((p) => [p.tournamentId, p]))

  const rostersByTournament = new Map<string, RosterEntry[]>()
  for (const r of rosterRows) {
    const rawCountry = r.playerCountry || r.fallbackCountry || ''
    const role = normalizeRoleLabel(r.role)
    rostersByTournament.set(r.tournamentId, [
      ...(rostersByTournament.get(r.tournamentId) || []),
      {
        playerId: r.playerId,
        handle: r.handle,
        role,
        isCoach: isCoachRole(role),
        country: rawCountry,
        countryZh: translateCountry(rawCountry),
        avatar: r.avatar || '',
        liquipediaUrl: r.playerLiquipediaUrl || '',
      },
    ])
  }

  const tournamentIds = Array.from(new Set([
    ...participantRows.map((p) => p.tournamentId),
    ...placementByTournament.keys(),
  ]))

  const history: TeamTournamentRecord[] = tournamentIds
    .map((tournamentId): TeamTournamentRecord | null => {
      const t = tournamentMap.get(tournamentId)
      if (!t) return null
      const part = participantByTournament.get(tournamentId)
      const place = placementByTournament.get(tournamentId)
      const rank = place?.rank ?? 0
      const tiedCount = rank > 0 ? (tiedCounts.get(`${tournamentId}:${rank}`) || 1) : 1
      return {
        tournamentId,
        routeId: routeIdFor({ status: t.status as Tournament['status'], year: t.year, tiNo: t.tiNo }),
        tiNo: t.tiNo,
        year: t.year,
        city: t.city || '',
        displayName: part?.displayName || summary.name,
        inviteType: translateInviteType(part?.inviteType || '', part?.region || summary.region),
        rank,
        tiedCount,
        rankLabel: formatRankRange(rank, tiedCount),
        placementLabel: placementRangeLabel(rank, tiedCount),
        prizeUsd: place?.prizeUsd || 0,
        players: rostersByTournament.get(tournamentId) || [],
      }
    })
    .filter((row): row is TeamTournamentRecord => row !== null)
    .sort((a, b) => b.year - a.year)

  const playerAgg = new Map<string, TeamNotablePlayer>()
  for (const record of history) {
    for (const player of record.players) {
      const current = playerAgg.get(player.playerId) || {
        playerId: player.playerId,
        handle: player.handle,
        avatar: player.avatar,
        countryZh: player.countryZh,
        appearances: 0,
        titlesWithTeam: 0,
        roles: [],
        tiNos: [],
      }
      if (!current.tiNos.includes(record.tiNo)) {
        current.appearances += 1
        current.tiNos.push(record.tiNo)
        current.tiNos.sort((a, b) => a - b)
        if (record.rank === 1) current.titlesWithTeam += 1
      }
      if (player.role && !current.roles.includes(player.role)) current.roles.push(player.role)
      playerAgg.set(player.playerId, current)
    }
  }

  const notablePlayers = Array.from(playerAgg.values()).sort((a, b) =>
    b.titlesWithTeam - a.titlesWithTeam
    || b.appearances - a.appearances
    || a.handle.localeCompare(b.handle, 'en'),
  )

  const teamSummaryMap = new Map(allTeams.map((t) => [t.id, t]))
  const relatedTeams: RelatedEntityLink[] = []
  for (const group of TEAM_LINEAGE_GROUPS) {
    if (!group.ids.includes(teamId)) continue
    for (const otherId of group.ids) {
      if (otherId === teamId) continue
      const other = teamSummaryMap.get(otherId)
      if (!other) continue
      relatedTeams.push({ id: other.id, label: other.name, logo: other.logo, note: group.note })
    }
  }

  return {
    ...summary,
    history,
    notablePlayers,
    relatedTeams,
  }
}

export async function listPlayers(): Promise<PlayerSummary[]> {
  const [playerRows, aliasRows, tournamentRows, teamRows, placementRows, rosterRows] = await Promise.all([
    db.select().from(schema.players).orderBy(asc(schema.players.handle)),
    db.select().from(schema.playerAliases),
    db.select().from(schema.tournaments),
    db.select({ id: schema.teams.id, name: schema.teams.name }).from(schema.teams),
    db.select().from(schema.placements),
    db.select().from(schema.rosters),
  ])

  const tournamentMap = new Map(tournamentRows.map((t) => [t.id, t]))
  const teamNameMap = new Map(teamRows.map((t) => [t.id, t.name]))
  const tiedCounts = buildTiedCountMap(placementRows)
  const placementByKey = new Map(placementRows.map((p) => [`${p.tournamentId}:${p.teamId}`, p]))

  const aliasMap = new Map<string, string[]>()
  for (const row of aliasRows) {
    aliasMap.set(row.playerId, [...(aliasMap.get(row.playerId) || []), row.alias])
  }

  const rostersByPlayer = new Map<string, typeof rosterRows>()
  for (const row of rosterRows) {
    rostersByPlayer.set(row.playerId, [...(rostersByPlayer.get(row.playerId) || []), row])
  }

  return playerRows
    .map((player): PlayerSummary | null => {
      const entries = rostersByPlayer.get(player.id) || []
      if (!entries.length) return null

      const seenTournaments = new Set<string>()
      const tiNos: number[] = []
      const roles: string[] = []
      let championshipCount = 0
      let playerChampionshipCount = 0
      let coachChampionshipCount = 0
      let bestRank: number | null = null
      let bestTiedCount = 1
      let totalTeamPrizeUsd = 0
      let latestYear = -1
      let latestTeamId = ''
      let latestTeamName = ''
      let latestTiNo: number | null = null
      let rawCountry = player.country || ''
      let playedChinaTeam = false

      for (const entry of entries) {
        const t = tournamentMap.get(entry.tournamentId)
        if (!t) continue
        if (!rawCountry && entry.playerCountry) rawCountry = entry.playerCountry
        const role = normalizeRoleLabel(entry.role)
        if (role && !roles.includes(role)) roles.push(role)
        const place = placementByKey.get(`${entry.tournamentId}:${entry.teamId}`)
        if (place?.isChinaTeam) playedChinaTeam = true

        if (!seenTournaments.has(entry.tournamentId)) {
          seenTournaments.add(entry.tournamentId)
          if (t.tiNo > 0) tiNos.push(t.tiNo)
          if (place) {
            totalTeamPrizeUsd += place.prizeUsd || 0
            if (place.rank === 1) {
              championshipCount += 1
              if (isCoachRole(role)) coachChampionshipCount += 1
              else playerChampionshipCount += 1
            }
            if (place.rank > 0 && (bestRank == null || place.rank < bestRank)) {
              bestRank = place.rank
              bestTiedCount = tiedCounts.get(`${entry.tournamentId}:${place.rank}`) || 1
            }
          }
        }
        if (t.year > latestYear) {
          latestYear = t.year
          latestTeamId = entry.teamId
          latestTeamName = teamNameMap.get(entry.teamId) || ''
          latestTiNo = t.tiNo > 0 ? t.tiNo : null
        }
      }

      tiNos.sort((a, b) => a - b)
      const countryZh = translateCountry(rawCountry)
      const isChinaPlayer = countryZh === '中国' || countryZh === '中国澳门' || (playedChinaTeam && !countryZh)

      return {
        id: player.id,
        handle: player.handle,
        realName: player.realName || '',
        country: rawCountry,
        countryZh,
        region: translateRegion(player.region),
        avatar: player.avatar || '',
        liquipediaUrl: player.liquipediaUrl || '',
        aliases: aliasMap.get(player.id) || [],
        isChinaPlayer,
        appearances: seenTournaments.size,
        championshipCount,
        playerChampionshipCount,
        coachChampionshipCount,
        bestRank,
        bestPlacement: bestRank != null ? placementRangeLabel(bestRank, bestTiedCount) : '待定',
        totalTeamPrizeUsd,
        roles,
        latestTeamId,
        latestTeamName,
        latestTiNo,
        tiNos,
      }
    })
    .filter((player): player is PlayerSummary => player !== null)
    .sort((a, b) =>
      b.championshipCount - a.championshipCount
      || b.appearances - a.appearances
      || (a.bestRank ?? 99) - (b.bestRank ?? 99)
      || a.handle.localeCompare(b.handle, 'en'),
    )
}

export async function getPlayerDetail(playerId: string): Promise<PlayerDetail | null> {
  const allPlayers = await listPlayers()
  const summary = allPlayers.find((p) => p.id === playerId)
  if (!summary) return null

  const [tournamentRows, teamRows, allPlacements, participantRows, playerRosters] = await Promise.all([
    db.select().from(schema.tournaments),
    db.select().from(schema.teams),
    db.select().from(schema.placements),
    db.select().from(schema.participants),
    db.select().from(schema.rosters).where(eq(schema.rosters.playerId, playerId)),
  ])

  const tournamentMap = new Map(tournamentRows.map((t) => [t.id, t]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const tiedCounts = buildTiedCountMap(allPlacements)
  const placementByKey = new Map(allPlacements.map((p) => [`${p.tournamentId}:${p.teamId}`, p]))
  const participantByKey = new Map(participantRows.map((p) => [`${p.tournamentId}:${p.teamId}`, p]))

  const history: PlayerTournamentRecord[] = playerRosters
    .map((entry): PlayerTournamentRecord | null => {
      const t = tournamentMap.get(entry.tournamentId)
      const team = teamMap.get(entry.teamId)
      if (!t || !team) return null
      const part = participantByKey.get(`${entry.tournamentId}:${entry.teamId}`)
      const place = placementByKey.get(`${entry.tournamentId}:${entry.teamId}`)
      const rank = place?.rank ?? 0
      const tiedCount = rank > 0 ? (tiedCounts.get(`${entry.tournamentId}:${rank}`) || 1) : 1
      const role = normalizeRoleLabel(entry.role)
      return {
        tournamentId: entry.tournamentId,
        routeId: routeIdFor({ status: t.status as Tournament['status'], year: t.year, tiNo: t.tiNo }),
        tiNo: t.tiNo,
        year: t.year,
        teamId: entry.teamId,
        teamName: part?.displayName || team.name,
        teamLogo: team.logo || '',
        isChinaTeam: !!place?.isChinaTeam,
        role,
        isCoach: isCoachRole(role),
        rank,
        tiedCount,
        rankLabel: formatRankRange(rank, tiedCount),
        placementLabel: placementRangeLabel(rank, tiedCount),
        prizeUsd: place?.prizeUsd || 0,
      }
    })
    .filter((row): row is PlayerTournamentRecord => row !== null)
    .sort((a, b) => b.year - a.year)

  // Compute top TI teammates from shared (tournamentId, teamId) rosters.
  const sharedKeys = new Set(history.map((h) => `${h.tournamentId}:${h.teamId}`))
  const tournamentIds = Array.from(new Set(history.map((h) => h.tournamentId)))
  const coRosterRows = tournamentIds.length
    ? await db
        .select({
          tournamentId: schema.rosters.tournamentId,
          teamId: schema.rosters.teamId,
          playerId: schema.players.id,
          handle: schema.players.handle,
          avatar: schema.players.avatar,
          country: schema.players.country,
          playerCountry: schema.rosters.playerCountry,
        })
        .from(schema.rosters)
        .innerJoin(schema.players, eq(schema.rosters.playerId, schema.players.id))
        .where(inArray(schema.rosters.tournamentId, tournamentIds))
    : []

  const teammateMap = new Map<string, PlayerTeammateRow>()
  for (const row of coRosterRows) {
    if (row.playerId === playerId) continue
    if (!sharedKeys.has(`${row.tournamentId}:${row.teamId}`)) continue
    const tiNo = tournamentMap.get(row.tournamentId)?.tiNo || 0
    const current = teammateMap.get(row.playerId) || {
      playerId: row.playerId,
      handle: row.handle,
      avatar: row.avatar || '',
      countryZh: translateCountry(row.playerCountry || row.country || ''),
      sharedCount: 0,
      sharedTiNos: [],
    }
    if (tiNo > 0 && !current.sharedTiNos.includes(tiNo)) {
      current.sharedCount += 1
      current.sharedTiNos.push(tiNo)
      current.sharedTiNos.sort((a, b) => a - b)
    }
    teammateMap.set(row.playerId, current)
  }

  const teammates = Array.from(teammateMap.values())
    .sort((a, b) => b.sharedCount - a.sharedCount || a.handle.localeCompare(b.handle, 'en'))
    .slice(0, 12)

  const playerSummaryMap = new Map(allPlayers.map((p) => [p.id, p]))
  const relatedPlayers: RelatedEntityLink[] = []
  for (const group of PLAYER_LINEAGE_GROUPS) {
    if (!group.ids.includes(playerId)) continue
    for (const otherId of group.ids) {
      if (otherId === playerId) continue
      const other = playerSummaryMap.get(otherId)
      if (!other) continue
      relatedPlayers.push({ id: other.id, label: other.handle, note: group.note })
    }
  }

  return {
    ...summary,
    history,
    teammates,
    relatedPlayers,
  }
}

export async function getRankings(): Promise<RankingsData> {
  const tournaments = (await listTournaments()).filter((t) => t.status === 'completed')
  const tournamentMap = new Map(tournaments.map((t) => [t.id, t]))

  const [placementRows, teamList, playerList] = await Promise.all([
    db
      .select({
        tournamentId: schema.placements.tournamentId,
        rank: schema.placements.rank,
        teamId: schema.placements.teamId,
        teamName: schema.teams.name,
        teamLogo: schema.teams.logo,
        teamLiquipediaUrl: schema.teams.liquipediaUrl,
        isChinaTeam: schema.placements.isChinaTeam,
      })
      .from(schema.placements)
      .innerJoin(schema.teams, eq(schema.placements.teamId, schema.teams.id)),
    listTeams(),
    listPlayers(),
  ])

  const tiedCounts = buildTiedCountMap(placementRows)

  const placementsByTournament = new Map<string, typeof placementRows>()
  for (const row of placementRows) {
    placementsByTournament.set(row.tournamentId, [...(placementsByTournament.get(row.tournamentId) || []), row])
  }

  const champions: ChampionRow[] = tournaments.map((t) => {
    const champion = (placementsByTournament.get(t.id) || []).find((p) => p.rank === 1)
    const runnerUp = (placementsByTournament.get(t.id) || []).find((p) => p.rank === 2)
    return {
      tiNo: t.tiNo,
      year: t.year,
      teamId: champion?.teamId || t.championTeamId,
      teamName: champion?.teamName || t.champion,
      teamLogo: champion?.teamLogo || '',
      runnerUpTeamId: runnerUp?.teamId || t.runnerUpTeamId,
      runnerUpName: runnerUp?.teamName || t.runnerUp,
      prizePoolUsd: t.prizePoolUsd,
      isChinaTeam: champion?.isChinaTeam || false,
      routeId: t.routeId,
    }
  })

  const prizePools = tournaments
    .map((t) => {
      const champion = (placementsByTournament.get(t.id) || []).find((p) => p.rank === 1)
      return {
        tiNo: t.tiNo,
        year: t.year,
        prizePoolUsd: t.prizePoolUsd,
        championName: champion?.teamName || t.champion,
        isChinaChampion: champion?.isChinaTeam || false,
        routeId: t.routeId,
      }
    })
    .filter((row): row is typeof row & { prizePoolUsd: number } => row.prizePoolUsd != null)
    .sort((a, b) => b.prizePoolUsd - a.prizePoolUsd)

  const chinaTeams: ChinaAggregateRow[] = tournaments
    .map((t) => {
      const china = (placementsByTournament.get(t.id) || [])
        .filter((p) => p.isChinaTeam)
        .sort((a, b) => a.rank - b.rank)
      const best = china[0]
      const tiedCount = best ? (tiedCounts.get(`${t.id}:${best.rank}`) || 1) : 1
      return {
        tiNo: t.tiNo,
        year: t.year,
        bestTeamId: best?.teamId || '',
        bestTeamName: best?.teamName || '—',
        bestRank: best?.rank || 99,
        bestPlacement: best ? placementRangeLabel(best.rank, tiedCount) : '未参赛',
        routeId: t.routeId,
      }
    })
    .sort((a, b) => a.bestRank - b.bestRank)

  const championTournamentIds = Array.from(
    new Set(
      placementRows
        .filter((row) => row.rank === 1)
        .map((row) => row.tournamentId),
    ),
  )
  const championRosters = championTournamentIds.length
    ? await db
        .select({
          tournamentId: schema.rosters.tournamentId,
          teamId: schema.rosters.teamId,
          teamName: schema.teams.name,
          role: schema.rosters.role,
          playerId: schema.players.id,
          handle: schema.players.handle,
          country: schema.players.country,
          playerCountry: schema.rosters.playerCountry,
          region: schema.players.region,
          avatar: schema.players.avatar,
          liquipediaUrl: schema.players.liquipediaUrl,
        })
        .from(schema.rosters)
        .innerJoin(schema.players, eq(schema.rosters.playerId, schema.players.id))
        .innerJoin(schema.teams, eq(schema.rosters.teamId, schema.teams.id))
        .innerJoin(
          schema.placements,
          and(
            eq(schema.rosters.tournamentId, schema.placements.tournamentId),
            eq(schema.rosters.teamId, schema.placements.teamId),
          ),
        )
        .where(and(inArray(schema.rosters.tournamentId, championTournamentIds), eq(schema.placements.rank, 1)))
    : []

  const playerChampionMap = new Map<string, PlayerChampionRow>()
  for (const row of championRosters) {
    const tournament = tournamentMap.get(row.tournamentId)
    if (!tournament) continue
    const tiNo = tournament.tiNo
    const rawCountry = row.country || row.playerCountry || ''
    const role = normalizeRoleLabel(row.role)
    const coach = isCoachRole(role)
    const current = playerChampionMap.get(row.playerId) || {
      playerId: row.playerId,
      handle: row.handle,
      country: rawCountry,
      countryZh: translateCountry(rawCountry),
      region: translateRegion(row.region),
      avatar: row.avatar || '',
      liquipediaUrl: row.liquipediaUrl || '',
      championshipCount: 0,
      playerChampionshipCount: 0,
      coachChampionshipCount: 0,
      championshipTiNos: [],
      championshipYears: [],
      championships: [],
    }
    if (!current.championshipTiNos.includes(tiNo)) {
      current.championshipTiNos.push(tiNo)
      current.championshipTiNos.sort((a, b) => a - b)
      current.championshipYears.push(tournament.year)
      current.championshipYears.sort((a, b) => a - b)
      current.championships.push({
        tiNo,
        year: tournament.year,
        routeId: tournament.routeId,
        teamId: row.teamId,
        teamName: row.teamName,
        role,
        isCoach: coach,
      })
      current.championships.sort((a, b) => a.tiNo - b.tiNo)
      current.championshipCount += 1
      if (coach) current.coachChampionshipCount += 1
      else current.playerChampionshipCount += 1
    }
    playerChampionMap.set(row.playerId, current)
  }

  const playerChampions = Array.from(playerChampionMap.values()).sort((a, b) => {
    if (b.championshipCount !== a.championshipCount) return b.championshipCount - a.championshipCount
    if (b.playerChampionshipCount !== a.playerChampionshipCount) {
      return b.playerChampionshipCount - a.playerChampionshipCount
    }
    return a.handle.localeCompare(b.handle)
  })

  const championTisByTeam = new Map<string, number[]>()
  for (const c of champions) {
    if (!c.teamId) continue
    championTisByTeam.set(c.teamId, [...(championTisByTeam.get(c.teamId) || []), c.tiNo].sort((a, b) => a - b))
  }

  const toTeamRanking = (t: TeamSummary): TeamRankingRow => ({
    teamId: t.id,
    teamName: t.name,
    teamLogo: t.logo,
    region: t.region,
    isChinaTeam: t.isChinaTeam,
    appearances: t.appearances,
    championshipCount: t.championshipCount,
    runnerUpCount: t.runnerUpCount,
    top4Count: t.top4Count,
    bestRank: t.bestRank ?? 99,
    bestPlacement: t.bestPlacement,
    totalPrizeUsd: t.totalPrizeUsd,
    championTiNos: championTisByTeam.get(t.id) || [],
  })

  const teamChampions = teamList
    .filter((t) => t.championshipCount > 0)
    .map(toTeamRanking)
    .sort((a, b) =>
      b.championshipCount - a.championshipCount
      || b.runnerUpCount - a.runnerUpCount
      || b.totalPrizeUsd - a.totalPrizeUsd,
    )

  const teamEarnings = [...teamList]
    .sort((a, b) => b.totalPrizeUsd - a.totalPrizeUsd || b.championshipCount - a.championshipCount)
    .slice(0, 20)
    .map(toTeamRanking)

  const playerAppearances: PlayerAppearanceRow[] = [...playerList]
    .sort((a, b) =>
      b.appearances - a.appearances
      || b.championshipCount - a.championshipCount
      || (a.bestRank ?? 99) - (b.bestRank ?? 99)
      || a.handle.localeCompare(b.handle, 'en'),
    )
    .slice(0, 20)
    .map((p) => ({
      playerId: p.id,
      handle: p.handle,
      country: p.country,
      countryZh: p.countryZh,
      avatar: p.avatar,
      appearances: p.appearances,
      championshipCount: p.championshipCount,
      playerChampionshipCount: p.playerChampionshipCount,
      coachChampionshipCount: p.coachChampionshipCount,
      bestRank: p.bestRank ?? 99,
      bestPlacement: p.bestPlacement,
      tiNos: p.tiNos,
      latestTeamName: p.latestTeamName,
    }))

  return { champions, playerChampions, prizePools, chinaTeams, teamChampions, teamEarnings, playerAppearances }
}

export async function getStats(): Promise<StatsData> {
  const [tournaments, rankings, teamList, playerList] = await Promise.all([
    listTournaments(),
    getRankings(),
    listTeams(),
    listPlayers(),
  ])
  const officialTournaments = tournaments.filter((t) => t.status !== 'cancelled')
  const max = [...rankings.prizePools].sort((a, b) => b.prizePoolUsd - a.prizePoolUsd)[0]
  return {
    totalTIs: officialTournaments.length,
    championsCount: rankings.champions.length,
    chinaChampionsCount: rankings.champions.filter((row) => row.isChinaTeam).length,
    maxPrizePool: max?.prizePoolUsd || 0,
    maxPrizeTiNo: max?.tiNo || 0,
    totalTeamsCount: teamList.length,
    totalPlayersCount: playerList.length,
  }
}

export async function getChinaPerformance(tournamentId: string): Promise<ChinaPerformance | null> {
  const detail = await getTournamentDetail(tournamentId)
  if (!detail) return null
  const chinaPlacements = detail.placements
    .filter((p) => p.isChinaTeam)
    .sort((a, b) => a.rank - b.rank)

  if (!chinaPlacements.length) {
    return {
      tournamentId: detail.id,
      tiNo: detail.tiNo,
      bestTeamName: '—',
      bestRank: 99,
      bestPlacement: '未参赛',
      summary:
        detail.status === 'cancelled'
          ? '该届赛事已取消，未产生中国战队成绩。'
          : detail.status === 'ongoing'
            ? '本届参赛名单已定，中国战队最终成绩待定。'
            : '本届无中国战队进入最终排名记录。',
      teams: [],
    }
  }

  const best = chinaPlacements[0]!
  return {
    tournamentId: detail.id,
    tiNo: detail.tiNo,
    bestTeamName: best.teamName,
    bestRank: best.rank,
    bestPlacement: best.placementLabel,
    summary: detail.chinaSummary || `${best.teamName} 取得中国战队本届最佳成绩：${best.placementLabel}。`,
    teams: chinaPlacements.map((p) => ({
      teamId: p.teamId,
      teamName: p.teamName,
      teamLogo: p.teamLogo || '',
      rank: p.rank,
      tiedCount: p.tiedCount,
      rankLabel: p.rankLabel,
      placement: p.placementLabel,
      prizeUsd: p.prizeUsd,
      teamLiquipediaUrl: p.teamLiquipediaUrl || '',
    })),
  }
}

export async function getChinaChronicle(): Promise<ChinaChronicle> {
  const tournaments = (await listTournaments()).filter((t) => t.status === 'completed')
  const details = await Promise.all(tournaments.map((t) => getTournamentDetail(t.id)))

  const editions: ChinaChronicleEdition[] = []
  let totalTitles = 0
  let totalRunnerUps = 0
  let totalTop4Finishes = 0
  let totalTeamEntries = 0
  let totalChinaPrizeUsd = 0

  for (const detail of details) {
    if (!detail) continue
    const chinaPlacements = detail.placements
      .filter((p) => p.isChinaTeam)
      .sort((a, b) => a.rank - b.rank || a.teamName.localeCompare(b.teamName, 'en'))
    const best = chinaPlacements[0]
    const chinaPrize = chinaPlacements.reduce((sum, p) => sum + (p.prizeUsd || 0), 0)

    totalTeamEntries += chinaPlacements.length
    totalChinaPrizeUsd += chinaPrize
    for (const p of chinaPlacements) {
      if (p.rank === 1) totalTitles += 1
      if (p.rank === 2) totalRunnerUps += 1
      if (p.rank > 0 && p.rank <= 4) totalTop4Finishes += 1
    }

    const championRoster = best?.rank === 1
      ? detail.rosters.find((r) => r.teamId === best.teamId)?.players || []
      : undefined

    editions.push({
      tournamentId: detail.id,
      routeId: detail.routeId,
      tiNo: detail.tiNo,
      year: detail.year,
      city: detail.city,
      prizePoolUsd: detail.prizePoolUsd,
      bestTeamId: best?.teamId || '',
      bestTeamName: best?.teamName || '—',
      bestTeamLogo: best?.teamLogo || '',
      bestRank: best?.rank || 99,
      bestPlacement: best?.placementLabel || '未参赛',
      summary: detail.chinaSummary || (best ? `${best.teamName} 取得中国战队本届最佳成绩：${best.placementLabel}。` : '本届无中国战队记录。'),
      chinaTeamCount: chinaPlacements.length,
      chinaTotalPrizeUsd: chinaPrize,
      teams: chinaPlacements.map((p) => ({
        teamId: p.teamId,
        teamName: p.teamName,
        teamLogo: p.teamLogo || '',
        rank: p.rank,
        tiedCount: p.tiedCount,
        rankLabel: p.rankLabel,
        placement: p.placementLabel,
        prizeUsd: p.prizeUsd,
        teamLiquipediaUrl: p.teamLiquipediaUrl || '',
      })),
      championRoster,
    })
  }

  editions.sort((a, b) => b.tiNo - a.tiNo)
  const champions = editions.filter((e) => e.bestRank === 1).sort((a, b) => a.tiNo - b.tiNo)

  return {
    totalTitles,
    totalRunnerUps,
    totalTop4Finishes,
    totalTeamEntries,
    totalChinaPrizeUsd,
    champions,
    editions,
  }
}
