/**
 * 캐릭터 선택용 썸네일. 캐릭터 창과 같은 3D 마스코트(glb)를 `idle` 첫 프레임으로 뜬 그림이다.
 *
 * **그림은 미리 구워 커밋해 둔다** (`thumbnails/<캐릭터>.webp`, `npm run thumbnails`).
 * 예전에는 창을 열 때마다 glb 다섯 개(약 15MB)를 받아 WebGL 로 그렸는데, 그동안 칸이
 * 비어 alt 글자가 보였다. 결과는 늘 같으므로 개발할 때 한 번 그리면 된다.
 *
 * 다섯 장(합쳐 25KB 남짓)을 data URL 로 **번들에 담는다.** 파일로 두면 `file://` 에서
 * 읽어 오는 사이 첫 화면에 빈칸이 한 번 찍힐 수 있다. 번들에 있으면 화면을 처음 그릴 때
 * 이미 손에 있다. 쓰는 쪽의 `<img decoding="sync">` 가 그 첫 화면에 그림을 맞춘다.
 *
 * glb 를 고치고 다시 굽는 것을 잊으면 `test/thumbnails.test.ts` 가 잡는다.
 */

import { DEFAULT_CHARACTER_KEY } from '@simsim-friends/shared/characters'

const files = import.meta.glob<string>('./thumbnails/*.webp', {
  query: '?inline',
  import: 'default',
  eager: true,
})

const byKey = new Map(
  Object.entries(files).map(([file, url]) => [file.slice('./thumbnails/'.length, -'.webp'.length), url]),
)

/** 캐릭터 키 → 썸네일 data URL. 모르는 키는 기본 캐릭터로 */
export function characterThumbnail(key: string): string {
  return byKey.get(key) ?? byKey.get(DEFAULT_CHARACTER_KEY)!
}
