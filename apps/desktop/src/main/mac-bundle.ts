/**
 * 지금 프로세스가 **스스로 바꿔 끼울 수 있는 자리**에서 떠 있는지 본다 (macOS).
 *
 * `appimage.ts` 의 맥 짝이다. 맥의 자체 업데이터(`mac-update.ts`)는 새 앱을 받아
 * `/Applications/SimSim Friends.app` 을 통째로 갈아 끼우는데, 그게 안 되는 자리가 있다.
 * 그런 자리에서는 시도하지 않고 처음부터 "새 버전이 나왔어요" 알림 길로 보낸다.
 * 받아 놓고 적용할 때 가서 실패하면, 130MB 를 받은 뒤에야 안 된다는 걸 알게 된다.
 *
 * 안 되는 자리
 *   - dmg 를 연 채 그 안에서 실행했다 (`/Volumes/…` — 읽기 전용)
 *   - macOS 가 격리해 임시 경로로 옮겨 실행했다 (`/AppTranslocation/` — 매번 바뀌는 읽기 전용 경로)
 *   - 관리자가 아니라서 그 폴더에 쓸 수 없다
 */

import { accessSync, constants } from 'node:fs'
import { posix } from 'node:path'

/*
 * 맥 경로만 다루므로 **언제나 POSIX 규칙**으로 계산한다. 그냥 `node:path` 를 쓰면 Windows 에서
 * 테스트를 돌릴 때 `/Applications/…` 를 Windows 식으로 풀어 버려, 릴리스 빌드의 Windows 작업이
 * 테스트에서 멈춘다 (v0.13.0 이 실제로 그렇게 막혔다).
 */
const { dirname, isAbsolute, resolve } = posix

export interface MacBundleEnvironment {
  /** `process.execPath` — `…/SimSim Friends.app/Contents/MacOS/SimSim Friends` */
  execPath: string
  /** 그 경로에 쓸 수 있는가. 테스트가 갈아 끼운다 */
  canWrite: (path: string) => boolean
}

/** 실행 파일 경로에서 `.app` 번들 경로를 거슬러 찾는다. 번들 안이 아니면 null. */
function bundlePathOf(execPath: string): string | null {
  if (!isAbsolute(execPath) || execPath.includes('\0')) return null
  const bundle = resolve(execPath, '..', '..', '..')
  if (!bundle.endsWith('.app')) return null
  if (resolve(bundle, 'Contents', 'MacOS') !== dirname(execPath)) return null
  return bundle
}

/** 진짜 환경을 읽는다. 이 함수만 바깥세상을 안다. */
function readMacBundleEnvironment(): MacBundleEnvironment {
  return {
    execPath: process.execPath,
    canWrite(path) {
      try {
        accessSync(path, constants.W_OK)
        return true
      } catch {
        return false
      }
    },
  }
}

function canReplaceMacBundle(env: MacBundleEnvironment): boolean {
  const bundle = bundlePathOf(env.execPath)
  if (!bundle) return false

  // dmg 안에서 바로 열었거나, 격리돼 임시 경로로 옮겨져 실행 중이다
  if (bundle.startsWith('/Volumes/') || bundle.includes('/AppTranslocation/')) return false

  /*
   * **폴더와 번들 둘 다 본다.** 갈아 끼우기는 번들을 `mv` 로 옮기는 일인데, 디렉터리를
   * 옮기려면 담긴 폴더뿐 아니라 그 디렉터리 자신에도 쓰기 권한이 있어야 한다
   * (안의 `..` 를 고쳐 써야 하기 때문이다). 관리자 계정이면 `/Applications` 은
   * admin 그룹 쓰기라 통과하고, 일반 계정이면 여기서 걸린다.
   */
  return env.canWrite(dirname(bundle)) && env.canWrite(bundle)
}

export { bundlePathOf, canReplaceMacBundle, readMacBundleEnvironment }
