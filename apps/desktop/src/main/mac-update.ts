/**
 * macOS 에서 새 버전을 **받아서 바꿔 끼운다.** `auto-update.ts` 의 맥 짝이다.
 *
 * 왜 electron-updater 를 쓰지 않는가: 맥 쪽 엔진(Squirrel.Mac)은 실행 중인 앱과 새 앱의
 * 코드 서명을 대조하므로, 서명이 없는 이 앱에서는 설치가 반드시 실패한다. 서명에는 Apple
 * 개발자 계정(연 $99)이 드는데, 기획서는 지금 그 돈을 쓰지 않기로 했다 (PRODUCT.md
 * "당분간 하지 않는 것 — 코드 서명"). 그런데 **바꿔 끼우는 일 자체에는 서명이 필요 없다.**
 *
 *   - Gatekeeper 가 막는 것은 "인터넷에서 받음" 표시(quarantine)가 붙은 앱이다.
 *     그 표시는 브라우저처럼 표시를 붙이도록 만들어진 앱이 내려받을 때 붙는다.
 *     이 앱이 `net.fetch` 로 받아 `ditto` 로 푼 파일에는 붙지 않는다.
 *   - 2026-12-16 macOS 26.5.1(arm64, 관리자 계정)에서 adhoc 서명 앱이 실제 v0.12.1 을
 *     받아 자기 자신을 갈아 끼우고, 막힘 없이 다시 뜨는 것까지 확인했다.
 *
 * 흐름
 *   1. 아침에 한 번 `latest-mac.yml` 을 읽어 새 버전인지 본다
 *   2. 이 맥에 맞는 zip 을 임시 폴더로 받고, 크기와 SHA512 를 yml 과 대조한다
 *   3. 풀어서 번들 ID · 버전 · 서명 무결성 · quarantine 표시를 확인한다
 *   4. 다 맞으면 알린다 → 방 창에 "새 버전을 받았어요 · 지금 적용하기"
 *   5. 누르면 따로 떨어진 셸 스크립트를 띄우고 앱을 끈다. 스크립트가 앱이 끝나기를
 *      기다렸다가 번들을 갈아 끼우고 다시 띄운다
 *
 * **종료할 때 저절로 적용하지는 않는다** (Windows 와 다른 점). 갈아 끼우기는 `mv` 두 번인데,
 * 그 사이에 시스템 종료로 스크립트가 죽으면 `/Applications` 에서 앱이 사라진 채 남는다.
 * 컴퓨터를 끌 때가 바로 앱이 종료되는 때라 그 틈을 밟기 쉽다. 사람이 "지금 적용하기" 를
 * 눌렀을 때만 갈아 끼우기로 했다 (2026-12-16 결정).
 *
 * **받는 도중 끊기면 곧바로 포기하지 않고 30분 뒤 다시 받는다** (최대 다섯 번). 뚜껑을 닫아 둔
 * 맥은 알림을 처리하려고 몇 초씩 깨어나는데, 그 틈에 아침 확인이 돌면 받기를 시작하자마자
 * 다시 잠들어 네트워크가 끊긴다. 2026-12-17 실제로 0.13.2 를 10MB 받다 끊겼고, 그걸
 * 실패로 처리해 하루 몫의 확인을 다 쓰고 알림 길로 넘어갔다. 해시가 다르거나 번들이 이상한
 * 것처럼 다시 받아도 똑같을 실패만 곧바로 알림 길로 보낸다.
 *
 * **quarantine 표시가 붙어 있으면 지우지 않고 실패로 본다.** macOS 가 막으려는 것을 억지로
 * 넘기지 않는다. 실패하면 `updates.ts` 가 "새 버전이 나왔어요" 알림 길로 갈아탄다.
 */

