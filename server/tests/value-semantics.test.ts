import test from 'node:test'
import assert from 'node:assert/strict'

import {
  formatPrizePool,
  formatRankRange,
  formatShortUsd,
  isCoachRole,
  normalizeRoleLabel,
  placementRangeLabel,
  translateCountry,
} from '../../shared/ti-values'

test('prize pool presentation distinguishes unknown, pending, not applicable, and zero', () => {
  assert.equal(formatPrizePool(null, 'completed'), '未知')
  assert.equal(formatPrizePool(null, 'ongoing'), '待定')
  assert.equal(formatPrizePool(null, 'cancelled'), '不适用')
  assert.equal(formatPrizePool(0, 'completed'), '$0')
  assert.equal(formatPrizePool(1_600_000, 'completed'), '$1,600,000')
  assert.equal(formatShortUsd(40_018_195), '$40.02M')
  assert.equal(formatShortUsd(61_939), '$62K')
})

test('country, role, and tied placement range formatting normalize source values', () => {
  assert.equal(translateCountry('China'), '中国')
  assert.equal(translateCountry('cn'), '中国')
  assert.equal(translateCountry('United States'), '美国')
  assert.equal(translateCountry('Slovak Republic'), '斯洛伐克')
  assert.equal(translateCountry('xx'), '未知')
  assert.equal(normalizeRoleLabel('head coach'), '主教练')
  assert.equal(isCoachRole('教练'), true)
  assert.equal(isCoachRole('主教练'), true)
  assert.equal(isCoachRole('1 号位'), false)
  assert.equal(formatRankRange(5, 2), '5–6')
  assert.equal(formatRankRange(9, 4), '9–12')
  assert.equal(placementRangeLabel(1, 1), '冠军')
  assert.equal(placementRangeLabel(5, 2), '5–6 名')
})
