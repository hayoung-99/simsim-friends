'use client'

import { useEffect, useState } from 'react'
import type { Copy } from '../lib/copy'
import { VISITS_PATH, parseVisitCounts, type VisitCounts } from '../lib/visits'

/**
 * 머리줄의 TODAY · TOTAL — 이 페이지가 열린 것을 하나 세고, 모두가 함께 보는 숫자를 보인다.
 *
 * 숫자는 서버에서 와야 하므로 처음 그린 HTML 에는 아무것도 없다. `0` 을 박아 두면
 * "아무도 안 왔다" 로 읽히고, 자리만 잡아 두면 실패했을 때 빈칸이 남는다. 그래서
 * **숫자가 오면 나타나고, 안 오면 처음부터 없던 것처럼 둔다.** 받기 단추와 같은
 * 규칙이다 — 이 스크립트가 늦거나 실패해도 페이지는 멀쩡해야 한다.
 *
 * `strings` 없이 부르면 **세기만 하고 아무것도 그리지 않는다.** `/download` 가 그렇게
 * 쓸 자리다 — 거기 들어온 사람도 방문으로 세지만 숫자는 랜딩에만 보인다.
 *
 * 달린 곳은 둘이다 — 랜딩 머리줄(`Landing.tsx`, `strings` 를 넘겨 숫자를 보인다)과 받기 페이지
 * (`DownloadPage.tsx`, 세기만 한다). 모양(`visit-counter` · `visit-sep` · `visually-hidden` 클래스)은
 * 랜딩의 `miniroom.css` 에만 있다 — 받기 페이지는 아무것도 그리지 않으므로 `classic.css` 에는 필요 없다.
 * 정해 둔 것은 기획서 "새 랜딩의 방문자 카운터" 에 있다.
 */

/**
 * 한 번 열린 페이지에서는 딱 한 번만 센다.
 *
 * 개발 서버의 React(StrictMode)는 처음 그릴 때 효과를 두 번 돌려서, 효과 안에서 바로
 * 부르면 개발용 숫자가 두 배씩 오른다. 페이지 사이 이동은 전부 보통 링크라 새로
 * 열리므로, 이 값이 페이지를 넘어 남아 방문을 삼키는 일은 없다.
 */
let counting: Promise<VisitCounts | null> | null = null

function countThisVisit(): Promise<VisitCounts | null> {
  counting ??= fetch(VISITS_PATH, { method: 'POST', cache: 'no-store' })
    .then(async (response) => (response.ok ? parseVisitCounts(await response.json()) : null))
    .catch(() => null)
  return counting
}

const fill = (template: string, counts: VisitCounts, format: (n: number) => string) =>
  template.replace('{today}', format(counts.today)).replace('{total}', format(counts.total))

export function VisitCounter({ strings }: { strings?: Copy['visits'] }) {
  const [counts, setCounts] = useState<VisitCounts | null>(null)

  useEffect(() => {
    let alive = true
    void countThisVisit().then((result) => {
      if (alive) setCounts(result)
    })
    return () => {
      alive = false
    }
  }, [])

  if (!strings || !counts) return null

  // 두 언어 모두 세 자리마다 쉼표다. 나라마다 다른 구분자를 쓰는 언어가 들어오면 여기를 본다
  const format = (n: number) => n.toLocaleString('en-US')

  return (
    <p className="visit-counter">
      {/* 화면 읽기에는 "TODAY 12 | TOTAL 3,401" 대신 문장으로 읽힌다 */}
      <span className="visually-hidden">{fill(strings.label, counts, format)}</span>
      <span aria-hidden="true">
        TODAY <b>{format(counts.today)}</b>
        <span className="visit-sep">|</span>
        TOTAL <b>{format(counts.total)}</b>
      </span>
    </p>
  )
}
