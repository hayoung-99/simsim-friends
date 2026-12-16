/**
 * 새 버전을 어떻게 가져다줄지 정하는 곳.
 *
 * 플랫폼마다 할 수 있는 일이 다르다.
 *
 *   Windows   언제나 받아서 설치까지 한다                     → auto-update.js
 *   Linux     AppImage 로 떠 있고 그 자리를 손댈 수 있을 때만 → auto-update.js
 *   macOS     번들이 놓인 자리를 손댈 수 있을 때만           → mac-update.js
 *             (Linux · macOS 가 안 되는 자리면 알림만 하는 길 → update-check.js)
 *
 * **macOS 가 electron-updater 를 쓰지 않는 이유.** 맥 쪽 엔진(Squirrel.Mac)은 실행 중인
 * 앱의 서명과 새로 받은 앱의 서명을 대조하기 때문에, 코드 서명이 없으면 설치가 반드시
 * 실패한다. 그래서 맥은 직접 받아 번들을 갈아 끼우는 `mac-update.ts` 로 간다 —
 * 바꿔 끼우는 일 자체에는 서명이 필요 없다 (자세한 근거는 그 파일 머리말).
 * 다만 dmg 안에서 바로 열었거나, 격리돼 임시 경로로 옮겨졌거나, 관리자가 아니라
 * `/Applications` 에 쓸 수 없으면 갈아 끼울 수 없어 알림 길로 보낸다 (`mac-bundle.ts`).
 *
 * **Linux 와 macOS 가 조건부인 이유는 미리 알아야 하기 때문이다.** Linux 는
 * electron-updater 가 AppImage 로 뜨지 않았을 때 `checkForUpdates()` 에서 오류 없이 조용히
 * null 을 돌려주므로(AppUpdater.js:253), "일단 해 보고 실패하면 알림으로 갈아탄다" 가
 * 통하지 않는다 — 갈아탈 신호 자체가 안 온다 (docs/design/linux-build-pipeline.md 1.1).
 * macOS 는 신호는 오지만, 갈아 끼울 수 없는 자리라는 걸 130MB 를 받은 뒤에야 알게 된다.
 */

import { canReplaceAppImage, readAppImageEnvironment } from './appimage'
import { bundlePathOf, canReplaceMacBundle, readMacBundleEnvironment } from './mac-bundle'
import { startUpdateCheck } from './update-check'
import { startMorningSchedule } from './update-schedule'
import type { UpdateInfo } from '@simsim-friends/shared/state'

/** 이 플랫폼에서 받아서 설치까지 할 수 있는가 */
function canAutoInstall(platform: string, canReplaceHere: () => boolean): boolean {
  if (platform === 'win32') return true
  // 리눅스는 "AppImage 로 떠 있고 그 자리를 손댈 수 있을 때만" 이다 (appimage.ts)
  // 맥은 "번들이 놓인 자리를 손댈 수 있을 때만" 이다 (mac-bundle.ts)
  if (platform === 'linux' || platform === 'darwin') return canReplaceHere()
  return false
}

/**
 * 상황에 맞는 길을 골라 새 버전을 좇기 시작한다.
 *
 * 화면에 전해지는 모양은 어느 길로 왔든 똑같다.
 *   { version, ready, url }
 *   ready=true  이미 받아 뒀다   → "지금 적용하기" (install 을 부른다)
 *   ready=false 아직 못 받았다   → "받으러 가기"   (url 을 연다)
 *
 * 언제 확인할지는 두 길이 똑같다 — 아침에 하루 한 번(`update-schedule.js`).
 * 그 일정을 여기서 만들어 넘긴다. 어느 길로 가든 같은 시각에 움직여야
 * 사람이 겪는 모습이 플랫폼마다 달라지지 않는다.
 *
 * **`async` 인 이유**: 자동 설치 쪽은 `electron-updater` 를 늦게 읽는다. 배포본에 그
 * 꾸러미가 빠져 있으면 읽는 순간 터지는데, 그걸 아래 try 안에서 잡아 알림 길로 갈아타야
 * 한다. 파일 맨 위에서 정적으로 읽으면 그 실패가 메인 프로세스를 통째로 죽인다.
 */
