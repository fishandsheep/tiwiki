import { expect, test } from '@playwright/test'

test('visitor can reach a complete tournament record, team archive, and player archive', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: /Ti 百科/ })).toBeVisible()

  await page.goto('/ti/6')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('第六届')
  await expect(page.getByText('Wings Gaming', { exact: true }).first()).toBeVisible()
  const teamLogo = page.locator('img[alt="Wings Gaming logo"]').first()
  await expect(teamLogo).toHaveAttribute('src', /\/media\/liquipedia\/teams\//)
  await expect.poll(async () => teamLogo.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const regionCell = page.locator('td').filter({ hasText: '中国' }).first()
  if (await regionCell.isVisible()) {
    await expect(regionCell).toHaveCSS('white-space', 'nowrap')
  }
  await expect(page.getByText('数据截至')).toBeVisible()
  await expect(page.getByRole('link', { name: '报告数据问题' })).toHaveAttribute('href', /github\.com\/fishandsheep\/tiwiki\/issues\/new/)

  // Navigate to team archive page from tournament detail
  await page.getByRole('link', { name: /Wings Gaming/ }).first().click()
  await expect(page).toHaveURL(/\/teams\/wings$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Wings Gaming' })).toBeVisible()
  await expect(page.getByText('$9,139,002').first()).toBeVisible()

  // Navigate to player archive page from team roster
  await page.getByRole('link', { name: /shadow/ }).first().click()
  await expect(page).toHaveURL(/\/players\/shadow$/)
  await expect(page.getByRole('heading', { level: 1, name: 'shadow' })).toBeVisible()

  expect(errors).toEqual([])
})

test('static search finds official aliases and Chinese nicknames without network search requests', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  await page.goto('/search')
  const box = page.getByRole('searchbox', { name: '搜索 Ti 百科' })
  await box.fill('made in thailand')
  await expect(page.getByRole('link', { name: /MiTH\.Trust/ })).toBeVisible()

  await box.fill('萧瑟')
  await expect(page.getByRole('link', { name: /Ame/ })).toBeVisible()

  await box.fill('雪碧')
  await expect(page.getByRole('link', { name: /Team Spirit/ })).toBeVisible()

  expect(requests.filter((url) => url.includes('query=') || url.includes('search='))).toEqual([])
})

test('global command search palette opens via button or keyboard and navigates cleanly', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '打开快速搜索' }).first().click()
  const dialog = page.getByRole('dialog', { name: '快速搜索 Ti 百科' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('searchbox').fill('护国神翼')
  const wingsResult = dialog.getByRole('button', { name: /战队 Wings Gaming/ })
  await expect(wingsResult).toBeVisible()
  await wingsResult.click()
  await expect(page).toHaveURL(/\/teams\/wings$/)
})

test('keyboard user can bypass repeated navigation', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  const skipLink = page.getByRole('link', { name: '跳到主要内容' })
  await expect(skipLink).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
})

test('reduced motion keeps content visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/ti')
  await expect(page.getByRole('heading', { level: 1, name: '历届赛事' })).toBeVisible()
  await expect(page.locator('.reveal').first()).toBeVisible()
})

test('archive surfaces, rankings role filter, adjacent navigation, zero horizontal overflow, and 404 remain reachable', async ({ page }) => {
  for (const path of ['/', '/ti', '/ti/15', '/china', '/rankings', '/teams', '/players', '/teams/team-spirit', '/players/ame']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `${path} should not overflow horizontally`).toBeLessThanOrEqual(1)
  }

  await page.goto('/china')
  await expect(page.getByRole('heading', { level: 1, name: '中国战队的 Ti 征程' })).toBeVisible()
  await expect(page.locator('svg[aria-label="历届中国战队最佳名次走势折线图"]')).toBeVisible()

  await page.goto('/rankings')
  await expect(page.getByRole('heading', { level: 1, name: '榜单与纪录' })).toBeVisible()
  await expect(page.locator('svg[aria-label="Ti1 到最新一届奖金池柱状趋势图"]')).toBeVisible()
  await page.getByRole('button', { name: '含教练' }).click()
  await expect(page.getByRole('link', { name: 'Aui_2000' }).first()).toBeVisible()

  await page.goto('/ti/6')
  await expect(page.getByRole('navigation', { name: '相邻赛事' }).getByRole('link', { name: /Ti5/ })).toBeVisible()

  const response = await page.goto('/not-a-real-page')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1, name: '这页还没收录' })).toBeVisible()
})
