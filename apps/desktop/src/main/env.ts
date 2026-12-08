/**
 * 운영 앱과 개발 앱을 가르는 곳.
 *
 * **패키징된 앱이면 운영, 아니면(`npm start`) 개발입니다.** 둘은 데이터 폴더도 서버도 따로입니다.
 *
 *   운영  `~/…/simsim-friends`       구운 접속 정보(릴리스 CI 의 시크릿)
 *   개발  `~/…/simsim-friends-dev`   `.env.development` 의 개발 Supabase 프로젝트
 *
 * 예전에는 둘이 같은 폴더를 썼습니다. 그래서 개발 중에 방을 나가거나 캐릭터를 바꾸면 운영 앱의
 * 내 계정이 그대로 바뀌었고, 같은 폴더에 걸린 단일 실행 잠금 때문에 둘을 동시에 켤 수도
 * 없었습니다.
 *
 * 로컬에서 `npm run dist` 로 만든 앱도 패키징되므로 **운영**으로 봅니다 (2026-12 에 그렇게 정했습니다).
 *
 * Electron 을 부르지 않는 순수 함수만 둡니다. `test/env.test.ts` 가 지킵니다.
 */

import path from 'node:path'

export type AppChannel = 'production' | 'development'

export const channelOf = (isPackaged: boolean): AppChannel =>
  isPackaged ? 'production' : 'development'

/** 개발 앱이 읽는 접속 정보 파일. 운영 값이 든 `.env` 와 이름부터 다르게 둡니다 */
export const DEV_ENV_FILE = '.env.development'
const PROD_ENV_FILE = '.env'

/**
 * 데이터 폴더. `base` 는 Electron 이 앱 이름으로 잡아 준 기본 자리입니다.
 *
 * 개발 앱은 프로필이 없어도 `-dev` 가 붙고, 프로필은 그 뒤에 붙습니다(`-dev-second`).
 * 운영 앱의 자리는 예전 그대로라, 이미 깔린 앱의 세션(=신원)이 옮겨지지 않습니다.
 */
export function userDataPath(base: string, channel: AppChannel, profile?: string | null): string {
  const parts = [base]
  if (channel === 'development') parts.push('dev')
  if (profile) parts.push(profile)
  return parts.join('-')
}

/** 메뉴 막대 · "종료" 메뉴에 보이는 이름 */
export const appName = (channel: AppChannel) =>
  channel === 'development' ? 'SimSim Friends Dev' : 'SimSim Friends'

/**
 * 메뉴바 아이콘 툴팁. 개발 앱과 테스트용 두 번째 인스턴스는 아이콘이 하나 더 생기므로
 * 이름을 붙여 구분합니다.
 */
export function trayTooltip(name: string, channel: AppChannel, profile?: string | null): string {
  const tags = [channel === 'development' ? 'dev' : '', profile ?? ''].filter(Boolean)
  return tags.length ? `${name} (${tags.join(' · ')})` : name
}

/**
 * 접속 정보 파일을 어디서 어떤 순서로 읽는가. 먼저 읽은 것이 이깁니다(dotenv 는 이미 있는
 * 값을 덮어쓰지 않습니다).
 *
 * **개발 앱은 `.env` 를 읽지 않고 구운 값도 쓰지 않습니다.** 개발 파일이 없을 때 운영으로
 * 넘어가면, 개발 중의 동작이 실제 사용자 데이터에 조용히 섞입니다. 그래서 그때는 "설정이
 * 필요해요" 화면을 띄우고 멈춥니다.
 */
export function configSources(
  channel: AppChannel,
  roots: { appRoot: string; repoRoot: string; resourcesPath?: string },
): { envFiles: string[]; useBaked: boolean } {
  if (channel === 'development') {
    return {
      envFiles: [path.join(roots.appRoot, DEV_ENV_FILE), path.join(roots.repoRoot, DEV_ENV_FILE)],
      useBaked: false,
    }
  }
  const envFiles = [path.join(roots.appRoot, PROD_ENV_FILE), path.join(roots.repoRoot, PROD_ENV_FILE)]
  if (roots.resourcesPath) envFiles.push(path.join(roots.resourcesPath, PROD_ENV_FILE))
  return { envFiles, useBaked: true }
}
