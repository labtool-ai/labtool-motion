import fs from 'node:fs'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'
import { serve } from '../scripts/serve.mjs'

const exec = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => p && fs.existsSync(p))
if (!exec) throw new Error('Set CHROME_PATH to a Chromium executable')
const local = process.env.MOTION_TEST_URL ? null : await serve()
const base = process.env.MOTION_TEST_URL || 'http://127.0.0.1:' + local.address().port
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const external = [],
  errors = [],
  report = {}
const out = 'artifacts'
fs.mkdirSync(out, { recursive: true })
let browser
try {
  browser = await puppeteer.launch({
    executablePath: exec,
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(7000)
  const requests = []
  page.on('request', (r) => {
    if (r.url().startsWith('http')) {
      requests.push(new URL(r.url()).pathname)
      if (new URL(r.url()).origin !== new URL(base).origin) external.push(r.url())
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack?.slice(0, 350))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text().slice(0, 300))
  })
  const go = async (url) => {
    requests.length = 0
    await page.goto(base + url)
    await page.waitForSelector('body[data-ready=true]')
    await wait(280)
  }
  const click = async (q, scope = page) => {
    await scope.click(q)
    await wait(120)
  }
  const shot = async (name) => {
    await wait(210)
    await page.screenshot({ path: out + '/' + name + '.png' })
  }
  const motions = () => requests.filter((u) => u.includes('/assets/motions/'))
  const viewport = async (width, height) => {
    await page.setViewport({ width, height })
    await wait(180)
  }
  const checkLocale = async () => {
    const cjk = await page.evaluate(() =>
      [
        document.body.innerText,
        ...Array.from(document.querySelectorAll('[title],[aria-label],[placeholder]'), (e) =>
          [e.title, e.getAttribute('aria-label'), e.placeholder].join(' '),
        ),
      ]
        .filter((t) => /[\u4e00-\u9fff]/.test(t))
        .map((s) => s.replaceAll('简体中文', ''))
        .filter((t) => /[\u4e00-\u9fff]/.test(t)),
    )
    assert.deepEqual(cjk, [])
  }
  const total = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .reduce(
          (n, e) => n + e.decodedBodySize,
          performance.getEntriesByType('navigation')[0].decodedBodySize,
        ),
    )
  const client = await page.createCDPSession()
  const downloads = fs.mkdtempSync(out + '/downloads-')
  await client.send('Page.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: fs.realpathSync(downloads),
  })
  await page.setCacheEnabled(false)
  try {
    await viewport(1440, 920)
    await go('/studio/index.html?project=qa')
    await checkLocale()
    assert.equal(motions().length, 0)
    assert.ok(requests.some((p) => p.endsWith('female.bin')))
    assert.ok(
      !requests.some(
        (p) =>
          (/male\.bin$/.test(p) && !p.endsWith('female.bin')) ||
          /study\.json|\/video-|GLTF(Exporter|Loader)|\/capture-/.test(p),
      ),
    )
    report.startup = { bytes: await total(), requests: [...requests] }
    await shot('editor')
    await click('#male')
    await page.waitForSelector('#male.active')
    assert.equal(requests.filter((p) => p.endsWith('/male.bin')).length, 1)
    await click('#female')
    await click('#artFigure')
    await page.waitForSelector('#artFigure.active')
    assert.ok(requests.some((p) => p.endsWith('study.json')))
    await click('#standardFigure')
    assert.ok(!requests.some((s) => s.includes('/GLTFExporter-')))
    await click('#save')
    await page.waitForFunction(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/GLTFExporter-')),
    )
    await wait(650)
    const model = fs.readdirSync(downloads).find((f) => f.endsWith('.glb'))
    assert.ok(model)
    assert.equal(
      fs
        .readFileSync(downloads + '/' + model)
        .subarray(0, 4)
        .toString(),
      'glTF',
    )
    await click('#camera')
    await checkLocale()
    await click('#motion')
    await shot('cameras')
    await checkLocale()
    const clipped = await page.$$eval('#moves .tile span', (spans) =>
      spans.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
    )
    assert.deepEqual(clipped, [])
    await click('#close')
    await click('#newActor')
    await page.waitForSelector('#assets[open]')
    await checkLocale()
    await click('#assets .assetTabs button:nth-child(3)')
    await click('#assets .assetList button:first-child')
    await click('#projectMenuButton')
    await click('#language')
    await page.waitForSelector('html[lang="zh-CN"] body[data-ready="true"]')
    assert.equal(await page.$eval('#actorName', (e) => e.value), 'Actor A')
    assert.match(await page.$eval('#propsList', (e) => e.textContent), /球体/)
    await shot('chinese')
    await go('/studio/index.html?demo=crossing&project=walk-test')
    report.crossing = { bytes: await total(), initialClips: [...motions()] }
    assert.ok(motions().length > 0 && motions().length <= 5)
    assert.ok(!requests.some((p) => p.endsWith('/study.json')))
    await checkLocale()
    await shot('crossing')
    await click('#cutPlay')
    await wait(500)
    await click('#cutPlay')
    assert.ok(await page.$eval('#clock', (e) => +e.textContent > 0))
    await click('.trackGroup .tr:nth-child(2) .leftTrack button[title="Add action"]')
    await page.waitForSelector('#actionLibrary[open]')
    await wait(750)
    await checkLocale()
    assert.equal(await page.$$eval('[data-action]', (a) => a.length), 144)
    assert.ok(motions().length < 50, 'visible cards should load only a subset')
    assert.equal(await page.$('.actionSources'), null)
    report.openLibrary = [...motions()]
    await shot('motions')
    await page.type('.actionSearch input', 'knockdown')
    await wait(430)
    assert.equal(await page.$$eval('[data-action]', (a) => a.length), 1)
    await click('[data-action="knock"]')
    await click('#actionLibrary .active')
    await page.waitForSelector('#actionLibrary', { hidden: true })
    await wait(210)
    assert.equal(
      await page.evaluate(() => window.getStoryboard()['labtool.pose.movement.v1'].A.at(-1).type),
      'knock',
    )
    assert.equal(motions().filter((p) => p.endsWith('/knock.bin')).length, 1)
    await page.reload()
    await page.waitForSelector('body[data-ready=true]')
    await click('#cutPlay')
    await wait(310)
    await click('#cutPlay')
    assert.equal(
      await page.evaluate(() => window.getStoryboard()['labtool.pose.movement.v1'].A.at(-1).type),
      'knock',
    )
    await click('#shotList .shot .dline span')
    await click('#shotList .shot>button')
    await checkLocale()
    await shot('live')
    await click('#leave')
    await click('#guide')
    await page.waitForSelector('#introTour[open]')
    for (let i = 0; i < 7; i++) {
      assert.equal(await page.$eval('#tourCount', (e) => e.textContent), i + 1 + '/7')
      await checkLocale()
      if (!i) await shot('tour')
      await click('#tourNext')
    }
    await viewport(390, 844)
    await shot('mobile')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await click('.trackGroup .tr:nth-child(2) .leftTrack button[title="Add action"]')
    await page.waitForSelector('#actionLibrary[open]')
    await wait(390)
    await shot('mobile-library')
    assert.ok(await page.$eval('#actionLibrary', (e) => e.scrollWidth <= e.clientWidth + 1))
    await viewport(1280, 840)
    await go('/studio/index.html?project=cuts')
    await click('#camTab')
    await click('#saveView')
    await click('#dropAdd')
    await click('#shotMenu button')
    await click('#cutExport')
    await page.waitForFunction(() => document.querySelector('#exit').textContent === 'Close', {
      timeout: 80000,
    })
    await wait(300)
    const file = fs.readdirSync(downloads).find((f) => f.endsWith('.mp4'))
    assert.ok(file, 'Video missing')
    assert.ok(requests.some((p) => p.includes('/video-')))
    assert.equal(
      fs
        .readFileSync(downloads + '/' + file)
        .subarray(4, 8)
        .toString(),
      'ftyp',
    )
    report.mp4 = fs.statSync(downloads + '/' + file).size
    await page.goto(base + '/examples/react/')
    const frame = async () => {
      await page.waitForFunction(
        () => document.querySelector('iframe')?.contentDocument?.body.dataset.ready === 'true',
      )
      return (await page.$('iframe')).contentFrame()
    }
    const a = await frame()
    await click('#addActor', a)
    await a.waitForSelector('[data-actor="B"]')
    await wait(520)
    await page.select('header select', 'example-b')
    await wait(380)
    const b = await frame()
    assert.equal(await b.$$eval('[data-actor]', (e) => e.length), 1)
    await page.select('header select', 'example-a')
    await wait(380)
    const restored = await frame()
    assert.equal(await restored.$$eval('[data-actor]', (e) => e.length), 2)
    await click('header button')
    await page.waitForFunction(
      () => document.querySelector('iframe').contentDocument?.documentElement.lang === 'zh-CN',
    )
    await frame()
    await shot('react')
    await page.goto(base + '/examples/vanilla/')
    await frame()
    assert.deepEqual(errors, [])
    assert.deepEqual(external, [])
    fs.writeFileSync(out + '/network.json', JSON.stringify(report, null, 2))
    console.log(
      'PASS',
      report.startup.bytes,
      'bytes on first load;',
      report.crossing.initialClips.length,
      'crossing clips;',
      report.openLibrary.length,
      'after opening;',
      report.mp4,
      'bytes MP4',
    )
  } catch (e) {
    await shot('failure')
    console.error('URL', page.url(), await page.evaluate(() => document.body.innerText.slice(0, 320)))
    throw e
  }
} finally {
  await browser?.close()
  local?.close()
}
