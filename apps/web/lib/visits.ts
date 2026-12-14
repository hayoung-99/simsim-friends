/**
 * 방문자 카운터(TODAY · TOTAL)가 서버 라우트와 화면 사이에서 주고받는 것.
 *
 * 브라우저는 Supabase 를 모른다. 우리 도메인의 `VISITS_PATH` 로 물으면 서버 라우트
 * (`app/api/visits/route.ts`)가 대신 Supabase 에 묻는다. 그래서 랜딩의 CSP 에도,
 * 구워 둔 HTML 에도 Supabase 주소와 키가 실리지 않는다.
 *
 * 세는 단위는 **페이지가 열린 횟수**다. 사람 수가 아니다 — 새로고침도 ko↔en 이동도
 * 한 번씩 센다. 숫자가 빨리 커지는 쪽을 골랐고, 부풀리는 것은 일부러 막지 않는다
 * (기획서 "새 랜딩의 방문자 카운터").
 */

/** `trailingSlash: true` 라 끝의 `/` 가 빠지면 308 로 한 번 돌아서 온다 */
export const VISITS_PATH = '/api/visits/'

export interface VisitCounts {
  today: number
  total: number
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

/**
 * 밖에서 받은 값을 숫자 한 쌍으로 거른다. 모양이 다르면 `null` 이다.
 *
 * Postgres 의 `sum()` 은 `numeric` 을 돌려주는데 PostgREST 가 그것을 JSON 숫자로 내보내므로
 * 여기서는 숫자만 받는다. 문자열로 오는 날이 오면 카운터가 숨을 뿐 페이지는 멀쩡하다.
 */
export function parseVisitCounts(value: unknown): VisitCounts | null {
  if (typeof value !== 'object' || value === null) return null
  const { today, total } = value as Record<string, unknown>
  if (!isCount(today) || !isCount(total)) return null
  return { today, total }
}
