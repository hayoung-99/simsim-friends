/**
 * 랜딩의 캐릭터 그림을 굽는다.
 *
 *   npm run landing-images
 *
 * 촬영 화면(`src/renderer/landing-studio/`)을 숨긴 창으로 띄워, 3D 마스코트(glb)를 찍은 WebP 를
 * 받아 쓴다. 썸네일(`make-thumbnails.js`)과 같은 방식이고, **glb 를 고치면 다시 돌린다** —
 * `test/landing-images.test.ts` 가 `sources.json` 의 해시로 잊은 것을 잡아낸다.
 *
 * 만드는 것
 *   apps/web/public/assets/miniroom/<이름>.webp          정지 그림 · 스프라이트 시트
 *   src/renderer/landing-studio/sources.json            찍을 때 쓴 glb 의 sha256 과 스프라이트 칸 수
 *
 * `sources.json` 은 `public/` 에 두지 않는다 — 거기 두면 웹에 그대로 공개된다.
 */

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { app, BrowserWindow } = require('electron')

const ROOT = path.join(__dirname, '..')
const PAGE = path.join(ROOT, 'dist-renderer', 'landing-studio', 'index.html')
const MASCOTS_DIR = path.join(ROOT, 'src', 'renderer', 'public', 'mascots')
const OUT_DIR = path.join(ROOT, '..', 'web', 'public', 'assets', 'miniroom')
const MANIFEST = path.join(ROOT, 'src', 'renderer', 'landing-studio', 'sources.json')
const READY_TIMEOUT_MS = 180000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 화면이 다 찍었다고 알릴 때까지 기다린다 */
async function waitForReady(window) {
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const ready = await window.webContents.executeJavaScript(
      `document.body.getAttribute('data-ready') === 'true'`,
    )
    if (ready) return
    await wait(200)
  }
  throw new Error('촬영 화면이 준비됐다고 알려오지 않았습니다 (glb 를 못 읽었나?)')
}

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')

async function main() {
  const window = new BrowserWindow({
    show: false,
    width: 200,
    height: 200,
    webPreferences: { backgroundThrottling: false },
  })
  await window.loadFile(PAGE)
  await waitForReady(window)
  const error = await window.webContents.executeJavaScript('window.landingError ?? null')
  if (error) throw new Error(`그림을 찍지 못했습니다: ${error}`)
  const { images, sprites } = await window.webContents.executeJavaScript('window.landing')
  window.destroy()

  fs.mkdirSync(OUT_DIR, { recursive: true })
  for (const [name, dataUrl] of Object.entries(images)) {
    const prefix = 'data:image/webp;base64,'
    // 크로미움이 WebP 인코딩을 못 하면 조용히 PNG 를 준다
    if (!dataUrl.startsWith(prefix)) throw new Error(`${name} 이 WebP 가 아닙니다`)
    const file = path.join(OUT_DIR, `${name}.webp`)
    fs.writeFileSync(file, Buffer.from(dataUrl.slice(prefix.length), 'base64'))
    console.log(`wrote ${path.relative(path.join(ROOT, '..', '..'), file)} (${fs.statSync(file).size} bytes)`)
  }

  const glb = {}
  for (const file of fs.readdirSync(MASCOTS_DIR).filter((name) => name.endsWith('.glb')).sort()) {
    glb[path.basename(file, '.glb')] = sha256(path.join(MASCOTS_DIR, file))
  }
  fs.writeFileSync(MANIFEST, `${JSON.stringify({ glb, sprites }, null, 2)}\n`)
  console.log(`wrote ${path.relative(ROOT, MANIFEST)}`)
}

void app.whenReady().then(async () => {
  try {
    await main()
    app.exit(0)
  } catch (error) {
    console.error(error)
    app.exit(1)
  }
})

app.on('window-all-closed', () => {})
