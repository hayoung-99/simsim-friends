import { describe, expect, it, vi } from 'vitest'
import { appMenuTemplate } from '../src/main/app-menu'
import type { MenuItemConstructorOptions } from 'electron'

/** 메뉴를 펼쳐 모든 항목을 한 줄로 */
function flatten(items: MenuItemConstructorOptions[]): MenuItemConstructorOptions[] {
  return items.flatMap((item) => [
    item,
    ...(Array.isArray(item.submenu) ? flatten(item.submenu) : []),
  ])
}

describe('맥 앱 메뉴', () => {
  const build = (quit = vi.fn()) =>
    appMenuTemplate({ appName: 'SimSim Friends', quitLabel: 'SimSim Friends 종료', quit })

  it('새로고침 · 개발자 도구 · Electron 도움말을 사용자 앞에 내놓지 않는다', () => {
    const roles = flatten(build()).map((item) => item.role)
    for (const role of ['reload', 'forceReload', 'toggleDevTools', 'viewMenu', 'help'] as const) {
      expect(roles).not.toContain(role)
    }
  })

  it('편집 메뉴는 남긴다 — 입력 칸의 ⌘C · ⌘V 가 여기 달려 있다', () => {
    expect(build().map((item) => item.role)).toContain('editMenu')
  })

  it('종료는 트레이와 같은 종료 문을 부르고 ⌘Q 로도 닿는다', () => {
    const quit = vi.fn()
    const item = flatten(build(quit)).find((entry) => entry.label === 'SimSim Friends 종료')
    expect(item?.accelerator).toBe('Command+Q')
    // role: 'quit' 이면 종료 문을 건너 곧바로 끝나 버린다
    expect(item?.role).toBeUndefined()
    item?.click?.({} as never, undefined, {} as never)
    expect(quit).toHaveBeenCalledTimes(1)
  })
})
