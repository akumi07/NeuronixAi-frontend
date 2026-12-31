import { expect, test } from '@playwright/test'
import { answers, ask, codeFor, newEmail, PASSWORD, pdf, register } from './helpers'

const HANDBOOK = pdf('handbook.pdf', 'Welcome to the company handbook.', 'Vacation: every employee receives twenty five days of paid vacation each year.')

test('register, chat with an automatic and a chosen agent, sign out and in', async ({ page }) => {
  const email = await register(page)
  await ask(page, 'Good morning')
  await expect(answers(page).first()).toContainText('Hello from the general agent.')
  await expect(answers(page).first()).toContainText('This is a job for the general agent.')
  await expect(page).toHaveURL(/\/app\/chat\/\d+$/)
  await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible() // the answer is complete

  await page.getByRole('button', { name: 'Agent: Auto' }).click()
  await page.getByText('Turns a goal into clear steps').click()
  await ask(page, 'My week')
  await expect(page.getByRole('article', { name: 'Answer from the Planning agent' })).toContainText('Start small.')

  await page.reload()
  await expect(answers(page)).toHaveCount(2)

  await page.getByRole('button', { name: email }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await page.goto('/app/chat')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('link', { name: 'Good morning' })).toBeVisible()
})

test('knowledge base, upload, notification, citation, then from PDF to code with stop and continue', async ({ page }) => {
  await register(page)
  await page.getByRole('link', { name: 'Knowledge' }).click()
  await page.getByRole('button', { name: 'New knowledge base' }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Company')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('heading', { name: 'Company' })).toBeVisible()
  await page.getByLabel('Choose PDF files').setInputFiles([HANDBOOK, pdf('scan.pdf', ''), { name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('no') }])

  const documents = page.getByRole('list', { name: 'Documents' })
  await expect(documents.getByRole('listitem').filter({ hasText: 'handbook.pdf' })).toContainText('Ready')
  await expect(documents.getByRole('listitem').filter({ hasText: 'scan.pdf' })).toContainText('contains no text')
  await expect(page.getByRole('list', { name: 'Uploads' })).toContainText('doesn’t look like a valid PDF')
  await expect(page.getByRole('status', { name: 'News' }).getByText('“handbook.pdf” is ready')).toBeVisible()
  await page.getByRole('button', { name: /^Notifications/ }).click()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('“handbook.pdf” is ready')
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: 'New chat', exact: true }).click()
  await page.getByRole('button', { name: 'Attach documents' }).click()
  await page.getByRole('checkbox', { name: /Company/ }).check()
  await page.getByRole('button', { name: 'Use 1 selected' }).click()
  await ask(page, 'How many vacation days do I get?')
  await expect(answers(page).first()).toContainText('You get twenty five days')
  await page.getByRole('button', { name: 'Source 1: handbook.pdf, page 2' }).click()
  await expect(page.getByRole('dialog', { name: 'handbook.pdf' })).toContainText('twenty five days of paid vacation')
  await page.keyboard.press('Escape')
  await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible()

  await ask(page, 'Here’s my requirements PDF, build it')
  const build = answers(page).nth(1)
  await expect(build).toContainText('print("hello")')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(build).toContainText('stopped before it was finished')
  await expect(build.getByRole('list', { name: 'Steps' })).toContainText('Plan, finished')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(build.getByRole('list', { name: 'Steps' })).toContainText('Code, finished', { timeout: 20_000 })
  await expect(build.getByRole('button', { name: 'Copy answer' })).toBeVisible()
  await expect(answers(page)).toHaveCount(2) // the same answer went on
  await expect(page.getByRole('list', { name: 'Messages' }).getByRole('heading', { name: 'Requirements' })).toHaveCount(1)
  await page.reload()
  await expect(answers(page)).toHaveCount(2)
})

test('planning and coding work as a team without a document', async ({ page }) => {
  await register(page)
  await ask(page, 'Plan a small app and write the code')
  const steps = answers(page).first().getByRole('list', { name: 'Steps' })
  await expect(steps).toContainText('Plan, finished')
  await expect(steps).toContainText('Code, finished', { timeout: 20_000 })
  await expect(steps.getByRole('listitem')).toHaveCount(2)
})

test('every page has its own title', async ({ page }) => {
  await register(page)
  await expect(page).toHaveTitle('Chat · NeuronixAI')
  for (const name of ['Knowledge', 'Usage', 'Settings']) {
    await page.getByRole('link', { name }).click()
    await expect(page).toHaveTitle(`${name} · NeuronixAI`)
  }
})

test('an answer goes on while the user is elsewhere, or closes the page', async ({ page }) => {
  await register(page)
  await ask(page, 'Write code')
  await expect(answers(page).first()).toContainText('print("hello")')
  await page.getByRole('link', { name: 'Usage' }).click()
  await expect(page.getByRole('heading', { name: 'Usage' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Chats' }).getByRole('link', { name: 'Write code' }).click()
  await expect(answers(page).first()).toContainText('print("hello")')

  await page.reload() // the browser lets go of the stream
  await expect(answers(page).first()).toContainText('Still being answered')
  await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('status', { name: 'News' }).getByText('“Write code” is finished.')).toBeVisible()
})

test('chats can be searched, renamed and deleted', async ({ page }) => {
  await register(page)
  for (const text of ['First topic', 'Second topic']) {
    await page.getByRole('link', { name: 'New chat', exact: true }).click()
    await ask(page, text)
    await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible()
  }
  const chats = page.getByRole('navigation', { name: 'Chats' })
  await chats.getByLabel('Search your chats').fill('first')
  await expect(chats.getByRole('listitem')).toHaveCount(1)
  await chats.getByRole('listitem').hover()
  await chats.getByRole('button', { name: 'Rename “First topic”' }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('My first chat')
  await page.keyboard.press('Enter')
  await expect(chats.getByRole('link', { name: 'My first chat' })).toBeVisible()
  await chats.getByLabel('Search your chats').fill('')
  await chats.getByRole('listitem').filter({ hasText: 'Second topic' }).hover()
  await chats.getByRole('button', { name: 'Delete “Second topic”' }).click()
  await page.getByRole('button', { name: 'Delete chat' }).click()
  await expect(chats.getByRole('listitem')).toHaveCount(1)
  await expect(page).toHaveURL(/\/app\/chat$/)
})

test('forgotten password with a code by email', async ({ page }) => {
  const email = await register(page, newEmail())
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: /send|code/i }).click()
  await expect(page.getByLabel('Digit 1 of 6')).toBeVisible()
  const code = await codeFor(email)
  await page.getByLabel('Digit 1 of 6').pressSequentially(code[0])
  for (let i = 1; i < 6; i++) await page.getByLabel(`Digit ${i + 1} of 6`).pressSequentially(code[i])
  await page.getByLabel('New password', { exact: true }).fill('another-horse-2')
  await page.getByLabel(/confirm/i).fill('another-horse-2')
  await page.getByRole('button', { name: /password/i }).last().click()
  await expect(page.getByText('Password updated')).toBeVisible()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('another-horse-2')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
})

test('all data can be deleted, with the password', async ({ page }) => {
  await register(page)
  await ask(page, 'Good morning')
  await expect(answers(page).first().getByRole('button', { name: 'Copy answer' })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Delete all my data' }).click()
  const dialog = page.getByRole('alertdialog')
  await dialog.getByLabel('Password', { exact: true }).fill('wrong')
  await dialog.getByRole('button', { name: 'Delete everything' }).click()
  await expect(dialog).toContainText('This password is not correct')
  await dialog.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByText('Your chats will appear here.')).toBeVisible()
})
