import localFont from 'next/font/local'

/**
 * 새 랜딩(미니룸)의 글꼴 — Galmuri11 Bold. **제목 · 본문 · 단추 · 이름표 전부를 이 한 벌이 칠한다.**
 * 시안이 페이지 전체를 이 글꼴 700 으로 칠했고, 166,632B 라 학교안심(212KB) + Pretendard(350KB 안팎)
 * 보다 가볍다. 받아 온 곳과 해시는 `lib/fonts/LICENSE-Galmuri.md` 옆의 설계 문서 5절에 있다
 * (galmuri@2.40.3 의 `dist/Galmuri11-Bold.woff2`, sha256 8643094f…). SIL OFL 1.1.
 *
 * **`lib/fonts.ts`(학교안심)와 다른 모듈에 둔다.** `Landing.tsx` 만 이것을 불러 맨 바깥 요소에
 * `variable` 을 붙이므로 미리 받기 링크가 랜딩에만 달린다 — 받기 페이지가 163KB 를 헛받지 않는다
 * (`check-site.js` 가 본다). 본문까지 칠하므로 학교안심과 달리 `preload: true` 다.
 *
 * 도트 글꼴이라 **12 · 24 · 36 · 48px 에서만 또렷하다.** 반응형에서도 `clamp()` 로 유동 크기를 주지
 * 않고 단계로만 내린다(`miniroom.css`).
 *
 * 굵기는 700 한 벌이다. CSS 가 다른 굵기를 달라고 해도 이 한 벌을 그대로 쓴다.
 */
export const pixelFont = localFont({
  src: './fonts/galmuri11-bold.woff2',
  weight: '700',
  display: 'swap',
  preload: true,
  variable: '--font-pixel',
  fallback: ['Apple SD Gothic Neo', 'Malgun Gothic', 'sans-serif'],
})
