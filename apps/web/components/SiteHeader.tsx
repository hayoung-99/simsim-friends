import type { Copy } from '../lib/copy'
import { BRAND } from '../lib/site'
import { PeekMark } from './PeekMark'

/**
 * 윗줄 — **받기 페이지(`/download`) 전용**이다. 랜딩은 2026-12 미니룸으로 옮겨 가서 자기 머리줄을
 * `Landing.tsx` 안에 둔다(`miniroom.css`). 받기 페이지를 새 디자인으로 바꾸면 이 파일도 함께 걷는다.
 *
 * 예전에는 페이지 전체가 창 한 장이었고 이 자리가 그 창의 제목줄(신호등 세 개)이었다.
 * 베이지 랜딩으로 옮기면서 창틀을 걷었고, 남은 일은 둘이다 — 처음으로 돌아가기, 언어 바꾸기.
 *
 * 로고는 앱 아이콘과 같은 "빼꼼" 마크다(`PeekMark`). 인라인 SVG 라 새로 받는 것이 없고,
 * 받기 페이지 토큰으로 칠해 다크 모드에서 저절로 바뀐다.
 */
export function SiteHeader({
  copy,
  homeHref,
  other,
}: {
  copy: Copy
  homeHref: string
  other: Copy['other']
}) {
  return (
    <header className="site-header">
      <a className="logo" href={homeHref} aria-label={copy.download.backHome}>
        <PeekMark />
        <span>{BRAND}</span>
      </a>
      <nav>
        <a className="lang" href={other.href} hrefLang={other.lang} lang={other.lang}>
          {other.short}
        </a>
      </nav>
    </header>
  )
}
