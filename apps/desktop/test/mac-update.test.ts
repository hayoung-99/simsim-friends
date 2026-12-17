import { describe, it, expect, vi } from 'vitest'
import { bundlePathOf, canReplaceMacBundle } from '../src/main/mac-bundle'
import type { MacBundleEnvironment } from '../src/main/mac-bundle'
import {
  MAX_RETRIES,
  parseLatestMac,
  pickZip,
  releaseFileUrl,
  shellQuote,
  startMacUpdate,
  swapScript,
} from '../src/main/mac-update'
import type { BundleFacts, MacUpdateIO, MacUpdateOptions } from '../src/main/mac-update'

/** v0.12.1 릴리스에 실제로 올라간 latest-mac.yml 그대로 */
const LATEST_MAC = `version: 0.12.1
files:
  - url: simsim-friends-0.12.1-x64.zip
    sha512: PNMQdLfMZN9ZelZQqNjQmtDLTez2cuDhTswQz/3iQjH6UexDYiQaTA8Yr5iTFJhP4rPE0VWdkG/BiRxNsUrGLA==
    size: 138666393
  - url: simsim-friends-0.12.1-arm64.zip
    sha512: hNDsDrxe1W4Bsb7rskL/kWJPdJjnHbfJYigg+k5L0+VJ1LDLmiqEg7TOg1Ns28pc1Pifi5mgxeNia2PbFPrxrg==
    size: 131420615
  - url: simsim-friends-0.12.1-x64.dmg
    sha512: nstcRgzfkrIDGBsRaqEx1Y0KpijGeDfopbLD2CwgzI267YCbXsMhyv/sQLx+3MyZ+0rl3ch9GHvL/TXxJnBOtw==
    size: 142587433
  - url: simsim-friends-0.12.1-arm64.dmg
    sha512: BBRHXxaPKxC651WlkyTpL+WQfj7jOZURm9t8aBVYm7nKcUok98gEhDNwNBTJcCQJhFvTq9ZJniomIMCptmpbnw==
    size: 135335669
path: simsim-friends-0.12.1-x64.zip
sha512: PNMQdLfMZN9ZelZQqNjQmtDLTez2cuDhTswQz/3iQjH6UexDYiQaTA8Yr5iTFJhP4rPE0VWdkG/BiRxNsUrGLA==
releaseDate: '2026-12-15T01:00:13.484Z'
`

const ARM64_SHA = 'hNDsDrxe1W4Bsb7rskL/kWJPdJjnHbfJYigg+k5L0+VJ1LDLmiqEg7TOg1Ns28pc1Pifi5mgxeNia2PbFPrxrg=='
const BUNDLE = '/Applications/SimSim Friends.app'

describe('parseLatestMac', () => {
  it('버전과 파일 넷을 읽는다', () => {
    const release = parseLatestMac(LATEST_MAC)
    expect(release?.version).toBe('0.12.1')
    expect(release?.files).toHaveLength(4)
    expect(release?.files[1]).toEqual({
      url: 'simsim-friends-0.12.1-arm64.zip',
      sha512: ARM64_SHA,
      size: 131420615,
    })
  })

  it('맨 아래 path · sha512 (x64 zip 몫) 를 파일 목록에 섞지 않는다', () => {
    const release = parseLatestMac(LATEST_MAC)
    expect(release?.files.map((file) => file.url)).not.toContain(undefined)
    expect(release?.files.filter((file) => file.url.endsWith('-x64.zip'))).toHaveLength(1)
  })

  it('따옴표로 감싼 버전도 읽는다', () => {
    expect(parseLatestMac(`version: '1.2.3'\nfiles: []\n`)?.version).toBe('1.2.3')
  })

  it('버전이 없으면 null — 다른 파일을 받았거나 깨졌다', () => {
    expect(parseLatestMac('<html>Not Found</html>')).toBeNull()
    expect(parseLatestMac('')).toBeNull()
  })

  it('size 가 숫자가 아니거나 sha512 가 빠진 항목은 버린다', () => {
    const release = parseLatestMac(`version: 1.0.0
files:
  - url: a-arm64.zip
    sha512: abc
    size: many
  - url: b-arm64.zip
    size: 10
`)
    expect(release?.files).toEqual([])
  })
})

describe('pickZip', () => {
  const release = parseLatestMac(LATEST_MAC)!

  it('아키텍처에 맞는 zip 을 고른다 — dmg 는 고르지 않는다', () => {
    expect(pickZip(release, 'arm64')?.url).toBe('simsim-friends-0.12.1-arm64.zip')
    expect(pickZip(release, 'x64')?.url).toBe('simsim-friends-0.12.1-x64.zip')
  })

  it('맞는 것이 없으면 null', () => {
    expect(pickZip(release, 'ia32')).toBeNull()
  })
})

