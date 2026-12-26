import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answers, ask, pdf, register } from './helpers'

/** No accessibility mistakes that a program can find, and nothing wider than the screen. */
async function check(page: Page, name: string) {
  await page.waitForTimeout(400) // lets the page finish moving
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`), name).toEqual([])
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${name}: too wide`).toBeLessThanOrEqual(0)
  await page.screenshot({ path: `test-results/pages/${test.info().project.name}-${name}.png` })
}

for (const theme of ['light', 'dark'] as const) {
  test(`every page in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/auth/refresh')) problems.push(`${r.status()} ${r.url()}`) })

    for (const [name, path] of [['landing', '/'], ['login', '/login'], ['register', '/register'], ['forgot', '/forgot-password'], ['missing', '/no/such/page']]) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      await check(page, `${theme}-${name}`)
    }
    await register(page)
    await check(page, `${theme}-chat-empty`)
    await page.goto('/app/knowledge')
    await page.getByLabel('Choose PDF files').setInputFiles(pdf('handbook.pdf', 'Every employee receives twenty five vacation days.'))
    await expect(page.getByRole('list', { name: 'Documents' })).toContainText('Ready')
    await check(page, `${theme}-knowledge`)
    await page.goto('/app/chat')
    await page.getByRole('button', { name: 'Attach documents' }).click()
    await page.getByRole('checkbox', { name: /handbook/ }).check()
    await check(page, `${theme}-attach`)
    await page.getByRole('button', { name: 'Use 1 selected' }).click()
    await ask(page, 'Build it')
    await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('Stop the running answer')).toHaveCount(0)
    await check(page, `${theme}-chat`)
    for (const name of ['usage', 'settings']) {
      await page.goto(`/app/${name}`)
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
      await check(page, `${theme}-${name}`)
    }
    expect(problems).toEqual([])
  })
}
