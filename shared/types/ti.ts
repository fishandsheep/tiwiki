import type { TournamentStatus } from '../ti-values'

export type { TournamentStatus } from '../ti-values'

export interface FieldProvenance {
  fieldName: string
  sourceKind: 'official' | 'liquipedia' | 'wikipedia' | 'curated'
  sourceUrl: string
  sourceRevision: string
  fetchedAt: string
  verificationStatus: 'verified' | 'single-source' | 'pending'
  note: string
}

export interface Tournament {
  id: string
  routeId: string
  tiNo: number
  status: TournamentStatus
  name: string
  nameZh: string
  year: number
  startDate: string
  endDate: string
  country: string
  city: string
  venue: string
  prizePoolUsd: number | null
  champion: string
  runnerUp: string
  championTeamId: string
  runnerUpTeamId: string
  summaryZh: string
  chinaSummary: string
  liquipediaUrl?: string
  fetchedAt: string
  verificationStatus: 'verified' | 'single-source' | 'pending'
  provenance: FieldProvenance[]
}

export interface Team {
  id: string
  name: string
  nameZh: string
  region: string
  country: string
  logo: string
  logoSourceUrl?: string
  descriptionZh: string
  liquipediaUrl?: string
}

export interface Placement {
  tournamentId: string
  rank: number
  tiedCount: number
  rankLabel: string
  placementLabel: string
  teamId: string
  teamName: string
  prizeUsd: number
  isChinaTeam: boolean
  region?: string
  inviteType?: string
  teamLogo?: string
  teamLiquipediaUrl?: string
}

export interface Participant {
  tournamentId: string
  teamId: string
  teamName: string
  region: string
  country: string
  inviteType: string
  teamLogo: string
  teamLiquipediaUrl?: string
}

export interface RosterEntry {
  playerId: string
  handle: string
  role: string
  isCoach: boolean
  country: string
  countryZh: string
  avatar: string
  liquipediaUrl?: string
}

export interface TeamRoster {
  teamId: string
  teamName: string
  inviteType: string
  region: string
  teamLogo: string
  teamLiquipediaUrl?: string
  players: RosterEntry[]
}

export interface TournamentDetail extends Tournament {
  placements: Placement[]
  participants: Participant[]
  rosters: TeamRoster[]
}

export interface ChinaTeamResult {
  teamId: string
  teamName: string
  teamLogo?: string
  rank: number
  tiedCount: number
  rankLabel: string
  placement: string
  prizeUsd: number
  teamLiquipediaUrl?: string
}

export interface ChinaPerformance {
  tournamentId: string
  tiNo: number
  bestTeamName: string
  bestRank: number
  bestPlacement: string
  summary: string
  teams: ChinaTeamResult[]
}

export interface ChinaChronicleEdition {
  tournamentId: string
  routeId: string
  tiNo: number
  year: number
  city: string
  prizePoolUsd: number | null
  bestTeamId: string
  bestTeamName: string
  bestTeamLogo: string
  bestRank: number
  bestPlacement: string
  summary: string
  chinaTeamCount: number
  chinaTotalPrizeUsd: number
  teams: ChinaTeamResult[]
  championRoster?: RosterEntry[]
}

export interface ChinaChronicle {
  totalTitles: number
  totalRunnerUps: number
  totalTop4Finishes: number
  totalTeamEntries: number
  totalChinaPrizeUsd: number
  champions: ChinaChronicleEdition[]
  editions: ChinaChronicleEdition[]
}

export interface TournamentSummary extends Tournament {
  bestChinaRank: number | null
  bestChinaPlacement: string
  participantTeamNames: string[]
}

export interface ChampionRow {
  tiNo: number
  year: number
  teamId: string
  teamName: string
  teamLogo: string
  runnerUpTeamId: string
  runnerUpName: string
  prizePoolUsd: number | null
  isChinaTeam: boolean
  routeId: string
}

export interface PlayerChampionshipRecord {
  tiNo: number
  year: number
  routeId: string
  teamId: string
  teamName: string
  role: string
  isCoach: boolean
}

export interface PlayerChampionRow {
  playerId: string
  handle: string
  country: string
  countryZh: string
  region: string
  avatar: string
  liquipediaUrl?: string
  championshipCount: number
  playerChampionshipCount: number
  coachChampionshipCount: number
  championshipTiNos: number[]
  championshipYears: number[]
  championships: PlayerChampionshipRecord[]
}

