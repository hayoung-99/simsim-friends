/**
 * 운영 앱과 개발 앱 가르기 (`src/main/env.ts`).
 *
 * 여기가 어긋나면 개발 중의 동작이 실제 사용자 데이터에 조용히 섞이거나, 이미 깔린 운영
 * 앱이 세션(=신원)을 잃습니다. 둘 다 화면만 봐서는 알아채기 어렵습니다.
 */

import path from 'node:path'
import { describe, it, expect } from 'vitest'
import {
  DEV_ENV_FILE,
  appName,
  channelOf,
  configSources,
  trayTooltip,
  userDataPath,
} from '../src/main/env'

const BASE = '/Users/x/Library/Application Support/simsim-friends'
const ROOTS = { appRoot: '/repo/apps/desktop', repoRoot: '/repo', resourcesPath: '/App/Resources' }

describe('channelOf', () => {
  it('패키징된 앱은 운영, npm start 는 개발', () => {
    expect(channelOf(true)).toBe('production')
    expect(channelOf(false)).toBe('development')
  })
})

describe('userDataPath', () => {
  it('운영 앱의 자리는 예전 그대로다 — 바뀌면 깔린 앱이 신원을 잃는다', () => {
    expect(userDataPath(BASE, 'production')).toBe(BASE)
    expect(userDataPath(BASE, 'production', 'second')).toBe(`${BASE}-second`)
  })

  it('개발 앱은 -dev 폴더를 쓰고, 프로필은 그 뒤에 붙는다', () => {
    expect(userDataPath(BASE, 'development')).toBe(`${BASE}-dev`)
    expect(userDataPath(BASE, 'development', 'second')).toBe(`${BASE}-dev-second`)
  })

  it('빈 프로필은 프로필이 없는 것으로 본다', () => {
    for (const empty of ['', null, undefined]) {
      expect(userDataPath(BASE, 'development', empty)).toBe(`${BASE}-dev`)
    }
  })
})

describe('configSources', () => {
  it('개발 앱은 개발 파일만 읽고 구운 값을 쓰지 않는다 — 운영 서버로 넘어가지 않는다', () => {
    const { envFiles, useBaked } = configSources('development', ROOTS)
    expect(useBaked).toBe(false)
    expect(envFiles).toEqual([
      path.join(ROOTS.appRoot, DEV_ENV_FILE),
      path.join(ROOTS.repoRoot, DEV_ENV_FILE),
    ])
    for (const file of envFiles) expect(path.basename(file)).not.toBe('.env')
  })

  it('운영 앱은 예전 순서 그대로 — 앱 폴더 → 저장소 루트 → resourcesPath, 그리고 구운 값', () => {
    expect(configSources('production', ROOTS)).toEqual({
      envFiles: [
        path.join(ROOTS.appRoot, '.env'),
        path.join(ROOTS.repoRoot, '.env'),
        path.join(ROOTS.resourcesPath, '.env'),
      ],
      useBaked: true,
    })
  })

  it('resourcesPath 가 없으면 그 자리는 건너뛴다', () => {
    const { envFiles } = configSources('production', { appRoot: '/a', repoRoot: '/r' })
    expect(envFiles).toEqual([path.join('/a', '.env'), path.join('/r', '.env')])
  })
})

describe('눈으로 구분하기', () => {
  it('개발 앱만 이름에 표시가 붙는다', () => {
    expect(appName('production')).toBe('SimSim Friends')
    expect(appName('development')).toBe('SimSim Friends Dev')
  })

  it('툴팁은 dev 와 프로필을 함께 적는다', () => {
    expect(trayTooltip('SimSim Friends', 'production')).toBe('SimSim Friends')
    expect(trayTooltip('SimSim Friends', 'production', 'second')).toBe('SimSim Friends (second)')
    expect(trayTooltip('SimSim Friends', 'development')).toBe('SimSim Friends (dev)')
    expect(trayTooltip('SimSim Friends', 'development', 'second')).toBe('SimSim Friends (dev · second)')
  })
})
