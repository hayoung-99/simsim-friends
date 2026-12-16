import { describe, it, expect, vi } from 'vitest'
import { canAutoInstall } from '../src/main/updates'
import { canReplaceAppImage } from '../src/main/appimage'
import type { AppImageEnvironment } from '../src/main/appimage'

describe('canAutoInstall', () => {
  it('Windows 는 언제나 된다 — 판정 함수를 부르지 않는다', () => {
    const canReplaceHere = vi.fn()
    expect(canAutoInstall('win32', canReplaceHere)).toBe(true)
    expect(canReplaceHere).not.toHaveBeenCalled()
  })

  it('macOS 는 판정 함수의 결과를 그대로 따른다 — 번들 자리를 손댈 수 있을 때만 갈아 끼운다', () => {
    // 서명이 없어 Squirrel.Mac 은 못 쓰지만, mac-update.ts 가 직접 갈아 끼운다.
    // 다만 dmg 안·격리 경로·쓰기 권한 없음이면 알림 길로 간다 (mac-bundle.ts)
    expect(canAutoInstall('darwin', () => true)).toBe(true)
    expect(canAutoInstall('darwin', () => false)).toBe(false)
  })

  it('Linux 는 판정 함수의 결과를 그대로 따른다', () => {
    expect(canAutoInstall('linux', () => true)).toBe(true)
    expect(canAutoInstall('linux', () => false)).toBe(false)
  })

  it('모르는 플랫폼은 시도하지 않는다 — 판정 함수를 부르지 않는다', () => {
    const canReplaceHere = vi.fn(() => true)
    expect(canAutoInstall('freebsd', canReplaceHere)).toBe(false)
    expect(canReplaceHere).not.toHaveBeenCalled()
  })
})

describe('canReplaceAppImage', () => {
  /** `canWriteDir` 이 무엇으로 불렸는지도 함께 보고 싶을 때 쓴다. */
  function harness(overrides: Partial<AppImageEnvironment> & { canWrite?: boolean } = {}) {
    const { canWrite = true, ...rest } = overrides
    const canWriteDir = vi.fn(() => canWrite)
    const env: AppImageEnvironment = { canWriteDir, ...rest }
    return { env, canWriteDir }
  }

  it('AppImage 로 떠 있고 그 폴더에 쓸 수 있으면 된다', () => {
    const { env } = harness({
      appImagePath: '/home/me/Apps/simsim-friends-1.0.0-x86_64.AppImage',
    })
    expect(canReplaceAppImage(env)).toBe(true)
  })

  it('압축을 풀어 AppRun 을 직접 실행했으면 안 된다 — APPIMAGE 가 없다', () => {
    const { env } = harness({ appImagePath: undefined })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('빈 문자열도 없는 것으로 본다', () => {
    const { env } = harness({ appImagePath: '' })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('snap 이면 안 된다 — 스토어가 갱신을 맡는다', () => {
    const { env } = harness({
      appImagePath: '/home/me/Apps/simsim-friends-1.0.0-x86_64.AppImage',
      snapPath: '/snap/simsim-friends/current',
    })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('상대경로면 안 된다 — doInstall() 도 이 검사를 한다', () => {
    const { env } = harness({ appImagePath: 'simsim-friends.AppImage' })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('NUL 이 낀 경로면 안 된다 — doInstall() 도 이 검사를 한다', () => {
    const { env } = harness({ appImagePath: '/home/me/sim\0sim-friends.AppImage' })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('폴더에 쓸 수 없으면 안 된다 — 예: /opt 에 root 소유로 놓인 경우', () => {
    const { env } = harness({ appImagePath: '/opt/simsim-friends.AppImage', canWrite: false })
    expect(canReplaceAppImage(env)).toBe(false)
  })

  it('판정할 때 파일 경로가 아니라 담긴 폴더로 canWriteDir 를 부른다', () => {
    const { env, canWriteDir } = harness({
      appImagePath: '/home/me/Apps/simsim-friends-1.0.0-x86_64.AppImage',
    })
    canReplaceAppImage(env)
    // unlink·mv 는 대상 파일이 아니라 디렉터리에 쓰기 권한을 요구한다 (1.2).
    // 여기가 파일 경로로 바뀌면 이 검사가 깨진다.
    expect(canWriteDir).toHaveBeenCalledWith('/home/me/Apps')
  })
})
