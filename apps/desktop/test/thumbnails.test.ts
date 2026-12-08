/**
 * 구워 둔 캐릭터 썸네일(`src/renderer/team/thumbnails/`)이 지금의 glb 와 맞는지.
 *
 * 썸네일은 `npm run thumbnails` 로 굽고 커밋한다. glb 를 고치거나 캐릭터를 더하고 다시
 * 굽는 것을 잊으면, 앱은 옛 그림이나 빈 칸을 보여 주면서도 아무 오류를 내지 않는다.
 * 그 잊음을 여기서 잡는다.
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { CHARACTERS } from '@simsim-friends/shared/characters'

const RENDERER = path.join(__dirname, '..', 'src', 'renderer')
const THUMBNAILS = path.join(RENDERER, 'team', 'thumbnails')
const MASCOTS = path.join(RENDERER, 'public', 'mascots')

const sources: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(THUMBNAILS, 'sources.json'), 'utf8'),
)
const sha256 = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')

describe('캐릭터 썸네일', () => {
  it.each(CHARACTERS)('$key 의 썸네일이 있다 (없으면 npm run thumbnails)', (spec) => {
    const file = path.join(THUMBNAILS, `${spec.key}.webp`)
    expect(fs.existsSync(file)).toBe(true)
    // WebP 는 'RIFF....WEBP' 로 시작한다
    const head = fs.readFileSync(file).subarray(0, 12)
    expect(head.subarray(0, 4).toString('ascii')).toBe('RIFF')
    expect(head.subarray(8, 12).toString('ascii')).toBe('WEBP')
  })

  it.each(CHARACTERS)('$key 썸네일은 지금 glb 로 구운 것이다 (어긋나면 npm run thumbnails)', (spec) => {
    expect(sources[spec.key]).toBe(sha256(path.join(MASCOTS, `${spec.key}.glb`)))
  })
})
