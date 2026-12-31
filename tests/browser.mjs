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
        (p) => p.endsWith('/male.bin') || /study\.json|\/video-|GLTF(Exporter|Loader)|\/capture-/.test(p),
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
    await click('[data-locale="zh-CN"]')
    await page.waitForSelector('html[lang="zh-CN"] body[data-ready="true"]')
    assert.equal(await page.$eval('#actorName', (e) => e.value), 'Actor A')
    assert.match(await page.$eval('#propsList', (e) => e.textContent), /球体/)
    await shot('chinese')
    for (const tag of ['zh-Hant', 'ja', 'ko', 'en']) {
      const messages = JSON.parse(fs.readFileSync('src/locales/' + tag + '.json', 'utf8'))
      await click('#projectMenuButton')
      await click('#language')
      await click('[data-locale="' + tag + '"]')
      await page.waitForSelector('html[lang="' + tag + '"] body[data-ready="true"]')
      assert.equal(new URL(page.url()).searchParams.get('project'), 'qa')
      assert.equal(await page.$eval('#output', (button) => button.textContent.trim()), messages.export)
      assert.equal(await page.$eval('#actorName', (e) => e.value), 'Actor A')
    }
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
    const nativeReady = async (count, locale = 'en', actors = 1) => {
      await page.waitForFunction(
        (count, locale, actors) => {
          const hosts = Array.from(document.querySelectorAll('[data-motion-host]'))
          const first = hosts[0]?.shadowRoot
          return (
            hosts.length === count &&
            hosts.every((el) => el.shadowRoot?.querySelector('[data-ready=true]')) &&
            first.querySelector('motion-page').lang === locale &&
            first.querySelectorAll('[data-actor]').length === actors
          )
        },
        {},
        count,
        locale,
        actors,
      )
      assert.equal(await page.$('iframe'), null)
      assert.ok(
        await page.evaluate(
          () => !window.getStoryboard && !window.__storyboard && !window.saveMotionScene,
        ),
      )
    }
    const local = (selector) => '[data-motion-host] >>> ' + selector
    await nativeReady(1)
    await click(local('#addActor'))
    await nativeReady(1, 'en', 2)
    await page.select('#example-project', 'example-b')
    await nativeReady(1)
    await page.select('#example-project', 'example-a')
    await nativeReady(1, 'en', 2)
    await page.select('#locale', 'zh-CN')
    await nativeReady(1, 'zh-CN', 2)
    await shot('react')
    const oldSurface = await page.evaluateHandle(() =>
      document
        .querySelector('[data-motion-host]')
        .shadowRoot.querySelector('#stage canvas')
        .getContext('webgl2'),
    )
    await click('#toggle')
    assert.equal(await page.$('[data-motion-host]'), null)
    await page.waitForFunction((gl) => gl.isContextLost(), {}, oldSurface)
    await oldSurface.dispose()
    await click('#toggle')
    await nativeReady(1, 'zh-CN', 2)
    await viewport(1850, 900)
    await page.goto(base + '/examples/react/?dual=1')
    await nativeReady(2, 'en', 2)
    await click(local('#addActor'))
    await nativeReady(2, 'en', 3)
    assert.deepEqual(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-motion-host]'), (el) => [
          el.shadowRoot.querySelector('motion-page').lang,
          el.shadowRoot.querySelectorAll('[data-actor]').length,
        ]),
      ),
      [
        ['en', 3],
        ['zh-CN', 1],
      ],
    )
    await shot('dual')
    await viewport(1440, 920)
    await page.goto(base + '/examples/react/?demo=crossing')
    await nativeReady(1, 'en', 2)
    await click(local('#cutPlay'))
    await wait(480)
    await click(local('#cutPlay'))
    assert.ok(await page.$eval(local('#clock'), (e) => Number(e.textContent) > 0))
    await click(local('.trackGroup .tr:nth-child(2) .leftTrack button[title="Add action"]'))
    await page.waitForSelector(local('#actionLibrary[open]'))
    assert.equal(await page.$$eval(local('[data-action]'), (el) => el.length), 144)
    await page.keyboard.press('Escape')
    await page.waitForSelector(local('#actionLibrary[open]'), { hidden: true })
    await shot('native-crossing')
    // Keyboard events from the host must never control the editor.
    await page.focus('#toggle')
    const at = await page.$eval(local('#clock'), (e) => e.textContent)
    await page.keyboard.press('ArrowRight')
    await wait(90)
    assert.equal(await page.$eval(local('#clock'), (e) => e.textContent), at)
    await page.evaluate(() => {
      const body = document.querySelector('[data-motion-host]').shadowRoot.querySelector('motion-body')
      body.focus()
    })
    await page.keyboard.press('ArrowRight')
    await wait(80)
    assert.notEqual(await page.$eval(local('#clock'), (e) => e.textContent), at)
    await page.select('#locale', 'ja')
    await nativeReady(1, 'ja', 2)
    const ja = JSON.parse(fs.readFileSync('src/locales/ja.json', 'utf8'))
    assert.equal(await page.$eval(local('#project'), (el) => el.value), ja.crossingTitle)
    assert.equal(await page.$eval(local('#shotList .dline span'), (el) => el.textContent), ja.twoShot)
    await page.$eval(local('#project'), (el) => {
      el.value = 'Scene 42'
      el.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await page.select('#locale', 'ko')
    await nativeReady(1, 'ko', 2)
    assert.equal(await page.$eval(local('#project'), (el) => el.value), 'Scene 42')
    // Use a fresh preview project in each locale to capture translated default names.
    const languages = ['en', 'zh-CN', 'zh-Hant', 'ja', 'ko']
    for (const lang of languages) {
      const messages = JSON.parse(fs.readFileSync('src/locales/' + lang + '.json', 'utf8'))
      const context = await browser.createBrowserContext()
      const example = await context.newPage()
      try {
        await example.setViewport({ width: 1440, height: 920 })
        await example.goto(base + '/examples/react/?preview=1&lang=' + lang)
        await example.waitForSelector('[data-labtool-motion][data-state=ready]')
        await example.waitForSelector(local('#stage canvas'))
        await example.$eval('header img', (image) => image.decode())
        for (const [layout, width, height] of [
          ['desktop', 1440, 920],
          ['phone', 390, 844],
        ]) {
          await example.setViewport({ width, height })
          await wait(350)
          const details = await example.evaluate(() => {
            const root = document.querySelector('[data-motion-host]').shadowRoot
            return {
              locale: root.querySelector('motion-page').lang,
              actors: root.querySelectorAll('[data-actor]').length,
              overflow: document.documentElement.scrollWidth > innerWidth,
            }
          })
          assert.deepEqual(details, { locale: lang, actors: 2, overflow: false })
          for (const [selector, expected] of [
            ['#cutPlay', messages.play],
            ['#output', messages.export],
            ['#camTab', messages.camera],
          ]) {
            assert.equal(
              await example.$eval(local(selector), (el) => el.textContent.trim()),
              expected,
              lang + ' ' + selector,
            )
          }
          await example.screenshot({ path: out + '/react-' + lang + '-' + layout + '.png' })
        }
        await example.setViewport({ width: 1440, height: 920 })
        await click(local('#camera'), example)
        const preset = await example.$eval(local('#panel'), (el) => el.textContent)
        assert.ok(preset.includes(messages.frontWide), lang + ' camera preset')
        await click(local('#close'), example)
        await click(
          local('.trackGroup .tr:nth-child(2) .leftTrack button[title="' + messages.addAction + '"]'),
          example,
        )
        await example.waitForSelector(local('#actionLibrary[open]'))
        assert.equal(await example.$$eval(local('[data-action]'), (items) => items.length), 144)
        const input = local('#actionLibrary input[aria-label="' + messages.searchActions + '"]')
        await example.type(input, messages.action_wave)
        await example.waitForFunction(() => {
          const root = document.querySelector('[data-motion-host]').shadowRoot
          return root.querySelector('[data-action="wave"]') && !root.querySelector('[data-action="run"]')
        })
        assert.equal(
          await example.$eval(local('[data-action="wave"]'), (el) => el.getAttribute('aria-label')),
          messages.action_wave,
        )
      } finally {
        await context.close()
      }
    }
    await page.goto(base + '/examples/react/?preview=1&lang=zh-CN')
    await nativeReady(1, 'zh-CN', 2)
    const link = await page.$eval('header .source', (el) => [
      el.href,
      el.target,
      el.rel,
      !!el.querySelector('svg'),
    ])
    assert.deepEqual(link, [
      'https://github.com/labtool-ai/labtool-motion',
      '_blank',
      'noopener noreferrer',
      true,
    ])
    await viewport(390, 844)
    await wait(210)
    assert.ok(await page.$eval(local('#stage'), (e) => e.clientWidth > 200 && e.clientHeight > 110))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot('native-mobile')
    await viewport(1400, 900)
    await page.goto(base + '/examples/vanilla/')
    await nativeReady(1, 'en', 2)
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