describe('releaseFileUrl', () => {
  it('latest 가 아니라 버전을 박은 주소로 받는다 — 그 사이 새 릴리스가 나와도 어긋나지 않는다', () => {
    expect(releaseFileUrl('0.12.1', 'simsim-friends-0.12.1-arm64.zip')).toBe(
      'https://github.com/hayoung-99/simsim-friends/releases/download/v0.12.1/simsim-friends-0.12.1-arm64.zip',
    )
  })
})

describe('bundlePathOf', () => {
  it('실행 파일에서 .app 번들을 거슬러 찾는다', () => {
    expect(bundlePathOf(`${BUNDLE}/Contents/MacOS/SimSim Friends`)).toBe(BUNDLE)
  })

  it('번들 안의 실행 파일이 아니면 null', () => {
    expect(bundlePathOf('/usr/local/bin/electron')).toBeNull()
    expect(bundlePathOf(`${BUNDLE}/Contents/Frameworks/x`)).toBeNull()
    expect(bundlePathOf('SimSim Friends.app/Contents/MacOS/SimSim Friends')).toBeNull()
  })
})

describe('canReplaceMacBundle', () => {
  function env(execPath: string, canWrite = true) {
    const canWriteFn = vi.fn(() => canWrite)
    const value: MacBundleEnvironment = { execPath, canWrite: canWriteFn }
    return { value, canWriteFn }
  }

  it('/Applications 에 놓여 있고 쓸 수 있으면 된다', () => {
    expect(canReplaceMacBundle(env(`${BUNDLE}/Contents/MacOS/SimSim Friends`).value)).toBe(true)
  })

  it('폴더와 번들 둘 다 쓰기 권한을 본다 — 디렉터리를 옮기려면 둘 다 필요하다', () => {
    const { value, canWriteFn } = env(`${BUNDLE}/Contents/MacOS/SimSim Friends`)
    canReplaceMacBundle(value)
    expect(canWriteFn).toHaveBeenCalledWith('/Applications')
    expect(canWriteFn).toHaveBeenCalledWith(BUNDLE)
  })

  it('쓸 수 없으면 안 된다 — 관리자가 아닌 계정', () => {
    expect(canReplaceMacBundle(env(`${BUNDLE}/Contents/MacOS/SimSim Friends`, false).value)).toBe(false)
  })

  it('dmg 안에서 바로 열었으면 안 된다', () => {
    const path = '/Volumes/SimSim Friends 0.12.1/SimSim Friends.app/Contents/MacOS/SimSim Friends'
    expect(canReplaceMacBundle(env(path).value)).toBe(false)
  })

  it('격리돼 임시 경로로 옮겨져 실행 중이면 안 된다', () => {
    const path =
      '/private/var/folders/xx/T/AppTranslocation/1234/d/SimSim Friends.app/Contents/MacOS/SimSim Friends'
    expect(canReplaceMacBundle(env(path).value)).toBe(false)
  })

  it('번들 안에서 뜨지 않았으면 안 된다', () => {
    expect(canReplaceMacBundle(env('/usr/local/bin/electron').value)).toBe(false)
  })
})

describe('swapScript', () => {
  const script = swapScript({ pid: 4321, bundle: BUNDLE, staged: '/tmp/u/0.13.0/stage/SimSim Friends.app' })

  it('앱이 끝나기를 기다린 뒤에 옮긴다 — 끝내 안 끝나면 아무것도 바꾸지 않는다', () => {
    const wait = script.indexOf('kill -0 4321')
    expect(wait).toBeGreaterThan(-1)
    expect(script.indexOf('mv "$target" "$old"')).toBeGreaterThan(wait)
    expect(script).toMatch(/-gt \d+ \] && exit 1/)
  })

  it('빈칸이 든 경로를 따옴표로 감싼다', () => {
    expect(script).toContain(`target='${BUNDLE}'`)
    expect(script).toContain(`old='/Applications/.SimSim Friends.app.old'`)
  })

  it('새 번들을 못 옮기면 옛 번들을 되돌리고, 어느 쪽이든 다시 띄운다', () => {
    expect(script).toContain('mv "$old" "$target"')
    expect(script.trimEnd().endsWith('open "$target"')).toBe(true)
  })

  it('작은따옴표가 든 값도 셸을 깨지 않는다', () => {
    expect(shellQuote(`it's`)).toBe(`'it'\\''s'`)
  })
})