export interface PrizePoolRow {
  tiNo: number
  year: number
  prizePoolUsd: number
  championName: string
  isChinaChampion: boolean
  routeId: string
}

export interface ChinaAggregateRow {
  tiNo: number
  year: number
  bestTeamId: string
  bestTeamName: string
  bestRank: number
  bestPlacement: string
  routeId: string
}

export interface TeamRankingRow {
  teamId: string
  teamName: string
  teamLogo: string
  region: string
  isChinaTeam: boolean
  appearances: number
  championshipCount: number
  runnerUpCount: number
  top4Count: number
  bestRank: number
  bestPlacement: string
  totalPrizeUsd: number
  championTiNos: number[]
}

export interface PlayerAppearanceRow {
  playerId: string
  handle: string
  country: string
  countryZh: string
  avatar: string
  appearances: number
  championshipCount: number
  playerChampionshipCount: number
  coachChampionshipCount: number
  bestRank: number
  bestPlacement: string
  tiNos: number[]
  latestTeamName: string
}

export interface RankingsData {
  champions: ChampionRow[]
  playerChampions: PlayerChampionRow[]
  prizePools: PrizePoolRow[]
  chinaTeams: ChinaAggregateRow[]
  teamChampions: TeamRankingRow[]
  teamEarnings: TeamRankingRow[]
  playerAppearances: PlayerAppearanceRow[]
}

export interface StatsData {
  totalTIs: number
  championsCount: number
  chinaChampionsCount: number
  maxPrizePool: number
  maxPrizeTiNo: number
  totalTeamsCount: number
  totalPlayersCount: number
}

export interface TeamSummary {
  id: string
  name: string
  nameZh: string
  region: string
  country: string
  isChinaTeam: boolean
  logo: string
  descriptionZh: string
  liquipediaUrl: string
  aliases: string[]
  appearances: number
  championshipCount: number
  runnerUpCount: number
  top4Count: number
  bestRank: number | null
  bestPlacement: string
  totalPrizeUsd: number
  latestTiNo: number | null
  tiNos: number[]
}

export interface TeamTournamentRecord {
  tournamentId: string
  routeId: string
  tiNo: number
  year: number
  city: string
  displayName: string
  inviteType: string
  rank: number
  tiedCount: number
  rankLabel: string
  placementLabel: string
  prizeUsd: number
  players: RosterEntry[]
}

export interface TeamNotablePlayer {
  playerId: string
  handle: string
  avatar: string
  countryZh: string
  appearances: number
  titlesWithTeam: number
  roles: string[]
  tiNos: number[]
}

export interface RelatedEntityLink {
  id: string
  label: string
  logo?: string
  note: string
}

export interface TeamDetail extends TeamSummary {
  history: TeamTournamentRecord[]
  notablePlayers: TeamNotablePlayer[]
  relatedTeams: RelatedEntityLink[]
}

export interface PlayerSummary {
  id: string
  handle: string
  realName: string
  country: string
  countryZh: string
  region: string
  avatar: string
  liquipediaUrl: string
  aliases: string[]
  isChinaPlayer: boolean
  appearances: number
  championshipCount: number
  playerChampionshipCount: number
  coachChampionshipCount: number
  bestRank: number | null
  bestPlacement: string
  totalTeamPrizeUsd: number
  roles: string[]
  latestTeamId: string
  latestTeamName: string
  latestTiNo: number | null
  tiNos: number[]
}

export interface PlayerTournamentRecord {
  tournamentId: string
  routeId: string
  tiNo: number
  year: number
  teamId: string
  teamName: string
  teamLogo: string
  isChinaTeam: boolean
  role: string
  isCoach: boolean
  rank: number
  tiedCount: number
  rankLabel: string
  placementLabel: string
  prizeUsd: number
}

export interface PlayerTeammateRow {
  playerId: string
  handle: string
  avatar: string
  countryZh: string
  sharedCount: number
  sharedTiNos: number[]
}

export interface PlayerDetail extends PlayerSummary {
  history: PlayerTournamentRecord[]
  teammates: PlayerTeammateRow[]
  relatedPlayers: RelatedEntityLink[]
}

export interface SearchEntry {
  id: string
  kind: 'tournament' | 'team' | 'player'
  label: string
  description: string
  href: string
  keywords: string
  badge?: string
  isChina?: boolean
  priority?: number
}