import { app, net } from 'electron'
import { spawn, execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { posix } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { isNewer } from './update-check'

/*
 * 맥 경로만 다루므로 **언제나 POSIX 규칙**으로 계산한다. 그냥 `node:path` 를 쓰면 Windows 에서
 * 테스트를 돌릴 때 `/Applications/…` 를 Windows 식으로 풀어 버려, 릴리스 빌드의 Windows 작업이
 * 테스트에서 멈춘다 (v0.13.0 이 실제로 그렇게 막혔다).
 */
const { basename, dirname, join } = posix

const REPO = 'hayoung-99/simsim-friends'

/** 가장 최근 릴리스의 맥 목록. 릴리스마다 electron-builder 가 올린다 */
const FEED_URL = `https://github.com/${REPO}/releases/latest/download/latest-mac.yml`

/**
 * zip 은 **버전을 박은 주소**로 받는다. `latest/download/…` 로 받으면 yml 을 읽은 뒤에
 * 새 릴리스가 나왔을 때 다른 버전의 파일을 받게 된다. 태그는 언제나 `v{버전}` 이다
 * (electron-builder `--publish always` 가 그렇게 정한다).
 */
function releaseFileUrl(version: string, file: string): string {
  return `https://github.com/${REPO}/releases/download/v${version}/${encodeURIComponent(file)}`
}

export interface MacReleaseFile {
  url: string
  sha512: string
  size: number
}

export interface MacRelease {
  version: string
  files: MacReleaseFile[]
}

/**
 * `latest-mac.yml` 을 읽는다. 읽을 수 없으면 null.
 *
 * YAML 꾸러미를 들이지 않고 손으로 읽는다. electron-builder 가 쓰는 모양이 정해져 있고
 * (`version:` 한 줄 + `files:` 아래 `- url / sha512 / size` 묶음), 우리가 쓰는 것은 그 셋뿐이다.
 */
function parseLatestMac(text: string): MacRelease | null {
  let version: string | null = null
  const files: MacReleaseFile[] = []
  let current: Partial<MacReleaseFile> | null = null
  let inFiles = false

  const flush = () => {
    if (current?.url && current.sha512 && Number.isFinite(current.size)) {
      files.push(current as MacReleaseFile)
    }
    current = null
  }

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim()) continue

    const topLevel = !/^\s/.test(line)
    if (topLevel) {
      flush()
      inFiles = line === 'files:'
      const match = line.match(/^version:\s*['"]?([^'"\s]+)['"]?$/)
      if (match) version = match[1]
      continue
    }
    if (!inFiles) continue

    const entry = line.match(/^\s*(-\s+)?(url|sha512|size):\s*['"]?([^'"]+?)['"]?$/)
    if (!entry) continue
    if (entry[1]) flush()
    current ??= {}
    const [, , key, value] = entry
    if (key === 'size') current.size = Number(value)
    else current[key as 'url' | 'sha512'] = value
  }
  flush()

  if (!version) return null
  return { version, files }
}

/**
 * 이 앱과 같은 아키텍처의 zip 을 고른다. 없으면 null.
 *
 * `process.arch` 를 그대로 쓴다. Rosetta 로 x64 빌드를 돌리고 있으면 x64 가 나오는데,
 * 그때도 x64 를 받는 것이 맞다 — 사람이 고른 빌드를 업데이트가 몰래 바꾸지 않는다.
 */
function pickZip(release: MacRelease, arch: string): MacReleaseFile | null {
  return release.files.find((file) => file.url.endsWith(`-${arch}.zip`)) ?? null
}

/** 셸에 넘길 문자열을 작은따옴표로 감싼다. 경로에 빈칸이 있다 (`SimSim Friends.app`) */
function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

/** 받다가 끊겼을 때 다시 받기까지 기다리는 시간과 그 횟수 */
const RETRY_DELAY_MS = 30 * 60 * 1000
const MAX_RETRIES = 5

/**
 * 다시 해 보면 될 수도 있는 실패 — 네트워크가 끊겼거나 파일이 덜 받아졌다.
 * 이것이 아닌 실패(해시가 다름 · 번들이 이상함)는 몇 번을 다시 받아도 같으므로 곧바로 알린다.
 */