describe('startMacUpdate', () => {
  const facts = (over: Partial<BundleFacts> = {}): BundleFacts => ({
    bundleId: 'com.simsimfriends.desktop',
    version: '0.12.1',
    signatureOk: true,
    quarantined: false,
    ...over,
  })

  function harness({
    currentVersion = '0.12.0',
    yml = LATEST_MAC,
    downloaded = { size: 131420615, sha512: ARM64_SHA },
    staged = facts(),
    launchFails = false,
    downloads,
    fetchFails = false,
  }: {
    currentVersion?: string
    yml?: string
    downloaded?: { size: number; sha512: string }
    staged?: BundleFacts
    launchFails?: boolean
    /** 받기를 차례로 어떻게 끝낼지. 'drop' 이면 연결이 끊긴 것처럼 던진다. 다 쓰면 downloaded 로 돌아간다 */
    downloads?: Array<'drop' | { size: number; sha512: string }>
    fetchFails?: boolean
  } = {}) {
    let due: () => void = () => {}
    const queue = [...(downloads ?? [])]
    /** 미뤄 둔 다시 받기. 테스트가 "30분이 지났다" 고 부른다 */
    const retries: Array<() => void> = []
    const cancelRetry = vi.fn()
    const io: MacUpdateIO = {
      fetchText: vi.fn(async () => {
        if (fetchFails) throw new Error('net::ERR_INTERNET_DISCONNECTED')
        return yml
      }),
      download: vi.fn(async () => {
        const next = queue.shift() ?? downloaded
        if (next === 'drop') throw new Error('net::ERR_NETWORK_CHANGED')
        return next
      }),
      extract: vi.fn(async () => '/tmp/u/0.12.1/stage/SimSim Friends.app'),
      inspect: vi.fn(async (bundle: string) => (bundle === BUNDLE ? facts({ version: currentVersion }) : staged)),
      prepareWorkDir: vi.fn(async (version: string) => `/tmp/u/${version}`),
      cleanup: vi.fn(async () => {}),
      launchDetached: vi.fn(async () => {
        if (launchFails) throw new Error('spawn failed')
      }),
      quit: vi.fn(),
      pid: 4321,
    }
    const onReady = vi.fn()
    const onFailure = vi.fn()
    const options: MacUpdateOptions = {
      currentVersion,
      arch: 'arm64',
      bundle: BUNDLE,
      onReady,
      onFailure,
      schedule: (check) => {
        due = check
        return { stop: vi.fn() }
      },
      retryLater: (run) => {
        retries.push(run)
        return { cancel: cancelRetry }
      },
      io,
    }
    const updater = startMacUpdate(options)
    /** 일정이 "지금 볼 때" 라고 부른 것처럼 한 번 돌리고, 끝날 때까지 기다린다 */
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
    const runCheck = async () => {
      due()
      await vi.waitFor(() => {
        if (vi.mocked(io.fetchText).mock.calls.length === 0) throw new Error('not yet')
      })
      await settle()
    }
    /** 미뤄 둔 다시 받기를 하나 꺼내 돌린다 */
    const runRetry = async () => {
      const run = retries.shift()
      if (!run) throw new Error('미뤄 둔 다시 받기가 없다')
      run()
      await settle()
      await settle()
    }
    return { io, onReady, onFailure, updater, runCheck, runRetry, retries, cancelRetry }
  }

  it('새 버전을 받아 대조하고 풀어서 확인한 뒤 알린다', async () => {
    const { io, onReady, onFailure, runCheck } = harness()
    await runCheck()
    expect(io.download).toHaveBeenCalledWith(
      'https://github.com/hayoung-99/simsim-friends/releases/download/v0.12.1/simsim-friends-0.12.1-arm64.zip',
      '/tmp/u/0.12.1/simsim-friends-0.12.1-arm64.zip',
    )
    expect(onReady).toHaveBeenCalledWith({ version: '0.12.1' })
    expect(onFailure).not.toHaveBeenCalled()
  })

  it('시작할 때 지난번에 남은 작업 폴더를 치운다', () => {
    const { io } = harness()
    expect(io.cleanup).toHaveBeenCalledTimes(1)
  })

  it('같은 버전이면 받지 않고 조용히 넘어간다', async () => {
    const { io, onReady, onFailure, runCheck } = harness({ currentVersion: '0.12.1' })
    await runCheck()
    expect(io.download).not.toHaveBeenCalled()
    expect(onReady).not.toHaveBeenCalled()
    expect(onFailure).not.toHaveBeenCalled()
  })

  it.each([
    ['SHA512 가 다르면', { downloaded: { size: 131420615, sha512: 'tampered' } }],
    ['크기가 더 크면', { downloaded: { size: 999_999_999, sha512: ARM64_SHA } }],
    ['다른 앱이 들어 있으면', { staged: facts({ bundleId: 'com.example.other' }) }],
    ['번들 버전이 yml 과 다르면', { staged: facts({ version: '0.11.0' }) }],
    ['무결성 검사를 통과하지 못하면', { staged: facts({ signatureOk: false }) }],
    ['quarantine 표시가 붙어 있으면 — 지우지 않는다', { staged: facts({ quarantined: true }) }],
    ['yml 을 읽을 수 없으면', { yml: 'Not Found' }],
  ])('%s 알리지 않고 실패로 넘긴다', async (_label, over) => {
    const { onReady, onFailure, runCheck } = harness(over)
    await runCheck()
    expect(onReady).not.toHaveBeenCalled()
    expect(onFailure).toHaveBeenCalledTimes(1)
  })

  it('받아 둔 뒤에 적용하면 교체 스크립트를 띄우고 앱을 끈다', async () => {
    const { io, updater, runCheck } = harness()
    await runCheck()
    updater.install()
    await vi.waitFor(() => expect(io.quit).toHaveBeenCalledTimes(1))
    const script = vi.mocked(io.launchDetached).mock.calls[0][0]
    expect(script).toContain('kill -0 4321')
    expect(script).toContain(`staged='/tmp/u/0.12.1/stage/SimSim Friends.app'`)
  })

  it('두 번 눌러도 한 번만 띄운다', async () => {
    const { io, updater, runCheck } = harness()
    await runCheck()
    updater.install()
    updater.install()
    await vi.waitFor(() => expect(io.quit).toHaveBeenCalled())
    expect(io.launchDetached).toHaveBeenCalledTimes(1)
  })

  it('받아 둔 것이 없으면 적용을 눌러도 아무 일도 없다', () => {
    const { io, updater } = harness()
    updater.install()
    expect(io.launchDetached).not.toHaveBeenCalled()
    expect(io.quit).not.toHaveBeenCalled()
  })

  it('스크립트를 띄우지 못하면 앱을 끄지 않고 실패로 넘긴다', async () => {
    const { io, onFailure, updater, runCheck } = harness({ launchFails: true })
    await runCheck()
    updater.install()
    await vi.waitFor(() => expect(onFailure).toHaveBeenCalledTimes(1))
    expect(io.quit).not.toHaveBeenCalled()
  })

  describe('받다가 끊겼을 때', () => {
    it('곧바로 알림으로 넘기지 않고 나중에 다시 받는다 — 뚜껑 닫힌 맥이 잠깐 깼다 잠든 경우', async () => {
      const { onReady, onFailure, runCheck, runRetry, retries } = harness({ downloads: ['drop'] })
      await runCheck()
      expect(onFailure).not.toHaveBeenCalled()
      expect(retries).toHaveLength(1)

      await runRetry()
      expect(onReady).toHaveBeenCalledWith({ version: '0.12.1' })
      expect(onFailure).not.toHaveBeenCalled()
    })

    it('덜 받아진 파일도 끊긴 것으로 본다 — 오류 없이 짧게 끝나는 경우', async () => {
      const truncated = { size: 10_485_760, sha512: 'partial' }
      const { onReady, onFailure, runCheck, runRetry } = harness({ downloads: [truncated] })
      await runCheck()
      expect(onFailure).not.toHaveBeenCalled()
      await runRetry()
      expect(onReady).toHaveBeenCalledTimes(1)
    })

    it('인터넷이 없어 목록을 못 읽어도 나중에 다시 본다', async () => {
      const { onFailure, runCheck, retries } = harness({ fetchFails: true })
      await runCheck()
      expect(onFailure).not.toHaveBeenCalled()
      expect(retries).toHaveLength(1)
    })

    it(`${MAX_RETRIES}번 다시 해도 안 되면 그때 알림으로 넘긴다`, async () => {
      const drops = Array.from({ length: MAX_RETRIES + 1 }, () => 'drop' as const)
      const { onReady, onFailure, runCheck, runRetry, retries } = harness({ downloads: drops })
      await runCheck()
      for (let i = 0; i < MAX_RETRIES; i += 1) {
        expect(onFailure).not.toHaveBeenCalled()
        await runRetry()
      }
      expect(onFailure).toHaveBeenCalledTimes(1)
      expect(retries).toHaveLength(0)
      expect(onReady).not.toHaveBeenCalled()
    })

    it('끄면 미뤄 둔 다시 받기를 취소한다', async () => {
      const { updater, runCheck, cancelRetry } = harness({ downloads: ['drop'] })
      await runCheck()
      updater.stop()
      expect(cancelRetry).toHaveBeenCalled()
    })
  })
})
