import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const port = 5207
const origin = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', GIT_PROOF_PUSH: 'false' },
  stdio: ['ignore', 'ignore', 'inherit'],
})
let browser
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode != null) throw Error('Could not start presentation test server')
    if (await fetch(origin + '/api/health').then(r => r.ok, () => false)) break
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  browser = await chromium.launch({ headless: true, ...(existsSync(chrome) ? { executablePath: chrome } : {}) })
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(8000)
  const errors = []
  const edits = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort())
  await page.route('**/api/diagram', route => {
    const req = route.request().postDataJSON()
    edits.push(req)
    const patch = edits.length === 1 ? { 'Mic>Browser': 'audio' } : { 'Codex>Nexus': 'coding' }
    return route.fulfill({ json: { state: { ...req.state, ...patch }, patch, latencyMs: 190 } })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const slide = async label => {
    await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).click()
    await page.locator('.talk-sheet').waitFor()
  }
  const art = () => page.locator('.talk-sheet img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())))
  const inspect = async () => {
    await art()
    const id = await page.locator('.talk').getAttribute('data-page')
    const overflow = await page.locator('.talk-stage').evaluate(el => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
    if (process.env.TALK_PREVIEW) {
      console.log(id, overflow)
      await page.screenshot({ path: process.env.TALK_PREVIEW + '/' + id + '.png' })
    }
    assert.equal(overflow[0], 0, id + ' overflows horizontally')
  }
  await page.goto(origin)
  await button('Presentation mode').click()
  await page.locator('.talk-four img').first().waitFor()
  assert.equal(await page.locator('.talk-four img').count(), 4)
  await button('Speaker notes').click()
  await page.locator('.talk-notes').waitFor()
  await button('Speaker notes').click()
  await inspect()
  await page.locator('.talk-four button').first().click()
  await button('Close enlarged image').waitFor()
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowRight')
  await art()
  await button('draw.io').click()
  await inspect()
  await slide('Ten benchmark cases')
  for (const option of await page.locator('.talk-cases button').all()) {
    await option.click()
    await art()
  }
  await inspect()
  await slide('Live architecture')
  const share = () => page.getByText('Audience view', { exact: true }).getAttribute('href')
  const firstUrl = await share()
  await page.locator('.talk-line').click()
  await page.getByText('Mic', { exact: true }).waitFor()
  await inspect()
  await button('Backup diagram').click()
  await art()
  await button('Live canvas').click()
  for (const label of ['Education', 'Earnings call', 'Investor pitch']) {
    await slide(label)
    await inspect()
  }
  await slide('Continue the live diagram')
  assert.equal(await share(), firstUrl)
  await page.locator('.talk-line').click()
  await page.getByText('Nexus', { exact: true }).waitFor()
  assert.equal(edits.length, 2)
  assert.equal(edits[0].sessionId, edits[1].sessionId)
  assert.equal(edits[1].state['Mic>Browser'], 'audio')
  assert.equal(edits[1].previousText, edits[0].text)
  await inspect()
  await slide('Architecture & roadmap')
  await inspect()
  await slide('Benchmark results')
  await inspect()
  const [recording] = await Promise.all([page.waitForEvent('popup'), page.locator('.talk-source').click()])
  await recording.locator('#runStats').getByText('188.9 ms', { exact: true }).waitFor({ timeout: 12000 })
  await recording.close()
  await slide('188.9 ms & WebRTC')
  await inspect()
  await slide('Nexus savings')
  await inspect()
  await slide('As We Speak')
  await inspect()
  await button('Exit presentation').click()
  await page.getByText('Nexus', { exact: true }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin + '/presentation#latency')
  await page.locator('.talk-latency').waitFor()
  await button('Toggle navigation').click()
  await slide('Who it helps')
  await art()
  assert.equal(await page.locator('.talk-stage').evaluate(el => el.clientWidth >= el.scrollWidth), true)
  assert.deepEqual(errors, [])
  console.log('Presentation passed: navigation, art, replay, fallback, shared session, workspace return, mobile.')
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
