import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { rm, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const port = 5203
const origin = `http://127.0.0.1:${port}`
const sessionId = 'audience-test-0001'
const fixture = `data/sessions/${sessionId}.jsonl`
const event = {
  version: 1, type: 'diagram.update', sequence: 1, timestamp: new Date().toISOString(), sessionId,
  input: { text: 'The client calls the API.', previousText: '', state: {}, model: 'deepseek-1214-ultra' },
  result: { patch: { 'Client>API': 'calls' }, state: { 'Client>API': 'calls' }, model: 'test-model', latencyMs: 100, usage: null },
}
await writeFile(fixture, `${JSON.stringify(event)}\n`)
const server = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', GIT_PROOF_PUSH: 'false' }, stdio: 'ignore' })
let browser

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try { if ((await fetch(`${origin}/api/health`)).ok) return } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('Audience test server did not start')
}

try {
  await waitForServer()
  const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  browser = await chromium.launch({ headless: true, ...(existsSync(systemChrome) ? { executablePath: systemChrome } : {}) })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const presenter = await context.newPage()
  await presenter.goto(origin, { waitUntil: 'networkidle' })
  await presenter.getByRole('button', { name: 'Share live' }).click()
  const copied = await presenter.evaluate(() => navigator.clipboard.readText())
  assert.match(copied, /\/share\/[a-f0-9-]{36}$/)

  const audience = await context.newPage()
  const errors = []
  audience.on('pageerror', (error) => errors.push(error.message))
  await audience.route('**/api/audience/view', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ language: 'zh', sequence: 1, texts: ['客户端调用 API。'], labels: { Client: '客户端', API: '接口', calls: '调用' } }) })
  })
  await audience.goto(`${origin}/share/${sessionId}`, { waitUntil: 'domcontentloaded' })
  await audience.getByText('Live with the presenter').waitFor()
  assert.equal(await audience.locator('.node').count(), 2)
  assert.equal(await audience.locator('.composer').count(), 0)
  await audience.getByLabel('Audience language').selectOption('zh')
  await audience.getByText('客户端调用 API。', { exact: true }).waitFor()
  assert.equal(await audience.locator('.node-label').allTextContents().then((items) => items.includes('客户端')), true)
  assert.equal(await audience.locator('.edge text').first().textContent(), '调用')
  await audience.setViewportSize({ width: 390, height: 844 })
  assert.equal(await audience.evaluate(() => document.body.scrollWidth), 390)
  assert.deepEqual(errors, [])
  console.log('Audience smoke passed: share link, SSE history, independent Chinese view, read-only transcript, and mobile layout.')
} finally {
  await browser?.close()
  server.kill('SIGTERM')
  await rm(fixture, { force: true })
}
