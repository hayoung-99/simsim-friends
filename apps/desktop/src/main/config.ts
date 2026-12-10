/**
 * Supabase 접속 정보를 어디서 읽을지 정하는 곳.
 *
 * **운영 앱(패키징된 앱)과 개발 앱(`npm start`)이 보는 곳이 다르다** (`env.ts`).
 *
 * 운영 앱이 찾는 순서
 *   1) 실행할 때 넘긴 환경변수 (SUPABASE_URL / SUPABASE_ANON_KEY)
 *   2) `.env` 파일
 *   3) 빌드할 때 구워 넣은 값 — GitHub Releases 로 받은 앱은 여기서 읽는다
 *
 * 3번이 있어야 GitHub Releases 로 받은 사람이 아무 설정 없이 바로 쓸 수 있다.
 * `npm run dist` 가 `scripts/bake-config.js` 를 먼저 돌려 그 값을 만들어 넣는다.
 *
 * 개발 앱이 찾는 순서
 *   1) 실행할 때 넘긴 환경변수
 *   2) `.env.development` — 개발용 Supabase 프로젝트
 *
 * 개발 앱은 `.env` 도 구운 값도 보지 않는다. 예전에는 개발 중에 구운 파일이 남아 있으면
 * 개발 앱이 아무 말 없이 운영 서버에 붙었다.
 *
 * anon 키는 원래 공개되는 값이다 — 테이블은 RLS 로 잠겨 있고 모든 접근은
 * security definer 함수로만 이뤄지므로, 키만으로는 남의 팀을 들여다볼 수 없다.
 */

import fs from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'
import { configSources } from './env'
import type { AppChannel } from './env'

/** 이 앱의 뿌리 (`apps/desktop`). 배포본에서는 asar 의 뿌리다. */
const ROOT = path.join(__dirname, '..', '..')

/**
 * 저장소의 뿌리. 개발할 때만 뜻이 있다.
 *
 * 개발용 설정 파일은 **저장소 루트에 하나** 둔다. 앱의 여러 스크립트(e2e 점검 ·
 * 만료 점검 등)가 같은 Supabase 프로젝트를 보므로 사본을 두면 어긋나기 때문이다. 배포본에서는
 * 이 경로가 asar 밖을 가리키게 되지만, 거기서는 아래 `resourcesPath` 와 구운 값이
 * 답하므로 없는 채로 지나간다.
 */
const REPO_ROOT = path.join(ROOT, '..', '..')

/**
 * 구워 넣은 접속 정보. **저장소 루트에 둔다.**
 *
 * 예전에는 `src/main/` 안에 있었는데, 그 자리가 이제 빌드 산출물 폴더(`dist-main/main/`)
 * 라 `emptyOutDir` 가 지워 버린다. 하필 `npm run dist` 는 굽기 → 빌드 순서라 정확히 그
 * 순서로 사라진다. 루트로 빼면 빌드와 무관해진다.
 */
const BAKED = path.join(ROOT, 'config.generated.json')

function loadConfig(channel: AppChannel) {
  const { envFiles, useBaked } = configSources(channel, {
    appRoot: ROOT,
    repoRoot: REPO_ROOT,
    resourcesPath: process.resourcesPath,
  })
  // 이미 들어 있는 환경변수는 dotenv 가 덮어쓰지 않는다. 그래서 가까운 곳부터 읽는다 —
  // 앱 폴더에 따로 둔 것이 있으면 그것이 이기고, 없으면 저장소 루트 것을 쓴다.
  for (const file of envFiles) dotenv.config({ path: file })

  let baked: { url?: string; anonKey?: string } = {}
  if (useBaked) {
    try {
      baked = JSON.parse(fs.readFileSync(BAKED, 'utf8'))
    } catch {
      // 빌드하지 않았으면 없는 게 정상이다
    }
  }

  return {
    url: process.env.SUPABASE_URL || baked.url || '',
    anonKey: process.env.SUPABASE_ANON_KEY || baked.anonKey || '',
  }
}

export { loadConfig, BAKED }
