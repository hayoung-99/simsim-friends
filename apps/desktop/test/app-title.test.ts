/**
 * 창 머리글의 앱 이름 (`src/renderer/app-title.ts`). 개발 앱만 `(DEV)` 가 붙는다.
 */

import { describe, it, expect } from 'vitest'
import { appTitle } from '../src/renderer/app-title'

describe('appTitle', () => {
  it('개발 앱이면 이름 뒤에 (DEV) 를 붙인다', () => {
    expect(appTitle('SimSim Friends', '?channel=development')).toBe('SimSim Friends (DEV)')
  })

  it('운영 앱은 주소에 아무것도 없으므로 이름 그대로다', () => {
    expect(appTitle('SimSim Friends', '')).toBe('SimSim Friends')
    expect(appTitle('SimSim Friends', '?channel=production')).toBe('SimSim Friends')
  })
})