export interface UpdatesOptions {
  currentVersion: string
  /** `process.platform` 을 그대로 받는다 */
  platform: string
  onUpdate: (info: UpdateInfo) => void
  readLastDay: () => string | null
  writeLastDay: (day: string) => void
  /**
   * 리눅스 · 맥에서 지금 자리를 갈아끼울 수 있는지. Windows 에서는 불리지 않는다.
   * 테스트가 갈아 끼운다.
   */
  canReplaceHere?: () => boolean
}

export interface Updates {
  stop: () => void
  /** 이미 받아 둔 새 버전을 지금 적용한다. 받아 두는 길이 아니면 아무것도 하지 않는다. */
  install: () => void
}

async function startUpdates({
  currentVersion,
  platform,
  onUpdate,
  readLastDay,
  writeLastDay,
  canReplaceHere = platform === 'darwin'
    ? () => canReplaceMacBundle(readMacBundleEnvironment())
    : () => canReplaceAppImage(readAppImageEnvironment()),
}: UpdatesOptions): Promise<Updates> {
  const schedule = (check: () => void) =>
    startMorningSchedule({ onDue: check, readLastDay, writeLastDay })

  /**
   * 알림만 하는 길. 자동 설치가 안 되거나, 되다 실패했을 때 쓴다.
   * 실패해서 갈아탄 경우에는 기다리지 않고 바로 한 번 본다.
   */
  const startNotifying = (immediate = false) =>
    startUpdateCheck({ currentVersion, onUpdate, schedule, immediate })

  if (!canAutoInstall(platform, canReplaceHere)) {
    const watcher = startNotifying()
    return { stop: watcher.stop, install() {} }
  }

  /** 내려받기가 실패했을 때 갈아탈 알림 감시자 */
  let fallback: { stop: () => void } | null = null

  const callbacks = {
    schedule,
    onReady: ({ version }: { version: string }) => onUpdate({ version, ready: true, url: null }),
    onFailure: () => {
      // 받지 못했으니 사람이 직접 받게 한다. 조용히 넘어가면
      // 키를 갈았을 때 왜 연결이 끊겼는지 알 길이 없다.
      if (!fallback) fallback = startNotifying(true)
    },
  }

  let updater: Updates
  try {
    // 여기서 읽는다 — 실패하면 아래 catch 가 알림 길로 갈아탄다
    if (platform === 'darwin') {
      const bundle = bundlePathOf(process.execPath)
      // canReplaceHere 를 통과했다면 여기 올 일은 없다. 테스트가 판정을 갈아 끼웠을 때의 안전망이다
      if (!bundle) throw new Error('앱 번들 경로를 알 수 없다')
      const { startMacUpdate } = await import('./mac-update')
      updater = startMacUpdate({ ...callbacks, currentVersion, arch: process.arch, bundle })
    } else {
      const { startAutoUpdate } = await import('./auto-update')
      updater = startAutoUpdate(callbacks)
    }
  } catch (error) {
    /*
     * electron-updater 를 불러오지 못했다 — 거의 언제나 배포본에 그 꾸러미가
     * 안 들어간 경우다. electron-updater 는 자신의 의존성(fs-extra 등)을
     * 함께 필요로 하는데, 그것들이 devDependencies 와 겹쳐 있으면
     * electron-builder 가 빼 버리는 일이 있다. package.json 의 build.files 에
     * 하나하나 적어 둔 이유가 그것이다.
     *
     * 여기서 앱을 죽이지는 않는다. 업데이트는 곁다리 기능이고,
     * 알림만이라도 되면 사람이 직접 받을 수 있다.
     */
    console.error('[simsim-friends] 자동 업데이트를 쓸 수 없어 알림으로 대신합니다', error)
    const watcher = startNotifying()
    return { stop: watcher.stop, install() {} }
  }

  return {
    stop() {
      updater.stop()
      fallback?.stop()
    },
    install: updater.install,
  }
}

export { canAutoInstall, startUpdates }
