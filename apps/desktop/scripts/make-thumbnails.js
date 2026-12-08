/**
 * 팀 창의 캐릭터 썸네일을 굽는다.
 *
 *   npm run thumbnails
 *
 * 썸네일 화면(`src/renderer/thumbnail-studio/`)을 숨긴 창으로 띄워, 3D 마스코트(glb)를
 * `idle` 첫 프레임으로 세워 뜬 WebP 를 받아 쓴다. **glb 를 고치면 다시 돌린다** —
 * `test/thumbnails.test.ts` 가 `sources.json` 의 해시로 잊은 것을 잡아낸다.
 *
 * 만드는 것
 *   src/renderer/team/thumbnails/<캐릭터>.webp   썸네일 (264×296)
 *   src/renderer/team/thumbnails/sources.json    그릴 때 쓴 glb 의 sha256
 *
 * 산출물은 저장소에 커밋한다. 앱은 이 그림을 번들에 담아 처음부터 들고 뜬다
 * (`team/thumbnails.ts`). 창을 열 때마다 glb 다섯 개를 받아 그리던 시절에는 그동안
 * 칸이 비어 있었다.
 */

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { app, BrowserWindow } = require('electron')

const ROOT = path.join(__dirname, '..')
const PAGE = path.join(ROOT, 'dist-renderer', 'thumbnail-studio', 'index.html')
const MASCOTS_DIR = path.join(ROOT, 'src', 'renderer', 'public', 'mascots')
const OUT_DIR = path.join(ROOT, 'src', 'renderer', 'team', 'thumbnails')
const READY_TIMEOUT_MS = 60000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 화면이 다 그렸다고 알릴 때까지 기다린다 */
async function waitForReady(window) {
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const ready = await window.webContents.executeJavaScript(
      `document.body.getAttribute('data-ready') === 'true'`,
    )
    if (ready) return
    await wait(200)
  }
  throw new Error('썸네일 화면이 준비됐다고 알려오지 않았습니다 (glb 를 못 읽었나?)')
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
  const error = await window.webContents.executeJavaScript('window.thumbnailError ?? null')
  if (error) throw new Error(`썸네일을 그리지 못했습니다: ${error}`)
  const thumbnails = await window.webContents.executeJavaScript('window.thumbnails')
  window.destroy()

  fs.mkdirSync(OUT_DIR, { recursive: true })
  const sources = {}
  for (const [key, dataUrl] of Object.entries(thumbnails)) {
    const prefix = 'data:image/webp;base64,'
    // 크로미움이 WebP 인코딩을 못 하면 조용히 PNG 를 준다
    if (!dataUrl.startsWith(prefix)) throw new Error(`${key} 썸네일이 WebP 가 아닙니다`)
    const file = path.join(OUT_DIR, `${key}.webp`)
    fs.writeFileSync(file, Buffer.from(dataUrl.slice(prefix.length), 'base64'))
    sources[key] = sha256(path.join(MASCOTS_DIR, `${key}.glb`))
    console.log(`wrote ${path.relative(ROOT, file)} (${fs.statSync(file).size} bytes)`)
  }
  const manifest = path.join(OUT_DIR, 'sources.json')
  fs.writeFileSync(manifest, `${JSON.stringify(sources, null, 2)}\n`)
  console.log(`wrote ${path.relative(ROOT, manifest)}`)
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
