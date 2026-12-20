/**
 * 랜딩의 캐릭터 그림(`apps/web/public/assets/miniroom/`)이 지금의 glb 와 맞는지.
 *
 * 그림은 `npm run landing-images` 로 찍고 커밋한다. glb 를 고치거나 캐릭터를 더하고 다시 찍는 것을
 * 잊으면, 랜딩은 옛 모습의 캐릭터를 보여 주면서도 아무 오류를 내지 않는다. 그 잊음을 여기서 잡는다.
 * (`thumbnails.test.ts` 와 같은 모양이다.)
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { CHARACTERS } from '@simsim-friends/shared/characters'

const DESKTOP = path.join(__dirname, '..')
const IMAGES = path.join(DESKTOP, '..', 'web', 'public', 'assets', 'miniroom')
const MASCOTS = path.join(DESKTOP, 'src', 'renderer', 'public', 'mascots')

const sources: { glb: Record<string, string>; sprites: Record<string, { clip: string; frames: number }> } =
  JSON.parse(fs.readFileSync(path.join(DESKTOP, 'src', 'renderer', 'landing-studio', 'sources.json'), 'utf8'))
const sha256 = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')

const SIGNALS = ['poke', 'hop', 'wave', 'heart', 'sulk']
const FILES = [
  ...CHARACTERS.flatMap((spec) => [`still-${spec.key}`, `shelf-${spec.key}`]),
  ...SIGNALS.map((id) => `signal-${id}`),
  'sleep-dog',
  'profile-dog',
  'sprite-cat-poke',
  'sprite-dog-dance',
]

describe('랜딩 캐릭터 그림', () => {
  it.each(FILES)('%s 가 있고 WebP 다 (없으면 npm run landing-images)', (name) => {
    const file = path.join(IMAGES, `${name}.webp`)
    expect(fs.existsSync(file)).toBe(true)
    // WebP 는 'RIFF....WEBP' 로 시작한다
    const head = fs.readFileSync(file).subarray(0, 12)
    expect(head.subarray(0, 4).toString('ascii')).toBe('RIFF')
    expect(head.subarray(8, 12).toString('ascii')).toBe('WEBP')
  })

  it.each(CHARACTERS)('$key 그림은 지금 glb 로 찍은 것이다 (어긋나면 npm run landing-images)', (spec) => {
    expect(sources.glb[spec.key]).toBe(sha256(path.join(MASCOTS, `${spec.key}.glb`)))
  })

  it('스프라이트 칸 수가 CSS 와 맞다 (miniroom.css 의 steps() 와 짝)', () => {
    expect(sources.sprites['cat-poke']).toEqual({ clip: 'poke', frames: 36 })
    expect(sources.sprites['dog-dance']).toEqual({ clip: 'dance', frames: 25 })
  })
})
