import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { BACKEND_LOG } from './ports.mjs'

export const PASSWORD = 'correct-horse-1'
let count = 0
export const newEmail = () => `e2e-${Date.now()}-${process.pid}-${++count}@example.com`

export async function register(page: Page, email = newEmail()) {
  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel(/confirm/i).fill(PASSWORD)
  await page.getByRole('button', { name: /create/i }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
  return email
}

/** In development, the backend writes emails to its log. */
export async function codeFor(email: string): Promise<string> {
  let code: string | undefined
  await expect.poll(() => (code = readFileSync(BACKEND_LOG, 'utf8').split(`To: ${email}`).at(-1)?.match(/\b\d{6}\b/)?.[0])).toBeTruthy()
  return code as string
}

export async function ask(page: Page, message: string) {
  await page.getByLabel('Your message').fill(message)
  await page.keyboard.press('Enter')
}

export const answers = (page: Page) => page.getByRole('article')

/** A real PDF with one line of text per page. */
export function pdf(name: string, ...pages: string[]) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  pages.forEach((text, i) => {
    const content = `BT /F1 12 Tf 40 700 Td (${text}) Tj ET`
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  })
  let file = '%PDF-1.4\n'
  const offsets = objects.map((body, i) => { const at = file.length; file += `${i + 1} 0 obj\n${body}\nendobj\n`; return at })
  const xref = file.length
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(file, 'latin1') }
}