class TransientError extends Error {}

/** 앱이 끝나기를 이만큼 기다린다. 넘으면 아무것도 바꾸지 않고 그만둔다 */
const WAIT_FOR_EXIT_SECONDS = 60

/**
 * 갈아 끼우는 셸 스크립트를 만든다.
 *
 * **돌아가는 앱의 번들을 건드리지 않는다.** 앱 프로세스가 끝날 때까지 기다리고, 끝내
 * 안 끝나면 아무것도 바꾸지 않는다. 옛 번들은 지우기 전에 옆에 숨겨 두었다가, 새 번들을
 * 옮기지 못하면 되돌려 놓는다. 어느 쪽이든 마지막에 그 자리의 앱을 다시 띄운다 —
 * 사람은 "지금 적용하기" 를 눌렀을 뿐이니 앱이 꺼진 채 남으면 안 된다.
 */
function swapScript({ pid, bundle, staged }: { pid: number; bundle: string; staged: string }): string {
  const old = join(dirname(bundle), `.${basename(bundle)}.old`)
  const ticks = WAIT_FOR_EXIT_SECONDS * 5
  return `#!/bin/sh
# SimSim Friends 업데이트 — 앱이 끝나기를 기다렸다가 번들을 갈아 끼운다 (mac-update.ts)
target=${shellQuote(bundle)}
staged=${shellQuote(staged)}
old=${shellQuote(old)}

i=0
while kill -0 ${pid} 2>/dev/null; do
  i=$((i + 1))
  [ "$i" -gt ${ticks} ] && exit 1
  sleep 0.2
done

rm -rf "$old"
if mv "$target" "$old"; then
  if mv "$staged" "$target"; then
    rm -rf "$old"
  else
    mv "$old" "$target"
  fi
fi
open "$target"
`
}

/** 번들을 들여다본 결과 */
export interface BundleFacts {
  bundleId: string | null
  version: string | null
  /** `codesign --verify --deep --strict` 통과 — 받다가 깨지거나 바뀐 파일이 없다 */
  signatureOk: boolean
  /** 번들 안 어디든 `com.apple.quarantine` 이 붙어 있다 */
  quarantined: boolean
}

/**
 * 바깥세상과 닿는 일. 테스트가 통째로 갈아 끼운다.
 * 판단은 전부 아래 `startMacUpdate` 에 있고, 여기는 시키는 일만 한다.
 */
export interface MacUpdateIO {
  fetchText: (url: string) => Promise<string>
  /** 받아서 파일로 쓰고, 받은 바이트의 크기와 SHA512(base64)를 돌려준다 */
  download: (url: string, file: string) => Promise<{ size: number; sha512: string }>
  /** zip 을 dir 에 풀고 안에 든 `.app` 하나의 경로를 돌려준다 */
  extract: (zip: string, dir: string) => Promise<string>
  inspect: (bundle: string) => Promise<BundleFacts>
  /** 작업 폴더를 비우고 이번 버전 몫을 새로 만들어 돌려준다 */
  prepareWorkDir: (version: string) => Promise<string>
  /** 지난번에 남은 작업 폴더를 치운다 */
  cleanup: () => Promise<void>
  /** 스크립트를 이 앱과 떨어진 프로세스로 띄운다 (앱이 꺼져도 살아 있어야 한다) */
  launchDetached: (script: string) => Promise<void>
  quit: () => void
  pid: number
}

export interface MacUpdateOptions {
  currentVersion: string
  /** `process.arch` */
  arch: string
  /** 지금 떠 있는 `.app` 번들 경로 (`mac-bundle.ts` 가 찾는다) */
  bundle: string
  onReady: (info: { version: string }) => void
  onFailure: () => void
  /** 언제 볼지를 정해 주는 쪽. 부르면 그때마다 확인한다. */
  schedule: (check: () => void) => { stop: () => void }
  /** 일시적인 실패 뒤 나중에 다시 부른다. 테스트가 갈아 끼운다 */
  retryLater?: (run: () => void) => { cancel: () => void }
  io?: MacUpdateIO
}

