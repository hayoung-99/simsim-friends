import { NextResponse } from 'next/server'
import { parseVisitCounts } from '../../../lib/visits'

/**
 * 방문을 하나 세고 TODAY · TOTAL 을 돌려준다.
 *
 * 랜딩은 빌드 때 구워 두는 페이지라 숫자를 HTML 에 박을 수 없다 — 박으면 모두가 빌드한
 * 순간의 숫자를 본다. 그래서 페이지가 열린 뒤 `VisitCounter` 가 여기를 부른다.
 *
 * **브라우저 대신 Supabase 에 묻는 자리다.** 브라우저가 Supabase 를 바로 부르면 랜딩
 * CSP 의 `connect-src` 에 그 주소를 열어야 하고 키도 페이지에 실린다. 여기를 거치면
 * 둘 다 서버 환경변수에만 남는다. `@supabase/supabase-js` 도 들이지 않는다 — RPC 하나라
 * `fetch` 한 번이면 된다.
 *
 * **무엇이 잘못되든 503 으로 조용히 물러난다.** 환경변수가 없을 때(로컬 `next start` · CI ·
 * Vercel 에 값을 넣기 전), RPC 를 아직 안 만들었을 때, Supabase 가 잠들었을 때 전부
 * 그렇다. 화면은 503 을 받으면 카운터를 통째로 숨기므로 랜딩은 그대로 멀쩡하다.
 */

// 요청마다 Supabase 에 물어야 한다. 구워 두면 첫 응답이 모두에게 돌아간다.
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

/** 랜딩의 머리줄 숫자 하나 때문에 함수가 오래 붙잡혀 있을 이유가 없다 */
const TIMEOUT_MS = 5000

const unavailable = () => NextResponse.json({ error: 'UNAVAILABLE' }, { status: 503, headers: NO_STORE })

export async function POST() {
  const url = process.env.SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_ANON_KEY?.trim()
  if (!url || !key) return unavailable()

  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' }
  // 예전 anon 키(JWT)는 Authorization 에도 실어야 anon 역할로 읽힌다. 새 publishable 키는
  // JWT 가 아니라서 거기 실으면 오히려 거절당하므로 apikey 하나만 보낸다.
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`

  try {
    const response = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/rpc/landing_visit`, {
      method: 'POST',
      headers,
      body: '{}',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) return unavailable()

    const counts = parseVisitCounts(await response.json())
    if (!counts) return unavailable()
    return NextResponse.json(counts, { headers: NO_STORE })
  } catch {
    return unavailable()
  }
}
