export type TournamentStatus = 'completed' | 'ongoing' | 'cancelled'

export function formatPrizePool(amount: number | null, status: TournamentStatus): string {
  if (amount == null) {
    if (status === 'cancelled') return '不适用'
    if (status === 'ongoing') return '待定'
    return '未知'
  }
  return `$${amount.toLocaleString('en-US')}`
}

export function formatShortUsd(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`
  if (amount >= 1_000) return `$${Math.round(amount / 1_000)}K`
  return `$${amount}`
}

export function formatRankRange(rank: number, tiedCount = 1): string {
  if (rank <= 0) return '-'
  if (tiedCount > 1) return `${rank}–${rank + tiedCount - 1}`
  return String(rank)
}

export function placementRangeLabel(rank: number, tiedCount = 1): string {
  if (rank <= 0) return '待定'
  if (tiedCount <= 1) {
    switch (rank) {
      case 1:
        return '冠军'
      case 2:
        return '亚军'
      case 3:
        return '季军'
      case 4:
        return '殿军'
      default:
        return `第 ${rank} 名`
    }
  }
  return `${rank}–${rank + tiedCount - 1} 名`
}

export function isCoachRole(role?: string | null): boolean {
  const value = (role || '').trim().toLowerCase()
  if (!value) return false
  return value.includes('教练') || value.includes('coach')
}

export function normalizeRoleLabel(role?: string | null): string {
  const value = (role || '').trim()
  if (!value) return '选手'
  const lower = value.toLowerCase()
  if (lower === 'head coach') return '主教练'
  if (lower === 'assistant coach') return '助理教练'
  if (lower === 'coach') return '教练'
  return value
}

const COUNTRY_ZH_MAP: Record<string, string> = {
  argentina: '阿根廷',
  australia: '澳大利亚',
  austria: '奥地利',
  belarus: '白俄罗斯',
  belgium: '比利时',
  bolivia: '玻利维亚',
  'bosnia and herzegovina': '波黑',
  brazil: '巴西',
  bulgaria: '保加利亚',
  canada: '加拿大',
  china: '中国',
  cn: '中国',
  croatia: '克罗地亚',
  'czech republic': '捷克',
  czechia: '捷克',
  cz: '捷克',
  denmark: '丹麦',
  dk: '丹麦',
  estonia: '爱沙尼亚',
  finland: '芬兰',
  france: '法国',
  fr: '法国',
  germany: '德国',
  de: '德国',
  greece: '希腊',
  indonesia: '印度尼西亚',
  israel: '以色列',
  jordan: '约旦',
  kazakhstan: '哈萨克斯坦',
  kyrgyzstan: '吉尔吉斯斯坦',
  laos: '老挝',
  lebanon: '黎巴嫩',
  macau: '中国澳门',
  malaysia: '马来西亚',
  my: '马来西亚',
  mexico: '墨西哥',
  moldova: '摩尔多瓦',
  netherlands: '荷兰',
  nicaragua: '尼加拉瓜',
  'north macedonia': '北马其顿',
  norway: '挪威',
  pakistan: '巴基斯坦',
  peru: '秘鲁',
  philippines: '菲律宾',
  ph: '菲律宾',
  poland: '波兰',
  romania: '罗马尼亚',
  russia: '俄罗斯',
  ru: '俄罗斯',
  serbia: '塞尔维亚',
  singapore: '新加坡',
  sg: '新加坡',
  'slovak republic': '斯洛伐克',
  slovakia: '斯洛伐克',
  'south korea': '韩国',
  sweden: '瑞典',
  thailand: '泰国',
  th: '泰国',
  ukraine: '乌克兰',
  'united kingdom': '英国',
  uk: '英国',
  'united states': '美国',
  us: '美国',
  usa: '美国',
  xx: '未知',
}

export function translateCountry(country?: string | null): string {
  const value = (country || '').trim()
  if (!value) return ''
  return COUNTRY_ZH_MAP[value.toLowerCase()] || value
}

const CITY_ZH_MAP: Record<string, string> = {
  cologne: '科隆',
  seattle: '西雅图',
  vancouver: '温哥华',
  shanghai: '上海',
  stockholm: '斯德哥尔摩',
  bucharest: '布加勒斯特',
  singapore: '新加坡',
  copenhagen: '哥本哈根',
  hamburg: '汉堡',
}

export function translateCity(city?: string | null): string {
  const value = (city || '').trim()
  if (!value) return ''
  return CITY_ZH_MAP[value.toLowerCase()] || value
}