function retryAfterDelay(run: () => void) {
  const timer = setTimeout(run, RETRY_DELAY_MS)
  // 이 타이머 때문에 앱이 종료되지 못하는 일이 없게 한다
  timer.unref?.()
  return { cancel: () => clearTimeout(timer) }
}

function startMacUpdate({
  currentVersion,
  arch,
  bundle,
  onReady,
  onFailure,
  schedule,
  retryLater = retryAfterDelay,
  io = createMacUpdateIO(),
}: MacUpdateOptions) {
  let stopped = false
  let busy = false
  let installing = false
  let failureReported = false
  let ready: { version: string; staged: string } | null = null
  let retries = 0
  let pendingRetry: { cancel: () => void } | null = null

  // 실패는 한 번만 알린다. 그 뒤로는 updates.ts 의 알림 길이 맡는다 (auto-update.ts 와 같다)
  const fail = () => {
    if (stopped || failureReported) return
    failureReported = true
    onFailure()
  }

  // 지난번에 받아 두고 적용하지 않은 것(수백 MB)이 임시 폴더에 남지 않게 한다.
  // 확인이 이것보다 먼저 작업 폴더를 만들면 치우기가 그걸 지워 버리므로, 확인은 이걸 기다린다
  const cleaned = io.cleanup().catch(() => {})

  async function check() {
    if (stopped || ready || busy) return
    busy = true
    try {
      await cleaned
      const text = await io.fetchText(FEED_URL).catch((error: unknown) => {
        throw new TransientError(String(error))
      })
      const release = parseLatestMac(text)
      if (!release) throw new Error('latest-mac.yml 을 읽지 못했다')
      if (!isNewer(currentVersion, release.version)) return

      const file = pickZip(release, arch)
      if (!file) throw new Error(`${arch} 용 zip 이 없다`)

      const dir = await io.prepareWorkDir(release.version)
      const zip = join(dir, basename(file.url))
      const got = await io.download(releaseFileUrl(release.version, file.url), zip).catch((error: unknown) => {
        throw new TransientError(String(error))
      })
      // 덜 받아졌다 — 받는 도중 연결이 끊겨도 오류 없이 여기로 올 수 있다
      if (got.size < file.size) throw new TransientError('파일이 덜 받아졌다')
      if (got.size !== file.size || got.sha512 !== file.sha512) {
        throw new Error('받은 파일이 latest-mac.yml 과 다르다')
      }

      const staged = await io.extract(zip, join(dir, 'stage'))
      const [mine, theirs] = await Promise.all([io.inspect(bundle), io.inspect(staged)])
      // 다른 앱이 들어 있거나, 버전이 안 맞거나, 깨졌거나, macOS 가 막으려는 파일이면 쓰지 않는다
      if (!mine.bundleId || theirs.bundleId !== mine.bundleId) throw new Error('번들 ID 가 다르다')
      if (theirs.version !== release.version) throw new Error('번들 버전이 다르다')
      if (!theirs.signatureOk) throw new Error('번들 무결성 검사 실패')
      if (theirs.quarantined) throw new Error('quarantine 표시가 붙어 있다')

      if (stopped) return
      ready = { version: release.version, staged }
      onReady({ version: release.version })
    } catch (error) {
      if (error instanceof TransientError && retries < MAX_RETRIES && !stopped) {
        retries += 1
        pendingRetry?.cancel()
        pendingRetry = retryLater(() => {
          pendingRetry = null
          void check()
        })
        return
      }
      // 다시 받아도 같을 실패이거나, 여러 번 해도 안 됐다. 알림 길로 넘기면 사람이 직접 받을 수 있다
      fail()
    } finally {
      busy = false
    }
  }

  const scheduled = schedule(() => void check())

  return {
    stop() {
      stopped = true
      scheduled.stop()
      pendingRetry?.cancel()
    },

    /** 지금 갈아 끼운다. 앱이 꺼졌다가 새 버전으로 다시 뜬다. */
    install() {
      if (!ready || installing) return
      installing = true
      const script = swapScript({ pid: io.pid, bundle, staged: ready.staged })
      io.launchDetached(script).then(
        () => io.quit(),
        () => {
          installing = false
          fail()
        },
      )
    },
  }
}

