/**
 * 창 머리글에 보이는 앱 이름.
 *
 * 개발 앱(`npm start`)은 이름 뒤에 `(DEV)` 를 붙인다. 운영 앱과 함께 떠 있을 때 지금 보는
 * 창이 어느 쪽인지 한눈에 알아야 하기 때문이다 — 둘은 서버도 데이터도 따로라, 잘못 보고
 * 누르면 엉뚱한 방을 건드린다 (`main/env.ts`).
 *
 * 어느 쪽인지는 메인 프로세스가 창을 열 때 주소에 `?channel=development` 로 넘긴다
 * (`main/windows.ts`). 화면이 스스로 알아낼 길은 없고, preload 를 창마다 고치는 것보다
 * 이편이 손댈 곳이 적다.
 */

export const DEV_SUFFIX = ' (DEV)'

export function appTitle(name: string, search: string = location.search): string {
  return new URLSearchParams(search).get('channel') === 'development' ? `${name}${DEV_SUFFIX}` : name
}
