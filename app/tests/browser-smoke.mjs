import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const port = 5197
const origin = `http://127.0.0.1:${port}`
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
let browser

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${origin}/api/health`)
      if (response.ok) return
    } catch { /* The server is still starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('Test server did not start')
}

try {
  await waitForServer()
  const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  browser = await chromium.launch({
    headless: true,
    ...(existsSync(systemChrome) ? { executablePath: systemChrome } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['microphone'] })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => { errors.push(error.message); console.error('Browser page error:', error.stack) })
  const requests = []

  await page.addInitScript(() => {
    class FakeRecognition {
      continuous = false
      interimResults = false
      lang = ''
      maxAlternatives = 1
      onresult = null
      onerror = null
      onend = null
      start() { window.__testRecognition = this }
      stop() { this.onend?.() }
      abort() {}
    }
    window.SpeechRecognition = FakeRecognition
    window.webkitSpeechRecognition = FakeRecognition
    const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (...args) => {
      const stream = await getUserMedia(...args)
      window.__testMicStream = stream
      return stream
    }
  })

  await page.route('**/api/diagram', async (route) => {
    const input = route.request().postDataJSON()
    requests.push(input)
    const first = { 'Client>API Gateway': 'sends requests' }
    const second = { 'API Gateway>Billing': 'forwards' }
    let patch = requests.length === 1 ? first : requests.length === 2 ? second : {}
    let nextState = { ...input.state, ...patch }
    if (input.text === 'Show financial results.') {
      patch = { 'canvas.type': 'finance', 'canvas.title': 'FY26 revenue', 'canvas.unit': 'USD billions', 'metric.Total revenue': '$245B', 'series.Cloud.Revenue': '120', 'series.Cloud.Growth': '21%', 'series.Productivity.Revenue': '80', 'series.Productivity.Growth': '14%' }
      nextState = patch
    }
    if (input.text === 'Show a trade map.') {
      patch = { 'canvas.type': 'map', 'canvas.title': 'Global trade', 'geo.China': 'Exporter', 'geo.Germany': 'Importer', 'geo.United States': 'Importer', 'China>Germany': 'ships goods', 'China>United States': 'ships goods' }
      nextState = patch
    }
    await new Promise((resolve) => setTimeout(resolve, 80))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ patch, state: nextState, model: 'test-model', latencyMs: 123, usage: null, proof: { sequence: requests.length, github: 'disabled' } }),
    })
  })

  await page.goto(origin, { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.node').count(), 0)
  assert.equal(await page.locator('.transcript-entry').count(), 0)
  await page.getByRole('heading', { name: 'Give your ideas a shape.' }).waitFor()
  await page.getByRole('button', { name: 'New session' }).click()
  assert.equal(await page.locator('.node').count(), 0)
  await page.getByRole('heading', { name: 'Give your ideas a shape.' }).waitFor()

  await page.getByLabel('Language model').selectOption('deepseek-1214-ultra')
  await page.getByLabel('Or type a thought').fill('The client sends requests to the API gateway.')
  await page.getByLabel('Or type a thought').press('Enter')
  await page.locator('.transcript-entry.done').waitFor()
  assert.equal(await page.locator('.node').count(), 2)
  assert.equal(requests[0].model, 'deepseek-1214-ultra')
  assert.deepEqual(requests[0].state, {})

  await page.getByLabel('Or type a thought').fill('The gateway forwards requests to Billing.')
  await page.getByLabel('Or type a thought').press('Enter')
  await page.locator('.transcript-entry.done').nth(1).waitFor()
  assert.equal(await page.locator('.node').count(), 3)
  assert.deepEqual(requests[1].state, { 'Client>API Gateway': 'sends requests' })
  assert.equal(requests[1].previousText, 'The client sends requests to the API gateway.')

  await page.getByLabel('Or type a thought').fill('Show financial results.')
  await page.getByLabel('Or type a thought').press('Enter')
  await page.getByText('FY26 revenue', { exact: true }).waitFor()
  assert.equal(await page.locator('.finance-table tbody tr').count(), 2)
  assert.equal(await page.locator('.kpi').count(), 1)
  await page.getByLabel('Or type a thought').fill('Show a trade map.')
  await page.getByLabel('Or type a thought').press('Enter')
  await page.getByText('Global trade', { exact: true }).waitFor()
  assert.equal(await page.locator('.map-place').count(), 3)
  assert.equal(await page.locator('.map-routes path').count(), 2)

  await page.locator('.mic-button').click()
  await page.getByText('Listening… speak naturally').waitFor()
  assert.equal(await page.evaluate(() => window.__testMicStream.getTracks().every((track) => track.readyState === 'live')), true)
  await page.evaluate(() => {
    window.__testRecognition.onresult({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: 'A queue smooths' } }],
    })
  })
  await page.locator('.transcript-entry.interim').waitFor()
  assert.match(await page.locator('.transcript-entry.interim').innerText(), /A queue smooths/)
  await page.locator('.mic-button').click()
  await page.getByText('Start speaking', { exact: true }).first().waitFor()
  assert.equal(await page.evaluate(() => window.__testMicStream.getTracks().every((track) => track.readyState === 'ended')), true)

  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  assert.deepEqual(errors, [])
  console.log('Browser smoke passed: rendering, API updates, model selection, microphone lifecycle, interim speech, and mobile overflow.')
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