/** 이 프로세스의 바깥세상 */
function createMacUpdateIO(): MacUpdateIO {
  const workRoot = () => join(app.getPath('temp'), 'simsim-friends-update')

  const run = (command: string, args: string[]) =>
    new Promise<string>((resolve, reject) => {
      execFile(command, args, { maxBuffer: 64 * 1024 * 1024 }, (error, stdout) => {
        if (error) reject(error)
        else resolve(stdout)
      })
    })

  /*
   * **지우기는 Node 의 `fs.rm` 이 아니라 `/bin/rm` 으로 한다.** Electron 은 `fs` 를 고쳐
   * `.asar` 파일을 폴더처럼 보이게 하는데, 받아 둔 앱 안에 `Contents/Resources/app.asar` 가
   * 있어서 `fs.rm` 이 그 "폴더" 안으로 들어가려다 지우지 못하고 멈춘다. 그러면 지난번
   * 작업 폴더가 반쯤 남고, 다음 확인이 그 자리에서 실패해 알림 길로 떨어진다
   * (2026-12-16 실기기 시험에서 실제로 그랬다).
   */
  const removeWorkRoot = () => run('/bin/rm', ['-rf', workRoot()])

  const plist = (bundle: string, key: string) =>
    run('/usr/libexec/PlistBuddy', ['-c', `Print :${key}`, join(bundle, 'Contents', 'Info.plist')]).then(
      (out) => out.trim() || null,
      () => null,
    )

  return {
    async fetchText(url) {
      const response = await net.fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.text()
    },

    async download(url, file) {
      const response = await net.fetch(url)
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
      const hash = createHash('sha512')
      let size = 0
      const body = Readable.fromWeb(response.body as import('node:stream/web').ReadableStream)
      body.on('data', (chunk: Buffer) => {
        hash.update(chunk)
        size += chunk.length
      })
      await pipeline(body, createWriteStream(file))
      return { size, sha512: hash.digest('base64') }
    },

    async extract(zip, dir) {
      // Finder 의 압축 풀기와 같은 도구다. 심볼릭 링크와 확장 속성을 그대로 살린다
      await run('/usr/bin/ditto', ['-x', '-k', zip, dir])
      const apps = (await readdir(dir)).filter((name) => name.endsWith('.app'))
      if (apps.length !== 1) throw new Error('zip 안에 앱이 하나가 아니다')
      return join(dir, apps[0])
    },

    async inspect(bundle) {
      const [bundleId, version, signatureOk, attributes] = await Promise.all([
        plist(bundle, 'CFBundleIdentifier'),
        plist(bundle, 'CFBundleShortVersionString'),
        run('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle]).then(
          () => true,
          () => false,
        ),
        run('/usr/bin/xattr', ['-r', bundle]).catch(() => ''),
      ])
      return { bundleId, version, signatureOk, quarantined: attributes.includes('com.apple.quarantine') }
    },

    async prepareWorkDir(version) {
      await removeWorkRoot()
      const dir = join(workRoot(), version)
      await mkdir(dir, { recursive: true })
      return dir
    },

    async cleanup() {
      await removeWorkRoot()
    },

    async launchDetached(script) {
      await mkdir(workRoot(), { recursive: true })
      const file = join(workRoot(), 'swap.sh')
      await writeFile(file, script, { mode: 0o755 })
      spawn('/bin/sh', [file], { detached: true, stdio: 'ignore' }).unref()
    },

    quit() {
      app.quit()
    },

    pid: process.pid,
  }
}

export { FEED_URL, MAX_RETRIES, parseLatestMac, pickZip, releaseFileUrl, shellQuote, startMacUpdate, swapScript }
